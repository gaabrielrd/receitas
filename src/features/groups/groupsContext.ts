import { createContext, use } from 'react';

import type { GroupInvitation, GroupMember, GroupSummary } from './model';

export type GroupsStatus = 'loading' | 'ready' | 'saving' | 'error';

export interface GroupsContextValue {
  groups: readonly GroupSummary[];
  selectedGroup: GroupSummary | null;
  members: readonly GroupMember[];
  invitations: readonly GroupInvitation[];
  status: GroupsStatus;
  error: string | null;
  selectGroup: (groupId: string) => void;
  createGroup: (name: string) => Promise<void>;
  renameGroup: (name: string) => Promise<void>;
  createInvitation: () => Promise<string>;
  revokeInvitation: (code: string) => Promise<void>;
  acceptInvitation: (code: string) => Promise<string>;
  removeMember: (memberId: string) => Promise<void>;
  transferOwnership: (memberId: string) => Promise<void>;
  leaveGroup: () => Promise<void>;
  clearError: () => void;
}

export const GroupsContext = createContext<GroupsContextValue | null>(null);

export function useGroups() {
  const context = use(GroupsContext);
  if (!context) throw new Error('useGroups deve ser usado dentro de GroupsProvider.');
  return context;
}
