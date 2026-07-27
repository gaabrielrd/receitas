export interface AuthProfile {
  displayName: string;
  email: string;
  photoUrl: string | null;
  uid: string;
}

export interface ExternalAuthUser {
  displayName: unknown;
  email: unknown;
  photoURL?: unknown;
  uid: unknown;
}

export type SessionState =
  | { status: 'restoring' }
  | { status: 'anonymous' }
  | { message: string; status: 'error' }
  | { profile: AuthProfile; status: 'authenticated' };

export class InvalidAuthProfileError extends Error {
  public constructor() {
    super('O perfil recebido do provedor de identidade está incompleto.');
    this.name = 'InvalidAuthProfileError';
  }
}

function requiredText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export function parseAuthProfile(user: ExternalAuthUser): AuthProfile {
  const uid = requiredText(user.uid);
  const displayName = requiredText(user.displayName);
  const email = requiredText(user.email);
  const photoUrl =
    user.photoURL === null || user.photoURL === undefined ? null : requiredText(user.photoURL);

  if (!uid || !displayName || !email || !email.includes('@')) {
    throw new InvalidAuthProfileError();
  }

  if (user.photoURL !== null && user.photoURL !== undefined && !photoUrl) {
    throw new InvalidAuthProfileError();
  }

  return { displayName, email, photoUrl, uid };
}
