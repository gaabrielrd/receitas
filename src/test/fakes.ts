import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import type { Functions } from 'firebase/functions';
import type { FirebaseStorage } from 'firebase/storage';

import type { AppServices } from '@/app/providers';

const fakeClient = Object.freeze({});

export function createFakeAppServices(overrides: Partial<AppServices> = {}): AppServices {
  return {
    app: fakeClient as FirebaseApp,
    appCheck: null,
    auth: { client: fakeClient as Auth },
    database: { client: fakeClient as Firestore },
    files: { client: fakeClient as FirebaseStorage },
    functions: { client: fakeClient as Functions },
    runtime: {
      environment: 'test',
      usesEmulators: true,
    },
    ...overrides,
  };
}
