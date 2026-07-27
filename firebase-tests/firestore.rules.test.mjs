import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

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
  });
});

beforeEach(async () => {
  await testEnvironment.clearFirestore();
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
