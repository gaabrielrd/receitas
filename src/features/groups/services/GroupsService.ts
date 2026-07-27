import type { GroupInvitation, GroupMember, GroupSummary } from '../model';

export interface CollectionObserver<T> {
  next: (items: readonly T[]) => void;
  error: (error: unknown) => void;
}

export type StopObservation = () => void;

export interface GroupsService {
  observeGroups: (userId: string, observer: CollectionObserver<GroupSummary>) => StopObservation;
  observeMembers: (groupId: string, observer: CollectionObserver<GroupMember>) => StopObservation;
  observeInvitations: (
    groupId: string,
    observer: CollectionObserver<GroupInvitation>,
  ) => StopObservation;
  createGroup: (name: string) => Promise<{ groupId: string }>;
  renameGroup: (groupId: string, name: string) => Promise<void>;
  createInvitation: (groupId: string) => Promise<{ code: string }>;
  revokeInvitation: (code: string) => Promise<void>;
  acceptInvitation: (code: string) => Promise<{ groupId: string }>;
  removeMember: (groupId: string, memberId: string) => Promise<void>;
  transferOwnership: (groupId: string, memberId: string) => Promise<void>;
  leaveGroup: (groupId: string) => Promise<void>;
}

export class GroupsError extends Error {
  public readonly code: string;

  public constructor(message: string, code = 'groups/unknown') {
    super(message);
    this.name = 'GroupsError';
    this.code = code;
  }
}
