export const GROUP_DOCUMENT_VERSION = 1;
export const INVITATION_VALIDITY_DAYS = 7;

export type GroupRole = 'owner' | 'member';

export interface GroupSummary {
  id: string;
  name: string;
  role: GroupRole;
  joinedAt: Date;
}

export interface GroupMember {
  uid: string;
  name: string;
  email: string;
  photoUrl: string | null;
  role: GroupRole;
  joinedAt: Date;
}

export type GroupInvitationStatus = 'active' | 'revoked' | 'expired';

export interface GroupInvitation {
  code: string;
  createdAt: Date;
  expiresAt: Date;
  status: GroupInvitationStatus;
}

interface TimestampLike {
  toDate: () => Date;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (isRecord(value) && typeof value.toDate === 'function') {
    const date = (value as unknown as TimestampLike).toDate();
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

export function normalizeGroupName(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

export function validateGroupName(value: string) {
  const name = normalizeGroupName(value);
  if (!name) return 'Informe o nome do grupo.';
  if (name.length > 80) return 'Use no máximo 80 caracteres.';
  return null;
}

export function parseGroupSummary(id: string, value: unknown): GroupSummary | null {
  if (!isRecord(value)) return null;
  const joinedAt = parseDate(value.joinedAt);
  if (
    typeof value.name !== 'string' ||
    !value.name.trim() ||
    (value.role !== 'owner' && value.role !== 'member') ||
    !joinedAt
  ) {
    return null;
  }

  return { id, name: value.name, role: value.role, joinedAt };
}

export function parseGroupMember(id: string, value: unknown): GroupMember | null {
  if (!isRecord(value)) return null;
  const joinedAt = parseDate(value.joinedAt);
  if (
    value.uid !== id ||
    typeof value.name !== 'string' ||
    !value.name.trim() ||
    typeof value.email !== 'string' ||
    (value.photoUrl !== null && typeof value.photoUrl !== 'string') ||
    (value.role !== 'owner' && value.role !== 'member') ||
    !joinedAt
  ) {
    return null;
  }

  return {
    uid: id,
    name: value.name,
    email: value.email,
    photoUrl: value.photoUrl,
    role: value.role,
    joinedAt,
  };
}

export function parseGroupInvitation(
  groupId: string,
  token: string,
  value: unknown,
  now = new Date(),
): GroupInvitation | null {
  if (!isRecord(value)) return null;
  const createdAt = parseDate(value.createdAt);
  const expiresAt = parseDate(value.expiresAt);
  if (!createdAt || !expiresAt || typeof value.revokedAt === 'undefined') return null;

  const revoked = value.revokedAt !== null;
  return {
    code: `${groupId}.${token}`,
    createdAt,
    expiresAt,
    status: revoked ? 'revoked' : expiresAt <= now ? 'expired' : 'active',
  };
}
