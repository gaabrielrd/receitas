const { onCall } = require('firebase-functions/v2/https');

/**
 * Endpoint neutro usado somente para validar a fronteira e o emulador local.
 * Funções de domínio serão adicionadas pelas fases que realmente precisarem delas.
 */
exports.foundationHealth = onCall(() => ({ status: 'ready' }));
