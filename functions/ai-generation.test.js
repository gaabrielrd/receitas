const assert = require('node:assert/strict');
const test = require('node:test');

const {
  IMAGE_MODEL,
  createAIGenerationHandlers,
  getQuotaPeriod,
  parseGeneratedRecipe,
} = require('./ai-generation');

class FakeReference {
  constructor(database, path) {
    this.database = database;
    this.path = path;
  }

  collection(name) {
    return new FakeCollection(this.database, `${this.path}/${name}`);
  }
}

class FakeCollection {
  constructor(database, path) {
    this.database = database;
    this.path = path;
  }

  doc(id) {
    return new FakeReference(this.database, `${this.path}/${id}`);
  }
}

class FakeSnapshot {
  constructor(value) {
    this.value = value;
    this.exists = value !== undefined;
  }

  data() {
    return this.value;
  }
}

class FakeDatabase {
  constructor() {
    this.documents = new Map();
    this.queue = Promise.resolve();
  }

  collection(name) {
    return new FakeCollection(this, name);
  }

  runTransaction(callback) {
    const run = this.queue.then(async () => {
      const writes = [];
      const transaction = {
        get: async (reference) => new FakeSnapshot(this.documents.get(reference.path)),
        set: (reference, value) => writes.push({ type: 'set', reference, value }),
        delete: (reference) => writes.push({ type: 'delete', reference }),
      };
      const result = await callback(transaction);
      for (const write of writes) {
        if (write.type === 'delete') this.documents.delete(write.reference.path);
        else this.documents.set(write.reference.path, structuredClone(write.value));
      }
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }
}

function createStorage() {
  const files = new Map();
  return {
    files,
    bucket() {
      return {
        file(path) {
          return {
            async save(bytes, options) {
              files.set(path, { bytes, options });
            },
            async delete() {
              files.delete(path);
            },
          };
        },
      };
    },
  };
}

function callableRequest(requestId, prompt = 'Bolo de cenoura') {
  return { auth: { uid: 'ana' }, data: { prompt, requestId } };
}

function generatedImageResponse(content = 'imagem', mimeType = 'image/jpeg') {
  return {
    candidates: [
      {
        content: {
          parts: [{ inlineData: { data: Buffer.from(content).toString('base64'), mimeType } }],
        },
      },
    ],
  };
}

test('calcula o período de cota no fuso de São Paulo', () => {
  assert.equal(getQuotaPeriod(new Date('2026-08-01T02:59:59Z')), '2026-07');
  assert.equal(getQuotaPeriod(new Date('2026-08-01T03:00:00Z')), '2026-08');
});

test('valida e normaliza a resposta estruturada de receita', () => {
  assert.deepEqual(
    parseGeneratedRecipe({
      name: '  Bolo  ',
      servings: 8,
      ingredients: [' Farinha ', 'Ovos'],
      steps: [' Misture ', 'Asse'],
    }),
    {
      name: 'Bolo',
      servings: 8,
      ingredients: ['Farinha', 'Ovos'],
      steps: ['Misture', 'Asse'],
    },
  );
  assert.throws(
    () => parseGeneratedRecipe({ name: 'Bolo', ingredients: [], steps: ['Asse'] }),
    /formato esperado/,
  );
});

test('gera imagem 1K no Vertex AI e reutiliza o resultado da mesma requisição', async () => {
  const database = new FakeDatabase();
  const storage = createStorage();
  let calls = 0;
  const handlers = createAIGenerationHandlers({
    database,
    storage,
    projectId: 'demo-receitas',
    now: () => new Date('2026-07-29T12:00:00Z'),
    createImageClient: () => ({
      models: {
        async generateContent(request) {
          calls += 1;
          assert.equal(request.model, IMAGE_MODEL);
          assert.deepEqual(request.config.responseModalities, ['IMAGE']);
          assert.equal(request.config.imageConfig.imageSize, '1K');
          return generatedImageResponse();
        },
      },
    }),
  });

  const request = callableRequest('request-image-01');
  const first = await handlers.generateRecipeImage(request);
  const repeated = await handlers.generateRecipeImage(request);

  assert.deepEqual(repeated, first);
  assert.equal(calls, 1);
  assert.equal(storage.files.size, 1);
  const [storedPath, storedImage] = storage.files.entries().next().value;
  assert.match(storedPath, /\.jpg$/);
  assert.equal(storedImage.options.metadata.contentType, 'image/jpeg');
  const quota = database.documents.get('profiles/ana/quotas/2026-07');
  assert.equal(quota.imagesUsed, 1);
  assert.equal(quota.imagesReserved, 0);
});

test('bloqueia uma repetição concorrente sem gerar uma segunda imagem', async () => {
  const database = new FakeDatabase();
  const storage = createStorage();
  let calls = 0;
  let releaseGeneration;
  const generationGate = new Promise((resolve) => {
    releaseGeneration = resolve;
  });
  const handlers = createAIGenerationHandlers({
    database,
    storage,
    projectId: 'demo-receitas',
    createImageClient: () => ({
      models: {
        async generateContent() {
          calls += 1;
          await generationGate;
          return generatedImageResponse();
        },
      },
    }),
  });

  const request = callableRequest('request-image-02');
  const first = handlers.generateRecipeImage(request);
  await new Promise((resolve) => setImmediate(resolve));
  await assert.rejects(handlers.generateRecipeImage(request), (error) => error.code === 'aborted');
  releaseGeneration();
  await first;
  assert.equal(calls, 1);
});

test('libera a reserva depois de falha e permite nova tentativa', async () => {
  const database = new FakeDatabase();
  const storage = createStorage();
  let shouldFail = true;
  const handlers = createAIGenerationHandlers({
    database,
    storage,
    projectId: 'demo-receitas',
    createImageClient: () => ({
      models: {
        async generateContent() {
          if (shouldFail) {
            shouldFail = false;
            throw new Error('provedor indisponível');
          }
          return generatedImageResponse();
        },
      },
    }),
  });

  const request = callableRequest('request-image-03');
  await assert.rejects(handlers.generateRecipeImage(request), (error) => error.code === 'internal');
  const quotaAfterFailure = database.documents.get(
    `profiles/ana/quotas/${getQuotaPeriod(new Date())}`,
  );
  assert.equal(quotaAfterFailure.imagesReserved, 0);

  await handlers.generateRecipeImage(request);
  const quotaAfterRetry = database.documents.get(
    `profiles/ana/quotas/${getQuotaPeriod(new Date())}`,
  );
  assert.equal(quotaAfterRetry.imagesUsed, 1);
});

test('recupera uma reserva expirada deixada por uma execução interrompida', async () => {
  const database = new FakeDatabase();
  const storage = createStorage();
  const requestId = 'request-image-stale';
  const quotaPath = 'profiles/ana/quotas/2026-07';
  database.documents.set(quotaPath, {
    recipesUsed: 0,
    recipesReserved: 0,
    imagesUsed: 0,
    imagesReserved: 1,
    imagesReservations: { [requestId]: Date.parse('2026-07-29T11:00:00Z') },
  });
  database.documents.set(`${quotaPath}/requests/${requestId}`, {
    type: 'images',
    status: 'reserved',
  });
  const handlers = createAIGenerationHandlers({
    database,
    storage,
    projectId: 'demo-receitas',
    now: () => new Date('2026-07-29T12:00:00Z'),
    createImageClient: () => ({
      models: {
        async generateContent() {
          return generatedImageResponse();
        },
      },
    }),
  });

  await handlers.generateRecipeImage(callableRequest(requestId));

  const quota = database.documents.get(quotaPath);
  assert.equal(quota.imagesUsed, 1);
  assert.equal(quota.imagesReserved, 0);
  assert.deepEqual(quota.imagesReservations, {});
});

test('respeita a cota mensal de imagens antes de chamar o provedor', async () => {
  const database = new FakeDatabase();
  const quotaPath = `profiles/ana/quotas/${getQuotaPeriod(new Date())}`;
  database.documents.set(quotaPath, {
    recipesUsed: 0,
    recipesReserved: 0,
    imagesUsed: 5,
    imagesReserved: 0,
  });
  let calls = 0;
  const handlers = createAIGenerationHandlers({
    database,
    storage: createStorage(),
    projectId: 'demo-receitas',
    createImageClient: () => ({
      models: {
        async generateContent() {
          calls += 1;
          return { candidates: [] };
        },
      },
    }),
  });

  await assert.rejects(
    handlers.generateRecipeImage(callableRequest('request-image-limit')),
    (error) => error.code === 'resource-exhausted',
  );
  assert.equal(calls, 0);
});

test('rejeita chamada sem autenticação ou identificador idempotente', async () => {
  const handlers = createAIGenerationHandlers({
    database: new FakeDatabase(),
    storage: createStorage(),
    projectId: 'demo-receitas',
  });

  await assert.rejects(
    handlers.generateRecipeImage({ data: { prompt: 'bolo', requestId: 'request-image-04' } }),
    (error) => error.code === 'unauthenticated',
  );
  await assert.rejects(
    handlers.generateRecipeImage({ auth: { uid: 'ana' }, data: { prompt: 'bolo' } }),
    (error) => error.code === 'invalid-argument',
  );
});
