import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  type Firestore,
} from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';
import { getApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider, type AppCheck } from 'firebase/app-check';

import type { FirebasePublicConfig } from './firebaseConfig';

const APP_INSTANCE_NAME = 'receitas-web';

export interface AuthenticationService {
  readonly client: Auth;
}

export interface DatabaseService {
  readonly client: Firestore;
}

export interface FileStorageService {
  readonly client: FirebaseStorage;
}

export interface CallableFunctionsService {
  readonly client: Functions;
}

export interface AppServices {
  readonly app: FirebaseApp;
  readonly appCheck: AppCheck | null;
  readonly auth: AuthenticationService;
  readonly database: DatabaseService;
  readonly files: FileStorageService;
  readonly functions: CallableFunctionsService;
  readonly runtime: {
    environment: string;
    usesEmulators: boolean;
  };
}

function getOrCreateApp(config: FirebasePublicConfig) {
  try {
    return { app: getApp(APP_INSTANCE_NAME), created: false };
  } catch {
    return {
      app: initializeApp(config.options, APP_INSTANCE_NAME),
      created: true,
    };
  }
}

export function createFirebaseServices(config: FirebasePublicConfig): AppServices {
  const { app, created } = getOrCreateApp(config);

  const appCheck =
    created && !config.useEmulators && config.appCheckSiteKey
      ? initializeAppCheck(app, {
          provider: new ReCaptchaEnterpriseProvider(config.appCheckSiteKey),
          isTokenAutoRefreshEnabled: true,
        })
      : null;

  const auth = getAuth(app);
  let database: Firestore;
  if (created) {
    try {
      database = initializeFirestore(app, {
        localCache: persistentLocalCache({}),
      });
    } catch {
      database = getFirestore(app);
    }
  } else {
    database = getFirestore(app);
  }
  const files = getStorage(app);
  const functions = getFunctions(app, config.functionsRegion);

  if (config.useEmulators && created) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(database, '127.0.0.1', 8080);
    connectStorageEmulator(files, '127.0.0.1', 9199);
    connectFunctionsEmulator(functions, '127.0.0.1', 5001);
  }

  return {
    app,
    appCheck,
    auth: { client: auth },
    database: { client: database },
    files: { client: files },
    functions: { client: functions },
    runtime: {
      environment: config.environment,
      usesEmulators: config.useEmulators,
    },
  };
}
