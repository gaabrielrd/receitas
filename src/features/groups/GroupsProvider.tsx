import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth';

import type { GroupInvitation, GroupMember, GroupSummary } from './model';
import { GroupsContext, type GroupsStatus } from './groupsContext';
import type { GroupsService } from './services';

interface GroupsProviderProps {
  children: ReactNode;
  service: GroupsService;
}

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : 'Não foi possível atualizar o grupo.';
}

export function GroupsProvider({ children, service }: GroupsProviderProps) {
  const { session } = useAuth();
  const [groups, setGroups] = useState<readonly GroupSummary[]>([]);
  const [groupsUserId, setGroupsUserId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [members, setMembers] = useState<readonly GroupMember[]>([]);
  const [membersGroupId, setMembersGroupId] = useState<string | null>(null);
  const [invitations, setInvitations] = useState<readonly GroupInvitation[]>([]);
  const [invitationsGroupId, setInvitationsGroupId] = useState<string | null>(null);
  const [status, setStatus] = useState<GroupsStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session.status !== 'authenticated') return;
    return service.observeGroups(session.profile.uid, {
      next: (nextGroups) => {
        setGroupsUserId(session.profile.uid);
        setGroups(nextGroups);
        setStatus('ready');
        setError(null);
      },
      error: (observationError) => {
        setGroupsUserId(session.profile.uid);
        setGroups([]);
        setStatus('error');
        setError(messageFrom(observationError));
      },
    });
  }, [service, session]);

  const visibleGroups = useMemo(
    () =>
      session.status === 'authenticated' && groupsUserId === session.profile.uid ? groups : [],
    [groups, groupsUserId, session],
  );
  const selectedGroup =
    visibleGroups.find((group) => group.id === selectedId) ?? visibleGroups[0] ?? null;

  useEffect(() => {
    if (!selectedGroup) return;
    return service.observeMembers(selectedGroup.id, {
      next: (nextMembers) => {
        setMembersGroupId(selectedGroup.id);
        setMembers(nextMembers);
      },
      error: (observationError) => setError(messageFrom(observationError)),
    });
  }, [selectedGroup, service]);

  useEffect(() => {
    if (!selectedGroup || selectedGroup.role !== 'owner') return;
    return service.observeInvitations(selectedGroup.id, {
      next: (nextInvitations) => {
        setInvitationsGroupId(selectedGroup.id);
        setInvitations(nextInvitations);
      },
      error: (observationError) => setError(messageFrom(observationError)),
    });
  }, [selectedGroup, service]);

  const perform = useCallback(async (operation: () => Promise<void>) => {
    setStatus('saving');
    setError(null);
    try {
      await operation();
      setStatus('ready');
    } catch (operationError) {
      setStatus('error');
      setError(messageFrom(operationError));
      throw operationError;
    }
  }, []);

  const createGroup = useCallback(
    async (name: string) => {
      let createdId = '';
      await perform(async () => {
        createdId = (await service.createGroup(name)).groupId;
      });
      setSelectedId(createdId);
    },
    [perform, service],
  );

  const requireSelected = useCallback(() => {
    if (!selectedGroup) throw new Error('Selecione um grupo para continuar.');
    return selectedGroup;
  }, [selectedGroup]);

  const value = useMemo(
    () => ({
      groups: visibleGroups,
      selectedGroup,
      members: selectedGroup?.id === membersGroupId ? members : [],
      invitations:
        selectedGroup?.role === 'owner' && selectedGroup.id === invitationsGroupId
          ? invitations
          : [],
      status:
        session.status === 'authenticated' && groupsUserId === session.profile.uid
          ? status
          : ('loading' as const),
      error,
      selectGroup: setSelectedId,
      createGroup,
      renameGroup: (name: string) => perform(() => service.renameGroup(requireSelected().id, name)),
      createInvitation: async () => {
        let code = '';
        await perform(async () => {
          code = (await service.createInvitation(requireSelected().id)).code;
        });
        return code;
      },
      revokeInvitation: (code: string) => perform(() => service.revokeInvitation(code)),
      acceptInvitation: async (code: string) => {
        let groupId = '';
        await perform(async () => {
          groupId = (await service.acceptInvitation(code)).groupId;
        });
        setSelectedId(groupId);
        return groupId;
      },
      removeMember: (memberId: string) =>
        perform(() => service.removeMember(requireSelected().id, memberId)),
      transferOwnership: (memberId: string) =>
        perform(() => service.transferOwnership(requireSelected().id, memberId)),
      leaveGroup: () => perform(() => service.leaveGroup(requireSelected().id)),
      clearError: () => setError(null),
    }),
    [
      createGroup,
      error,
      groupsUserId,
      invitations,
      invitationsGroupId,
      members,
      membersGroupId,
      perform,
      requireSelected,
      selectedGroup,
      service,
      session,
      status,
      visibleGroups,
    ],
  );

  return <GroupsContext value={value}>{children}</GroupsContext>;
}
