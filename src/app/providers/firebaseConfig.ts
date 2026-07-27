import type { FirebaseOptions } from 'firebase/app';

const requiredVariables = {
  VITE_FIREBASE_API_KEY: 'apiKey',
  VITE_FIREBASE_AUTH_DOMAIN: 'authDomain',
  VITE_FIREBASE_PROJECT_ID: 'projectId',
  VITE_FIREBASE_STORAGE_BUCKET: 'storageBucket',
  VITE_FIREBASE_MESSAGING_SENDER_ID: 'messagingSenderId',
  VITE_FIREBASE_APP_ID: 'appId',
} as const;

export interface FirebasePublicConfig {
  appCheckSiteKey: string | null;
  environment: string;
  functionsRegion: string;
  options: FirebaseOptions;
  useEmulators: boolean;
}

export interface FirebaseConfigurationIssue {
  fields: string[];
  message: string;
  title: string;
}

export type FirebaseConfigResult =
  { ok: true; value: FirebasePublicConfig } | { issue: FirebaseConfigurationIssue; ok: false };

function readText(environment: Record<string, unknown>, key: string) {
  const value = environment[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Valida somente presença e coerência. Os valores nunca são incluídos no erro,
 * pois mensagens de configuração podem acabar em logs ou capturas de tela.
 */
export function readFirebaseConfig(environment: Record<string, unknown>): FirebaseConfigResult {
  const missingFields = Object.keys(requiredVariables).filter(
    (key) => readText(environment, key).length === 0,
  );

  if (missingFields.length > 0) {
    return {
      ok: false,
      issue: {
        fields: missingFields,
        title: 'Configuração do Firebase incompleta',
        message: 'Copie .env.example para .env.local e preencha apenas as variáveis públicas.',
      },
    };
  }

  const emulatorSetting = readText(environment, 'VITE_USE_FIREBASE_EMULATORS') || 'false';
  if (!['true', 'false'].includes(emulatorSetting)) {
    return {
      ok: false,
      issue: {
        fields: ['VITE_USE_FIREBASE_EMULATORS'],
        title: 'Configuração do Firebase inválida',
        message: 'VITE_USE_FIREBASE_EMULATORS deve ser true ou false.',
      },
    };
  }

  const environmentName = readText(environment, 'MODE') || 'development';
  const useEmulators = emulatorSetting === 'true';
  const appCheckSiteKey = readText(environment, 'VITE_FIREBASE_APPCHECK_SITE_KEY');

  if (environmentName === 'production' && useEmulators) {
    return {
      ok: false,
      issue: {
        fields: ['VITE_USE_FIREBASE_EMULATORS'],
        title: 'Configuração de produção inválida',
        message: 'A versão de produção não pode apontar para os emuladores locais.',
      },
    };
  }

  if (!useEmulators && !appCheckSiteKey) {
    return {
      ok: false,
      issue: {
        fields: ['VITE_FIREBASE_APPCHECK_SITE_KEY'],
        title: 'Configuração do App Check incompleta',
        message: 'Informe a chave pública do reCAPTCHA Enterprise usada pelo Firebase App Check.',
      },
    };
  }

  const options = Object.fromEntries(
    Object.entries(requiredVariables).map(([environmentKey, firebaseKey]) => [
      firebaseKey,
      readText(environment, environmentKey),
    ]),
  ) as FirebaseOptions;

  return {
    ok: true,
    value: {
      appCheckSiteKey: appCheckSiteKey || null,
      environment: environmentName,
      functionsRegion: readText(environment, 'VITE_FIREBASE_FUNCTIONS_REGION') || 'us-central1',
      options,
      useEmulators,
    },
  };
}
