import { readFirebaseConfig } from '../providers';

const validEnvironment = {
  MODE: 'development',
  VITE_FIREBASE_API_KEY: 'public-api-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'demo-receitas.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'demo-receitas',
  VITE_FIREBASE_STORAGE_BUCKET: 'demo-receitas.firebasestorage.app',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '000000000000',
  VITE_FIREBASE_APP_ID: '1:000000000000:web:demo',
  VITE_FIREBASE_FUNCTIONS_REGION: 'us-central1',
  VITE_USE_FIREBASE_EMULATORS: 'true',
};

describe('readFirebaseConfig', () => {
  it('aceita a configuração pública local e ativa emuladores', () => {
    const result = readFirebaseConfig(validEnvironment);

    expect(result).toEqual({
      ok: true,
      value: {
        appCheckSiteKey: null,
        environment: 'development',
        functionsRegion: 'us-central1',
        options: {
          apiKey: 'public-api-key',
          appId: '1:000000000000:web:demo',
          authDomain: 'demo-receitas.firebaseapp.com',
          messagingSenderId: '000000000000',
          projectId: 'demo-receitas',
          storageBucket: 'demo-receitas.firebasestorage.app',
        },
        useEmulators: true,
      },
    });
  });

  it('informa apenas o nome de variáveis ausentes, sem expor outros valores', () => {
    const result = readFirebaseConfig({
      ...validEnvironment,
      VITE_FIREBASE_API_KEY: 'valor-que-nao-deve-aparecer',
      VITE_FIREBASE_PROJECT_ID: '',
    });

    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).toContain('VITE_FIREBASE_PROJECT_ID');
    expect(JSON.stringify(result)).not.toContain('valor-que-nao-deve-aparecer');
  });

  it('impede a versão de produção de apontar para emuladores', () => {
    const result = readFirebaseConfig({ ...validEnvironment, MODE: 'production' });

    expect(result).toEqual({
      ok: false,
      issue: {
        fields: ['VITE_USE_FIREBASE_EMULATORS'],
        title: 'Configuração de produção inválida',
        message: 'A versão de produção não pode apontar para os emuladores locais.',
      },
    });
  });

  it('exige App Check quando o app usa serviços gerenciados', () => {
    const result = readFirebaseConfig({
      ...validEnvironment,
      VITE_USE_FIREBASE_EMULATORS: 'false',
    });

    expect(result).toEqual({
      ok: false,
      issue: {
        fields: ['VITE_FIREBASE_APPCHECK_SITE_KEY'],
        title: 'Configuração do App Check incompleta',
        message: 'Informe a chave pública do reCAPTCHA Enterprise usada pelo Firebase App Check.',
      },
    });
  });
});
