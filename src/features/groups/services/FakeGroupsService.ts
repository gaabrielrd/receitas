import type { GroupInvitation, GroupMember, GroupRole, GroupSummary } from '../model';
import { GroupsError, type CollectionObserver, type GroupsService } from './GroupsService';

const NOW = new Date('2026-07-27T12:00:00.000Z');

export interface FakeGroupSeed {
  id: string;
  name: string;
  role?: GroupRole;
  members?: readonly GroupMember[];
  invitations?: readonly GroupInvitation[];
}

export class FakeGroupsService implements GroupsService {
  private readonly groups = new Map<string, GroupSummary>();
  private readonly members = new Map<string, GroupMember[]>();
  private readonly invitations = new Map<string, GroupInvitation[]>();
  private groupsObserver: CollectionObserver<GroupSummary> | null = null;
  private readonly memberObservers = new Map<string, CollectionObserver<GroupMember>>();
  private readonly invitationObservers = new Map<string, CollectionObserver<GroupInvitation>>();
  private operationError: GroupsError | null = null;
  private sequence = 0;

  public constructor(seed: readonly FakeGroupSeed[] = []) {
    for (const group of seed) {
      this.groups.set(group.id, {
        id: group.id,
        name: group.name,
        role: group.role ?? 'owner',
        joinedAt: NOW,
      });
      this.members.set(group.id, [...(group.members ?? [])]);
      this.invitations.set(group.id, [...(group.invitations ?? [])]);
    }
  }

  public observeGroups(_userId: string, observer: CollectionObserver<GroupSummary>) {
    this.groupsObserver = observer;
    observer.next(this.groupList());
    return () => {
      if (this.groupsObserver === observer) this.groupsObserver = null;
    };
  }

  public observeMembers(groupId: string, observer: CollectionObserver<GroupMember>) {
    this.memberObservers.set(groupId, observer);
    observer.next(this.members.get(groupId) ?? []);
    return () => this.memberObservers.delete(groupId);
  }

  public observeInvitations(groupId: string, observer: CollectionObserver<GroupInvitation>) {
    this.invitationObservers.set(groupId, observer);
    observer.next(this.invitations.get(groupId) ?? []);
    return () => this.invitationObservers.delete(groupId);
  }

  public createGroup(name: string) {
    this.throwIfNeeded();
    const groupId = `grupo-${++this.sequence}`;
    this.groups.set(groupId, { id: groupId, name, role: 'owner', joinedAt: NOW });
    this.members.set(groupId, []);
    this.emitGroups();
    return Promise.resolve({ groupId });
  }

  public renameGroup(groupId: string, name: string) {
    this.throwIfNeeded();
    const group = this.requireGroup(groupId);
    this.groups.set(groupId, { ...group, name });
    this.emitGroups();
    return Promise.resolve();
  }

  public createInvitation(groupId: string) {
    this.throwIfNeeded();
    this.requireGroup(groupId);
    const code = `${groupId}.convite-${++this.sequence}`;
    const invitation: GroupInvitation = {
      code,
      createdAt: NOW,
      expiresAt: new Date(NOW.getTime() + 7 * 86_400_000),
      status: 'active',
    };
    this.invitations.set(groupId, [invitation, ...(this.invitations.get(groupId) ?? [])]);
    this.emitInvitations(groupId);
    return Promise.resolve({ code });
  }

  public revokeInvitation(code: string) {
    this.throwIfNeeded();
    const [groupId] = code.split('.');
    this.invitations.set(
      groupId!,
      (this.invitations.get(groupId!) ?? []).map((invitation) =>
        invitation.code === code ? { ...invitation, status: 'revoked' } : invitation,
      ),
    );
    this.emitInvitations(groupId!);
    return Promise.resolve();
  }

  public acceptInvitation(code: string) {
    this.throwIfNeeded();
    const [groupId] = code.split('.');
    const invitation = (this.invitations.get(groupId!) ?? []).find((item) => item.code === code);
    if (!invitation || invitation.status !== 'active') {
      throw new GroupsError('Este convite não é mais válido.', 'groups/invitation-invalid');
    }
    const group = this.requireGroup(groupId!);
    this.groups.set(group.id, { ...group, role: 'member' });
    this.emitGroups();
    return Promise.resolve({ groupId: group.id });
  }

  public removeMember(groupId: string, memberId: string) {
    this.throwIfNeeded();
    this.members.set(
      groupId,
      (this.members.get(groupId) ?? []).filter((member) => member.uid !== memberId),
    );
    this.emitMembers(groupId);
    return Promise.resolve();
  }

  public transferOwnership(groupId: string, memberId: string) {
    this.throwIfNeeded();
    const group = this.requireGroup(groupId);
    this.groups.set(groupId, { ...group, role: 'member' });
    this.members.set(
      groupId,
      (this.members.get(groupId) ?? []).map((member) => ({
        ...member,
        role: member.uid === memberId ? 'owner' : 'member',
      })),
    );
    this.emitGroups();
    this.emitMembers(groupId);
    return Promise.resolve();
  }

  public leaveGroup(groupId: string) {
    this.throwIfNeeded();
    this.groups.delete(groupId);
    this.emitGroups();
    return Promise.resolve();
  }

  public setOperationError(error: GroupsError | null) {
    this.operationError = error;
  }

  public failGroups(error: GroupsError) {
    this.groupsObserver?.error(error);
  }

  private groupList() {
    return [...this.groups.values()];
  }

  private requireGroup(groupId: string) {
    const group = this.groups.get(groupId);
    if (!group) throw new GroupsError('Grupo não encontrado.', 'groups/not-found');
    return group;
  }

  private throwIfNeeded() {
    if (this.operationError) throw this.operationError;
  }

  private emitGroups() {
    this.groupsObserver?.next(this.groupList());
  }

  private emitMembers(groupId: string) {
    this.memberObservers.get(groupId)?.next(this.members.get(groupId) ?? []);
  }

  private emitInvitations(groupId: string) {
    this.invitationObservers.get(groupId)?.next(this.invitations.get(groupId) ?? []);
  }
}
