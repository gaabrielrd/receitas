const assert = require('node:assert/strict');
const { test } = require('node:test');

const {
  INVITATION_DURATION_MS,
  authenticatedUser,
  createGroupHandlers,
  normalizeName,
  parseInvitationCode,
} = require('./groups');

test('normaliza nomes de grupo e rejeita nomes vazios', () => {
  assert.equal(normalizeName('  Cozinha   da Ana  '), 'Cozinha da Ana');
  assert.throws(() => normalizeName('   '), { code: 'invalid-argument' });
});

test('exige autenticação nas operações sensíveis', () => {
  assert.equal(authenticatedUser({ auth: { uid: 'ana' } }), 'ana');
  assert.throws(() => authenticatedUser({}), { code: 'unauthenticated' });
});

test('interpreta somente códigos de convite completos', () => {
  assert.deepEqual(parseInvitationCode('grupo-1.token_seguro'), {
    groupId: 'grupo-1',
    token: 'token_seguro',
  });
  assert.throws(() => parseInvitationCode('token-sem-grupo'), { code: 'invalid-argument' });
  assert.equal(INVITATION_DURATION_MS, 604_800_000);
});

test('rejeita mutação administrativa quando a pessoa não é proprietária', async () => {
  const database = {
    collection() {
      return { doc: () => ({}) };
    },
    runTransaction(operation) {
      return operation({
        get: () => Promise.resolve({ exists: true, data: () => ({ ownerId: 'ana' }) }),
      });
    },
  };
  const handlers = createGroupHandlers({ database });

  await assert.rejects(
    handlers.rename({
      auth: { uid: 'bia' },
      data: { groupId: 'familia', name: 'Novo nome' },
    }),
    { code: 'permission-denied' },
  );
});
