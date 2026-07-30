const { onCall } = require('firebase-functions/v2/https');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');

const { createGroupHandlers } = require('./groups');
const { createAIGenerationHandlers, geminiApiKey } = require('./ai-generation');

if (getApps().length === 0) initializeApp();
const groupHandlers = createGroupHandlers({ database: getFirestore() });
const aiHandlers = createAIGenerationHandlers({
  database: getFirestore(),
  storage: getStorage(),
  projectId: getApps()[0].options.projectId,
});
const callableOptions = { enforceAppCheck: true };

/**
 * Endpoint neutro usado somente para validar a fronteira e o emulador local.
 * Funções de domínio serão adicionadas pelas fases que realmente precisarem delas.
 */
exports.foundationHealth = onCall(() => ({ status: 'ready' }));

exports.groupCreate = onCall(callableOptions, groupHandlers.create);
exports.groupRename = onCall(callableOptions, groupHandlers.rename);
exports.groupInvitationCreate = onCall(callableOptions, groupHandlers.createInvitation);
exports.groupInvitationRevoke = onCall(callableOptions, groupHandlers.revokeInvitation);
exports.groupInvitationAccept = onCall(callableOptions, groupHandlers.acceptInvitation);
exports.groupMemberRemove = onCall(callableOptions, groupHandlers.removeMember);
exports.groupOwnershipTransfer = onCall(callableOptions, groupHandlers.transferOwnership);
exports.groupLeave = onCall(callableOptions, groupHandlers.leave);

exports.aiGenerateRecipePreview = onCall(
  { ...callableOptions, secrets: [geminiApiKey] },
  aiHandlers.generateRecipePreview,
);
exports.aiGenerateRecipeImage = onCall(callableOptions, aiHandlers.generateRecipeImage);
