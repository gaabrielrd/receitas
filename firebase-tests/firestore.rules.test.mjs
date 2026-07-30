import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { deleteObject, getBytes, listAll, ref, uploadBytes } from 'firebase/storage';

const projectId = 'demo-receitas';
let testEnvironment;

const validProfile = {
  uid: 'ana',
  name: 'Ana',
  email: 'ana@example.com',
  photoUrl: null,
  themeId: 'recipe-book',
  updatedAt: serverTimestamp(),
};

before(async () => {
  testEnvironment = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules: readFileSync('firestore.rules', 'utf8'),
    },
    storage: {
      host: '127.0.0.1',
      port: 9199,
      rules: readFileSync('storage.rules', 'utf8'),
    },
  });
});

beforeEach(async () => {
  await testEnvironment.clearFirestore();
  await testEnvironment.clearStorage();
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore();
    const timestamp = serverTimestamp();
    await setDoc(doc(database, 'groups/cozinha'), {
      version: 1,
      name: 'Cozinha da Ana',
      ownerId: 'ana',
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    await setDoc(doc(database, 'groups/cozinha/members/ana'), {
      uid: 'ana',
      name: 'Ana',
      email: 'ana@example.com',
      photoUrl: null,
      role: 'owner',
      joinedAt: timestamp,
    });
    await setDoc(doc(database, 'groups/cozinha/members/bia'), {
      uid: 'bia',
      name: 'Bia',
      email: 'bia@example.com',
      photoUrl: null,
      role: 'member',
      joinedAt: timestamp,
    });
    await setDoc(doc(database, 'groups/cozinha/invitations/token'), {
      version: 1,
      createdBy: 'ana',
      createdAt: timestamp,
      expiresAt: timestamp,
      revokedAt: null,
    });
    await setDoc(doc(database, 'profiles/ana/groups/cozinha'), {
      version: 1,
      name: 'Cozinha da Ana',
      role: 'owner',
      joinedAt: timestamp,
      updatedAt: timestamp,
    });
  });
});

after(async () => {
  await testEnvironment.cleanup();
});

test('permite que a pessoa autenticada grave e leia somente o próprio perfil válido', async () => {
  const ana = testEnvironment.authenticatedContext('ana').firestore();
  const profile = doc(ana, 'profiles/ana');

  await assertSucceeds(setDoc(profile, validProfile));
  const snapshot = await assertSucceeds(getDoc(profile));

  assert.equal(snapshot.data()?.email, 'ana@example.com');
});

test('permite trocar somente para um dos temas conhecidos', async () => {
  const ana = testEnvironment.authenticatedContext('ana').firestore();
  const profile = doc(ana, 'profiles/ana');

  await assertSucceeds(setDoc(profile, validProfile));
  await assertSucceeds(
    setDoc(profile, { themeId: 'roasted-coffee', updatedAt: serverTimestamp() }, { merge: true }),
  );
  await assertFails(
    setDoc(profile, { themeId: 'theme-inventado', updatedAt: serverTimestamp() }, { merge: true }),
  );
});

test('nega perfil anônimo, de outra pessoa ou com campos inesperados', async () => {
  const anonymous = testEnvironment.unauthenticatedContext().firestore();
  const bia = testEnvironment.authenticatedContext('bia').firestore();
  const ana = testEnvironment.authenticatedContext('ana').firestore();

  await assertFails(getDoc(doc(anonymous, 'profiles/ana')));
  await assertFails(setDoc(doc(bia, 'profiles/ana'), validProfile));
  await assertFails(
    setDoc(doc(ana, 'profiles/ana'), {
      ...validProfile,
      admin: true,
    }),
  );
});

test('participantes leem o grupo e sua lista pessoal, mas não outra lista', async () => {
  const ana = testEnvironment.authenticatedContext('ana').firestore();
  const bia = testEnvironment.authenticatedContext('bia').firestore();

  await assertSucceeds(getDoc(doc(ana, 'groups/cozinha')));
  await assertSucceeds(getDocs(collection(bia, 'groups/cozinha/members')));
  await assertSucceeds(getDocs(collection(ana, 'profiles/ana/groups')));
  await assertFails(getDocs(collection(bia, 'profiles/ana/groups')));
});

test('somente a proprietária lê convites e pessoas de fora não leem o grupo', async () => {
  const ana = testEnvironment.authenticatedContext('ana').firestore();
  const bia = testEnvironment.authenticatedContext('bia').firestore();
  const caio = testEnvironment.authenticatedContext('caio').firestore();

  await assertSucceeds(getDocs(collection(ana, 'groups/cozinha/invitations')));
  await assertFails(getDocs(collection(bia, 'groups/cozinha/invitations')));
  await assertFails(getDoc(doc(caio, 'groups/cozinha')));
  await assertFails(getDocs(collection(caio, 'groups/cozinha/members')));
});

test('o cliente não forja grupo, participação nem convite', async () => {
  const ana = testEnvironment.authenticatedContext('ana').firestore();
  const caio = testEnvironment.authenticatedContext('caio').firestore();

  await assertFails(setDoc(doc(ana, 'groups/outro'), { name: 'Forjado', ownerId: 'ana' }));
  await assertFails(
    setDoc(doc(caio, 'groups/cozinha/members/caio'), {
      uid: 'caio',
      role: 'owner',
    }),
  );
  await assertFails(setDoc(doc(ana, 'groups/cozinha/invitations/forjado'), { active: true }));
});

function validRecipe(authorId = 'ana', revision = 1) {
  return {
    version: 1,
    name: 'Bolo de milho',
    servings: 8,
    ingredients: [{ id: 'i1', name: 'Milho', quantity: '2', unit: 'xícaras' }],
    steps: [{ id: 's1', instruction: 'Misture tudo.', durationMinutes: 5 }],
    authorId,
    authorName: authorId === 'ana' ? 'Ana' : 'Bia',
    revision,
    image: null,
    createdAt: Timestamp.fromDate(new Date('2026-07-27T12:00:00Z')),
    updatedAt: serverTimestamp(),
  };
}

test('participantes criam e editam receitas somente com revisão monotônica', async () => {
  const ana = testEnvironment.authenticatedContext('ana').firestore();
  const bia = testEnvironment.authenticatedContext('bia').firestore();
  const recipe = doc(ana, 'groups/cozinha/recipes/bolo');

  await assertSucceeds(setDoc(recipe, validRecipe()));
  await assertSucceeds(
    setDoc(doc(bia, 'groups/cozinha/recipes/bolo'), {
      ...validRecipe(),
      name: 'Bolo cremoso',
      revision: 2,
    }),
  );
  await assertFails(
    setDoc(doc(ana, 'groups/cozinha/recipes/bolo'), {
      ...validRecipe(),
      name: 'Sobrescrita antiga',
      revision: 2,
    }),
  );
});

test('somente o autor exclui a receita e pessoas de fora não leem', async () => {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'groups/cozinha/recipes/bolo'), validRecipe());
  });
  const ana = testEnvironment.authenticatedContext('ana').firestore();
  const bia = testEnvironment.authenticatedContext('bia').firestore();
  const caio = testEnvironment.authenticatedContext('caio').firestore();

  await assertSucceeds(getDoc(doc(bia, 'groups/cozinha/recipes/bolo')));
  await assertFails(getDoc(doc(caio, 'groups/cozinha/recipes/bolo')));
  await assertFails(deleteDoc(doc(bia, 'groups/cozinha/recipes/bolo')));
  await assertSucceeds(deleteDoc(doc(ana, 'groups/cozinha/recipes/bolo')));
});

function validPreparation(authorId = 'ana') {
  return {
    version: 1,
    snapshot: {
      recipeId: 'bolo',
      name: 'Bolo de milho',
      servings: 8,
      ingredients: [],
      steps: [],
    },
    status: 'active',
    checkedIngredients: [],
    checkedSteps: [],
    startedBy: {
      authorId,
      authorName: 'Ana',
      at: Timestamp.fromDate(new Date('2026-07-27T12:00:00Z')),
    },
    completedBy: null,
    lastUpdatedBy: null,
    createdAt: Timestamp.fromDate(new Date('2026-07-27T12:00:00Z')),
    updatedAt: serverTimestamp(),
  };
}

test('participantes criam e leem preparos da cozinha', async () => {
  const ana = testEnvironment.authenticatedContext('ana').firestore();
  const bia = testEnvironment.authenticatedContext('bia').firestore();
  const caio = testEnvironment.authenticatedContext('caio').firestore();
  const prepRef = doc(ana, 'groups/cozinha/preparations/p1');

  await assertSucceeds(setDoc(prepRef, validPreparation('ana')));
  await assertSucceeds(getDoc(doc(bia, 'groups/cozinha/preparations/p1')));
  await assertFails(getDoc(doc(caio, 'groups/cozinha/preparations/p1')));
});

test('Storage aceita somente imagens pequenas de participantes', async () => {
  const ana = testEnvironment.authenticatedContext('ana').storage();
  const bia = testEnvironment.authenticatedContext('bia').storage();
  const caio = testEnvironment.authenticatedContext('caio').storage();
  const path = 'groups/cozinha/recipes/bolo/foto.jpg';
  const bytes = new Uint8Array([1, 2, 3]);

  await assertSucceeds(uploadBytes(ref(ana, path), bytes, { contentType: 'image/jpeg' }));
  await assertSucceeds(getBytes(ref(bia, path)));
  await assertFails(getBytes(ref(caio, path)));
  await assertFails(uploadBytes(ref(ana, `${path}.txt`), bytes, { contentType: 'text/plain' }));
  await assertFails(
    uploadBytes(
      ref(ana, 'groups/cozinha/recipes/bolo/grande.png'),
      new Uint8Array(5 * 1024 * 1024 + 1),
      {
        contentType: 'image/png',
      },
    ),
  );
  await assertSucceeds(deleteObject(ref(ana, path)));
});

test('somente a própria pessoa lista e lê suas imagens geradas', async () => {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await uploadBytes(
      ref(context.storage(), 'generated/ana/imagem.jpg'),
      new Uint8Array([1, 2, 3]),
      { contentType: 'image/jpeg' },
    );
  });

  const ana = testEnvironment.authenticatedContext('ana').storage();
  const bia = testEnvironment.authenticatedContext('bia').storage();

  await assertSucceeds(listAll(ref(ana, 'generated/ana')));
  await assertSucceeds(getBytes(ref(ana, 'generated/ana/imagem.jpg')));
  await assertFails(listAll(ref(bia, 'generated/ana')));
  await assertFails(getBytes(ref(bia, 'generated/ana/imagem.jpg')));
});
