import {
  collection,
  onSnapshot,
  query,
  type DocumentData,
  type Firestore,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { httpsCallable, type Functions } from 'firebase/functions';

import {
  normalizeGroupName,
  parseGroupInvitation,
  parseGroupMember,
  parseGroupSummary,
  validateGroupName,
  type GroupInvitation,
  type GroupMember,
  type GroupSummary,
} from '../model';
import { GroupsError, type CollectionObserver, type GroupsService } from './GroupsService';

function readableError(error: unknown) {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code).replace('functions/', 'groups/')
      : 'groups/unknown';

  const messages: Record<string, string> = {
    'groups/unauthenticated': 'Entre novamente para continuar.',
    'groups/permission-denied': 'Você não tem permissão para realizar esta ação.',
    'groups/not-found': 'O grupo ou convite não foi encontrado.',
    'groups/failed-precondition': 'Esta ação não pode ser concluída no estado atual.',
    'groups/already-exists': 'Você já participa deste grupo.',
    'groups/invalid-argument': 'Revise os dados informados e tente novamente.',
  };

  return new GroupsError(messages[code] ?? 'Não foi possível atualizar o grupo.', code);
}

function parseCollection<T>(
  snapshots: readonly QueryDocumentSnapshot<DocumentData>[],
  parser: (snapshot: QueryDocumentSnapshot<DocumentData>) => T | null,
) {
  return snapshots.map(parser).filter((item): item is T => item !== null);
}

export class FirebaseGroupsService implements GroupsService {
  private readonly database: Firestore;
  private readonly functions: Functions;

  public constructor(database: Firestore, functions: Functions) {
    this.database = database;
    this.functions = functions;
  }

  public observeGroups(userId: string, observer: CollectionObserver<GroupSummary>) {
    return onSnapshot(
      query(collection(this.database, 'profiles', userId, 'groups')),
      (snapshot) => {
        const groups = parseCollection(snapshot.docs, (item) =>
          parseGroupSummary(item.id, item.data()),
        ).sort((a, b) => a.joinedAt.getTime() - b.joinedAt.getTime());
        observer.next(groups);
      },
      (error) => observer.error(readableError(error)),
    );
  }

  public observeMembers(groupId: string, observer: CollectionObserver<GroupMember>) {
    return onSnapshot(
      query(collection(this.database, 'groups', groupId, 'members')),
      (snapshot) => {
        const members = parseCollection(snapshot.docs, (item) =>
          parseGroupMember(item.id, item.data()),
        ).sort((a, b) =>
          a.role === b.role ? a.name.localeCompare(b.name) : a.role === 'owner' ? -1 : 1,
        );
        observer.next(members);
      },
      (error) => observer.error(readableError(error)),
    );
  }

  public observeInvitations(groupId: string, observer: CollectionObserver<GroupInvitation>) {
    return onSnapshot(
      query(collection(this.database, 'groups', groupId, 'invitations')),
      (snapshot) => {
        const invitations = parseCollection(snapshot.docs, (item) =>
          parseGroupInvitation(groupId, item.id, item.data()),
        ).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        observer.next(invitations);
      },
      (error) => observer.error(readableError(error)),
    );
  }

  public async createGroup(name: string) {
    const issue = validateGroupName(name);
    if (issue) throw new GroupsError(issue, 'groups/invalid-name');
    return this.call<{ name: string }, { groupId: string }>('groupCreate', {
      name: normalizeGroupName(name),
    });
  }

  public async renameGroup(groupId: string, name: string) {
    const issue = validateGroupName(name);
    if (issue) throw new GroupsError(issue, 'groups/invalid-name');
    await this.call('groupRename', { groupId, name: normalizeGroupName(name) });
  }

  public createInvitation(groupId: string) {
    return this.call<Record<string, string>, { code: string }>('groupInvitationCreate', {
      groupId,
    });
  }

  public async revokeInvitation(code: string) {
    await this.call('groupInvitationRevoke', { code });
  }

  public acceptInvitation(code: string) {
    return this.call<Record<string, string>, { groupId: string }>('groupInvitationAccept', {
      code: code.trim(),
    });
  }

  public async removeMember(groupId: string, memberId: string) {
    await this.call('groupMemberRemove', { groupId, memberId });
  }

  public async transferOwnership(groupId: string, memberId: string) {
    await this.call('groupOwnershipTransfer', { groupId, memberId });
  }

  public async leaveGroup(groupId: string) {
    await this.call('groupLeave', { groupId });
  }

  private async call<Request, Response = void>(name: string, data: Request): Promise<Response> {
    try {
      const result = await httpsCallable<Request, Response>(this.functions, name)(data);
      return result.data;
    } catch (error) {
      throw readableError(error);
    }
  }
}
