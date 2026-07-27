const { randomBytes } = require('node:crypto');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { HttpsError } = require('firebase-functions/v2/https');

const GROUP_VERSION = 1;
const INVITATION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function normalizeName(value) {
  if (typeof value !== 'string') {
    throw new HttpsError('invalid-argument', 'Informe um nome válido.');
  }
  const name = value.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 80) {
    throw new HttpsError('invalid-argument', 'O nome deve ter entre 1 e 80 caracteres.');
  }
  return name;
}

function authenticatedUser(request) {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Autenticação obrigatória.');
  }
  return request.auth.uid;
}

function requiredId(value, field) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,160}$/.test(value)) {
    throw new HttpsError('invalid-argument', `${field} inválido.`);
  }
  return value;
}

function parseInvitationCode(value) {
  if (typeof value !== 'string') {
    throw new HttpsError('invalid-argument', 'Convite inválido.');
  }
  const [groupId, token, ...extra] = value.trim().split('.');
  if (extra.length || !groupId || !token) {
    throw new HttpsError('invalid-argument', 'Convite inválido.');
  }
  return {
    groupId: requiredId(groupId, 'Grupo'),
    token: requiredId(token, 'Convite'),
  };
}

function profileData(snapshot, uid) {
  const value = snapshot.data();
  if (!snapshot.exists || typeof value?.name !== 'string' || typeof value?.email !== 'string') {
    throw new HttpsError('failed-precondition', 'Perfil não encontrado. Entre novamente.');
  }
  return {
    uid,
    name: value.name,
    email: value.email,
    photoUrl: typeof value.photoUrl === 'string' ? value.photoUrl : null,
  };
}

function assertOwner(groupSnapshot, uid) {
  if (!groupSnapshot.exists) throw new HttpsError('not-found', 'Grupo não encontrado.');
  if (groupSnapshot.data().ownerId !== uid) {
    throw new HttpsError('permission-denied', 'Somente a proprietária pode fazer isso.');
  }
  return groupSnapshot.data();
}

function createGroupHandlers({
  database,
  now = () => new Date(),
  token = () => randomBytes(18).toString('base64url'),
}) {
  return {
    async create(request) {
      const uid = authenticatedUser(request);
      const name = normalizeName(request.data?.name);
      const groupRef = database.collection('groups').doc();
      const profileRef = database.collection('profiles').doc(uid);

      await database.runTransaction(async (transaction) => {
        const profileSnapshot = await transaction.get(profileRef);
        const profile = profileData(profileSnapshot, uid);
        const createdAt = Timestamp.fromDate(now());
        transaction.create(groupRef, {
          version: GROUP_VERSION,
          name,
          ownerId: uid,
          createdAt,
          updatedAt: createdAt,
        });
        transaction.create(groupRef.collection('members').doc(uid), {
          ...profile,
          role: 'owner',
          joinedAt: createdAt,
        });
        transaction.create(profileRef.collection('groups').doc(groupRef.id), {
          version: GROUP_VERSION,
          name,
          role: 'owner',
          joinedAt: createdAt,
          updatedAt: createdAt,
        });
      });

      return { groupId: groupRef.id };
    },

    async rename(request) {
      const uid = authenticatedUser(request);
      const groupId = requiredId(request.data?.groupId, 'Grupo');
      const name = normalizeName(request.data?.name);
      const groupRef = database.collection('groups').doc(groupId);

      await database.runTransaction(async (transaction) => {
        const groupSnapshot = await transaction.get(groupRef);
        assertOwner(groupSnapshot, uid);
        const members = await transaction.get(groupRef.collection('members'));
        const updatedAt = Timestamp.fromDate(now());
        transaction.update(groupRef, { name, updatedAt });
        for (const member of members.docs) {
          transaction.update(
            database.collection('profiles').doc(member.id).collection('groups').doc(groupId),
            {
              name,
              updatedAt,
            },
          );
        }
      });
    },

    async createInvitation(request) {
      const uid = authenticatedUser(request);
      const groupId = requiredId(request.data?.groupId, 'Grupo');
      const groupRef = database.collection('groups').doc(groupId);
      const invitationToken = token();

      await database.runTransaction(async (transaction) => {
        assertOwner(await transaction.get(groupRef), uid);
        const createdAt = now();
        transaction.create(groupRef.collection('invitations').doc(invitationToken), {
          version: GROUP_VERSION,
          createdBy: uid,
          createdAt: Timestamp.fromDate(createdAt),
          expiresAt: Timestamp.fromMillis(createdAt.getTime() + INVITATION_DURATION_MS),
          revokedAt: null,
        });
      });

      return { code: `${groupId}.${invitationToken}` };
    },

    async revokeInvitation(request) {
      const uid = authenticatedUser(request);
      const { groupId, token: invitationToken } = parseInvitationCode(request.data?.code);
      const groupRef = database.collection('groups').doc(groupId);
      const invitationRef = groupRef.collection('invitations').doc(invitationToken);

      await database.runTransaction(async (transaction) => {
        assertOwner(await transaction.get(groupRef), uid);
        const invitation = await transaction.get(invitationRef);
        if (!invitation.exists) throw new HttpsError('not-found', 'Convite não encontrado.');
        transaction.update(invitationRef, { revokedAt: Timestamp.fromDate(now()) });
      });
    },

    async acceptInvitation(request) {
      const uid = authenticatedUser(request);
      const { groupId, token: invitationToken } = parseInvitationCode(request.data?.code);
      const groupRef = database.collection('groups').doc(groupId);
      const profileRef = database.collection('profiles').doc(uid);
      const memberRef = groupRef.collection('members').doc(uid);
      const invitationRef = groupRef.collection('invitations').doc(invitationToken);

      await database.runTransaction(async (transaction) => {
        const [group, profileSnapshot, member, invitation] = await Promise.all([
          transaction.get(groupRef),
          transaction.get(profileRef),
          transaction.get(memberRef),
          transaction.get(invitationRef),
        ]);
        if (!group.exists || !invitation.exists) {
          throw new HttpsError('not-found', 'Convite não encontrado.');
        }
        if (member.exists) return;
        const invitationData = invitation.data();
        if (invitationData.revokedAt || invitationData.expiresAt.toMillis() <= now().getTime()) {
          throw new HttpsError('failed-precondition', 'Este convite expirou ou foi revogado.');
        }
        const profile = profileData(profileSnapshot, uid);
        const joinedAt = Timestamp.fromDate(now());
        transaction.create(memberRef, { ...profile, role: 'member', joinedAt });
        transaction.create(profileRef.collection('groups').doc(groupId), {
          version: GROUP_VERSION,
          name: group.data().name,
          role: 'member',
          joinedAt,
          updatedAt: joinedAt,
        });
      });

      return { groupId };
    },

    async removeMember(request) {
      const uid = authenticatedUser(request);
      const groupId = requiredId(request.data?.groupId, 'Grupo');
      const memberId = requiredId(request.data?.memberId, 'Participante');
      const groupRef = database.collection('groups').doc(groupId);
      const memberRef = groupRef.collection('members').doc(memberId);

      await database.runTransaction(async (transaction) => {
        const group = await transaction.get(groupRef);
        assertOwner(group, uid);
        if (memberId === uid || group.data().ownerId === memberId) {
          throw new HttpsError('failed-precondition', 'Transfira a propriedade antes de remover.');
        }
        if (!(await transaction.get(memberRef)).exists) {
          throw new HttpsError('not-found', 'Participante não encontrado.');
        }
        transaction.delete(memberRef);
        transaction.delete(
          database.collection('profiles').doc(memberId).collection('groups').doc(groupId),
        );
      });
    },

    async transferOwnership(request) {
      const uid = authenticatedUser(request);
      const groupId = requiredId(request.data?.groupId, 'Grupo');
      const memberId = requiredId(request.data?.memberId, 'Participante');
      const groupRef = database.collection('groups').doc(groupId);
      const currentMemberRef = groupRef.collection('members').doc(uid);
      const nextMemberRef = groupRef.collection('members').doc(memberId);

      await database.runTransaction(async (transaction) => {
        const [group, nextMember] = await Promise.all([
          transaction.get(groupRef),
          transaction.get(nextMemberRef),
        ]);
        assertOwner(group, uid);
        if (memberId === uid || !nextMember.exists) {
          throw new HttpsError('failed-precondition', 'Escolha outro participante do grupo.');
        }
        const updatedAt = Timestamp.fromDate(now());
        transaction.update(groupRef, { ownerId: memberId, updatedAt });
        transaction.update(currentMemberRef, { role: 'member' });
        transaction.update(nextMemberRef, { role: 'owner' });
        transaction.update(
          database.collection('profiles').doc(uid).collection('groups').doc(groupId),
          {
            role: 'member',
            updatedAt,
          },
        );
        transaction.update(
          database.collection('profiles').doc(memberId).collection('groups').doc(groupId),
          {
            role: 'owner',
            updatedAt,
          },
        );
      });
    },

    async leave(request) {
      const uid = authenticatedUser(request);
      const groupId = requiredId(request.data?.groupId, 'Grupo');
      const groupRef = database.collection('groups').doc(groupId);
      const memberRef = groupRef.collection('members').doc(uid);

      await database.runTransaction(async (transaction) => {
        const [group, member] = await Promise.all([
          transaction.get(groupRef),
          transaction.get(memberRef),
        ]);
        if (!group.exists || !member.exists)
          throw new HttpsError('not-found', 'Grupo não encontrado.');
        if (group.data().ownerId === uid) {
          throw new HttpsError('failed-precondition', 'Transfira a propriedade antes de sair.');
        }
        transaction.delete(memberRef);
        transaction.delete(
          database.collection('profiles').doc(uid).collection('groups').doc(groupId),
        );
      });
    },
  };
}

module.exports = {
  INVITATION_DURATION_MS,
  authenticatedUser,
  createGroupHandlers,
  normalizeName,
  parseInvitationCode,
};
