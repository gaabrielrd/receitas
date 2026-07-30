const { HttpsError } = require('firebase-functions/v2/https');
const { Timestamp } = require('firebase-admin/firestore');
const { GoogleGenAI, Type } = require('@google/genai');
const { defineSecret } = require('firebase-functions/params');

const geminiApiKey = defineSecret('GEMINI_API_KEY');

const RECIPE_QUOTA_LIMIT = 10;
const IMAGE_QUOTA_LIMIT = 5;
const IMAGE_MODEL = 'gemini-3.1-flash-image';
const RESERVATION_TTL_MS = 10 * 60 * 1000;
const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

function authenticatedUser(request) {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Autenticação obrigatória.');
  }
  return request.auth.uid;
}

function requiredRequestId(request) {
  const requestId = request.data?.requestId;
  if (typeof requestId !== 'string' || !REQUEST_ID_PATTERN.test(requestId)) {
    throw new HttpsError('invalid-argument', 'Identificador da requisição inválido.');
  }
  return requestId;
}

function requiredPrompt(request) {
  const prompt = request.data?.prompt;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.trim().length > 1000) {
    throw new HttpsError('invalid-argument', 'O pedido deve ter entre 1 e 1000 caracteres.');
  }
  return prompt.trim();
}

function parseGeneratedRecipe(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Resposta de receita inválida.');
  }

  const name = typeof value.name === 'string' ? value.name.trim() : '';
  const ingredients = Array.isArray(value.ingredients)
    ? value.ingredients.map((item) => (typeof item === 'string' ? item.trim() : ''))
    : [];
  const steps = Array.isArray(value.steps)
    ? value.steps.map((item) => (typeof item === 'string' ? item.trim() : ''))
    : [];
  const servings = value.servings;

  if (
    !name ||
    name.length > 120 ||
    ingredients.length < 1 ||
    ingredients.length > 100 ||
    ingredients.some((item) => !item) ||
    steps.length < 1 ||
    steps.length > 100 ||
    steps.some((item) => !item) ||
    (servings !== undefined && servings !== null && (!Number.isInteger(servings) || servings <= 0))
  ) {
    throw new Error('Resposta de receita fora do formato esperado.');
  }

  return {
    name,
    ...(servings === undefined || servings === null ? {} : { servings }),
    ingredients,
    steps,
  };
}

function getQuotaPeriod(date) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
  });
  const parts = formatter.formatToParts(date);
  const year = parts.find((p) => p.type === 'year').value;
  const month = parts.find((p) => p.type === 'month').value;
  return `${year}-${month}`;
}

function createAIGenerationHandlers({
  database,
  storage,
  now = () => new Date(),
  projectId = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT,
  location = 'global',
  createRecipeClient = () => new GoogleGenAI({ apiKey: geminiApiKey.value() }),
  createImageClient = () => {
    if (!projectId) throw new Error('Projeto Google Cloud não configurado para o Vertex AI.');
    return new GoogleGenAI({
      vertexai: true,
      project: projectId,
      location,
      apiVersion: 'v1',
    });
  },
}) {
  async function reserveQuota(uid, type, requestId) {
    const currentDate = now();
    const currentTime = currentDate.getTime();
    const period = getQuotaPeriod(currentDate);
    const quotaRef = database.collection('profiles').doc(uid).collection('quotas').doc(period);
    const requestRef = quotaRef.collection('requests').doc(requestId);
    let committedResult;

    await database.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(quotaRef);
      const requestSnapshot = await transaction.get(requestRef);
      const data = snapshot.exists
        ? snapshot.data()
        : { recipesUsed: 0, recipesReserved: 0, imagesUsed: 0, imagesReserved: 0 };
      const reservationsField = `${type}Reservations`;
      const reservations = Object.fromEntries(
        Object.entries(data[reservationsField] || {}).filter(
          ([, expiresAt]) => Number.isFinite(expiresAt) && expiresAt > currentTime,
        ),
      );

      if (requestSnapshot.exists) {
        const requestData = requestSnapshot.data();
        if (requestData.type !== type) {
          throw new HttpsError('invalid-argument', 'Identificador usado em outro tipo de geração.');
        }
        if (requestData.status === 'committed') {
          committedResult = requestData.result;
          return;
        }
        if (reservations[requestId]) {
          throw new HttpsError('aborted', 'Esta geração ainda está em andamento.');
        }
      }

      const used = data[`${type}Used`] || 0;
      const reserved = Object.keys(reservations).length;
      const limit = type === 'recipes' ? RECIPE_QUOTA_LIMIT : IMAGE_QUOTA_LIMIT;

      if (used + reserved >= limit) {
        throw new HttpsError(
          'resource-exhausted',
          `Cota mensal de ${type === 'recipes' ? 'receitas' : 'imagens'} excedida.`,
        );
      }

      transaction.set(quotaRef, {
        ...data,
        [reservationsField]: {
          ...reservations,
          [requestId]: currentTime + RESERVATION_TTL_MS,
        },
        [`${type}Reserved`]: reserved + 1,
        updatedAt: Timestamp.fromDate(currentDate),
      });
      transaction.set(requestRef, {
        type,
        status: 'reserved',
        createdAt: Timestamp.fromDate(currentDate),
        expiresAt: Timestamp.fromMillis(currentTime + RESERVATION_TTL_MS),
      });
    });

    return { quotaRef, requestRef, committedResult };
  }

  async function commitQuota(quotaRef, requestRef, type, result) {
    await database.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(quotaRef);
      const data = snapshot.data();
      const reservationsField = `${type}Reservations`;
      const reservations = { ...(data[reservationsField] || {}) };
      delete reservations[requestRef.path.split('/').at(-1)];
      transaction.set(quotaRef, {
        ...data,
        [reservationsField]: reservations,
        [`${type}Reserved`]: Object.keys(reservations).length,
        [`${type}Used`]: (data[`${type}Used`] || 0) + 1,
        updatedAt: Timestamp.fromDate(now()),
      });
      transaction.set(requestRef, {
        type,
        status: 'committed',
        result,
        completedAt: Timestamp.fromDate(now()),
      });
    });
  }

  async function releaseQuota(quotaRef, requestRef, type) {
    await database.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(quotaRef);
      if (snapshot.exists) {
        const data = snapshot.data();
        const reservationsField = `${type}Reservations`;
        const reservations = { ...(data[reservationsField] || {}) };
        delete reservations[requestRef.path.split('/').at(-1)];
        transaction.set(quotaRef, {
          ...data,
          [reservationsField]: reservations,
          [`${type}Reserved`]: Object.keys(reservations).length,
          updatedAt: Timestamp.fromDate(now()),
        });
      }
      transaction.delete(requestRef);
    });
  }

  return {
    async generateRecipePreview(request) {
      const uid = authenticatedUser(request);
      const requestId = requiredRequestId(request);
      const prompt = requiredPrompt(request);

      const { quotaRef, requestRef, committedResult } = await reserveQuota(
        uid,
        'recipes',
        requestId,
      );
      if (committedResult) return committedResult;

      try {
        const ai = createRecipeClient();
        const response = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: prompt,
          config: {
            systemInstruction:
              'Você é um chef especialista. Gere uma receita baseada no pedido do usuário. Retorne os dados estritamente em formato JSON estruturado. Não invente nomes gigantes.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING, description: 'Nome da receita, até 120 caracteres.' },
                servings: {
                  type: Type.INTEGER,
                  description: 'Rendimento em porções (opcional, número > 0).',
                },
                ingredients: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Lista de ingredientes. De 1 a 100 itens.',
                },
                steps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Passo a passo do preparo. De 1 a 100 passos.',
                },
              },
              required: ['name', 'ingredients', 'steps'],
            },
          },
        });

        if (!response.text) {
          throw new Error('Sem resposta válida do modelo.');
        }

        const recipeData = parseGeneratedRecipe(JSON.parse(response.text));
        await commitQuota(quotaRef, requestRef, 'recipes', recipeData);
        return recipeData;
      } catch (error) {
        await releaseQuota(quotaRef, requestRef, 'recipes');
        console.error('Erro na geração de receita:', error);
        throw new HttpsError('internal', 'Erro ao gerar receita. Tente novamente mais tarde.');
      }
    },

    async generateRecipeImage(request) {
      const uid = authenticatedUser(request);
      const requestId = requiredRequestId(request);
      const prompt = requiredPrompt(request);

      const { quotaRef, requestRef, committedResult } = await reserveQuota(
        uid,
        'images',
        requestId,
      );
      if (committedResult) return committedResult;

      let generatedFile;
      try {
        const ai = createImageClient();
        const response = await ai.models.generateContent({
          model: IMAGE_MODEL,
          contents: `Foto profissional de comida estilo editorial, bem iluminada, apetitosa. Receita: ${prompt}`,
          config: {
            responseModalities: ['IMAGE'],
            imageConfig: {
              outputMimeType: 'image/jpeg',
              aspectRatio: '16:9',
              imageSize: '1K',
            },
          },
        });

        const imagePart = response.candidates?.[0]?.content?.parts?.find(
          (part) => part.inlineData?.data && part.inlineData?.mimeType?.startsWith('image/'),
        );
        if (!imagePart) throw new Error('Nenhuma imagem retornada.');

        const imageBase64 = imagePart.inlineData.data;
        const contentType = imagePart.inlineData.mimeType;
        const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
        const extension = extensions[contentType];
        if (!extension) throw new Error(`Formato de imagem não suportado: ${contentType}.`);

        const bucket = storage.bucket();
        const crypto = require('node:crypto');
        const imageId = crypto.randomUUID();
        const filePath = `generated/${uid}/${imageId}.${extension}`;
        const file = bucket.file(filePath);
        generatedFile = file;

        const imageBuffer = Buffer.from(imageBase64, 'base64');
        await file.save(imageBuffer, {
          metadata: {
            contentType,
          },
        });

        const result = { path: filePath };
        await commitQuota(quotaRef, requestRef, 'images', result);
        return result;
      } catch (error) {
        if (generatedFile) {
          await generatedFile.delete({ ignoreNotFound: true }).catch((cleanupError) => {
            console.error('Erro ao limpar imagem gerada sem cota confirmada:', cleanupError);
          });
        }
        await releaseQuota(quotaRef, requestRef, 'images');
        console.error('Erro na geração de imagem:', error);
        throw new HttpsError('internal', 'Erro ao gerar imagem. Tente novamente mais tarde.');
      }
    },
  };
}

module.exports = {
  createAIGenerationHandlers,
  getQuotaPeriod,
  parseGeneratedRecipe,
  geminiApiKey,
  IMAGE_MODEL,
};
