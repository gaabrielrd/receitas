const { HttpsError } = require('firebase-functions/v2/https');
const { Timestamp, FieldValue } = require('firebase-admin/firestore');
const { GoogleGenAI, Type } = require('@google/genai');
const { defineSecret } = require('firebase-functions/params');

const geminiApiKey = defineSecret('GEMINI_API_KEY');

const RECIPE_QUOTA_LIMIT = 10;
const IMAGE_QUOTA_LIMIT = 5;

function authenticatedUser(request) {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Autenticação obrigatória.');
  }
  return request.auth.uid;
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

function createAIGenerationHandlers({ database, storage, now = () => new Date() }) {
  async function reserveQuota(uid, type) {
    const period = getQuotaPeriod(now());
    const quotaRef = database.collection('profiles').doc(uid).collection('quotas').doc(period);

    await database.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(quotaRef);
      const data = snapshot.exists
        ? snapshot.data()
        : { recipesUsed: 0, recipesReserved: 0, imagesUsed: 0, imagesReserved: 0 };

      const used = data[`${type}Used`] || 0;
      const reserved = data[`${type}Reserved`] || 0;
      const limit = type === 'recipes' ? RECIPE_QUOTA_LIMIT : IMAGE_QUOTA_LIMIT;

      if (used + reserved >= limit) {
        throw new HttpsError(
          'resource-exhausted',
          `Cota mensal de ${type === 'recipes' ? 'receitas' : 'imagens'} excedida.`,
        );
      }

      if (!snapshot.exists) {
        transaction.set(quotaRef, {
          ...data,
          [`${type}Reserved`]: reserved + 1,
          updatedAt: Timestamp.fromDate(now()),
        });
      } else {
        transaction.update(quotaRef, {
          [`${type}Reserved`]: FieldValue.increment(1),
          updatedAt: Timestamp.fromDate(now()),
        });
      }
    });

    return { period, quotaRef };
  }

  async function commitQuota(quotaRef, type) {
    await database.runTransaction(async (transaction) => {
      transaction.update(quotaRef, {
        [`${type}Reserved`]: FieldValue.increment(-1),
        [`${type}Used`]: FieldValue.increment(1),
        updatedAt: Timestamp.fromDate(now()),
      });
    });
  }

  async function releaseQuota(quotaRef, type) {
    await database.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(quotaRef);
      if (snapshot.exists && snapshot.data()[`${type}Reserved`] > 0) {
        transaction.update(quotaRef, {
          [`${type}Reserved`]: FieldValue.increment(-1),
          updatedAt: Timestamp.fromDate(now()),
        });
      }
    });
  }

  return {
    async generateRecipePreview(request) {
      const uid = authenticatedUser(request);
      const prompt = request.data?.prompt;
      if (typeof prompt !== 'string' || !prompt.trim()) {
        throw new HttpsError('invalid-argument', 'O prompt não pode estar vazio.');
      }

      const { quotaRef } = await reserveQuota(uid, 'recipes');

      try {
        const ai = new GoogleGenAI({ apiKey: geminiApiKey.value() });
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

        const recipeData = JSON.parse(response.text);
        await commitQuota(quotaRef, 'recipes');
        return recipeData;
      } catch (error) {
        await releaseQuota(quotaRef, 'recipes');
        console.error('Erro na geração de receita:', error);
        throw new HttpsError('internal', 'Erro ao gerar receita. Tente novamente mais tarde.');
      }
    },

    async generateRecipeImage(request) {
      const uid = authenticatedUser(request);
      const prompt = request.data?.prompt;
      if (typeof prompt !== 'string' || !prompt.trim()) {
        throw new HttpsError('invalid-argument', 'O prompt não pode estar vazio.');
      }

      const { quotaRef } = await reserveQuota(uid, 'images');

      try {
        const ai = new GoogleGenAI({ apiKey: geminiApiKey.value() });
        const response = await ai.models.generateImages({
          model: 'imagen-3.0-generate-002',
          prompt: `Foto profissional de comida estilo editorial, bem iluminada, apetitosa. Receita: ${prompt}`,
          config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: '1:1',
          },
        });

        const imageBase64 = response.generatedImages[0].image.imageBytes;
        if (!imageBase64) {
          throw new Error('Nenhuma imagem retornada.');
        }

        const bucket = storage.bucket();
        const crypto = require('node:crypto');
        const imageId = crypto.randomUUID();
        const filePath = `generated/${uid}/${imageId}.jpg`;
        const file = bucket.file(filePath);

        const imageBuffer = Buffer.from(imageBase64, 'base64');
        await file.save(imageBuffer, {
          metadata: {
            contentType: 'image/jpeg',
          },
        });

        await commitQuota(quotaRef, 'images');
        return { path: filePath };
      } catch (error) {
        await releaseQuota(quotaRef, 'images');
        console.error('Erro na geração de imagem:', error);
        throw new HttpsError('internal', 'Erro ao gerar imagem. Tente novamente mais tarde.');
      }
    },
  };
}

module.exports = {
  createAIGenerationHandlers,
  getQuotaPeriod,
  geminiApiKey,
};
