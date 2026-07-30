import { useRef, useState, type FormEvent } from 'react';

import { useAuth } from '@/features/auth';
import { Button, Icon, StatusView } from '@/shared/components';

import { validateGroupName } from '../model';
import { useGroups } from '../groupsContext';
import styles from './GroupsPage.module.css';

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(date);
}

function CreateGroupForm() {
  const { createGroup, status } = useGroups();
  const [name, setName] = useState('');
  const [issue, setIssue] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const validation = validateGroupName(name);
    if (validation) {
      setIssue(validation);
      inputRef.current?.focus();
      return;
    }
    try {
      await createGroup(name);
      setName('');
      setIssue(null);
    } catch {
      // O provider mantém a mensagem observável sem descartar a entrada.
    }
  }

  return (
    <form className={styles.createForm} onSubmit={(event) => void submit(event)}>
      <label htmlFor="group-name">Nome da nova cozinha</label>
      <div className={styles.inlineField}>
        <input
          ref={inputRef}
          id="group-name"
          value={name}
          maxLength={80}
          aria-invalid={Boolean(issue)}
          aria-describedby={issue ? 'group-name-error' : undefined}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ex.: Domingo em família"
        />
        <Button type="submit" disabled={status === 'saving'}>
          Criar grupo
        </Button>
      </div>
      {issue ? (
        <span id="group-name-error" className={styles.fieldError} role="alert">
          {issue}
        </span>
      ) : null}
    </form>
  );
}

function JoinGroupForm() {
  const { acceptInvitation, status } = useGroups();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!code.trim()) return;
    try {
      await acceptInvitation(code);
      setCode('');
      setMessage('Convite aceito. A cozinha já está na sua lista.');
    } catch {
      setMessage(null);
    }
  }

  return (
    <form className={styles.joinForm} onSubmit={(event) => void submit(event)}>
      <label htmlFor="invitation-code">Recebeu um convite?</label>
      <div className={styles.inlineField}>
        <input
          id="invitation-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="Cole o código aqui"
        />
        <Button variant="secondary" type="submit" disabled={!code.trim() || status === 'saving'}>
          Entrar
        </Button>
      </div>
      {message ? <p className={styles.successMessage}>{message}</p> : null}
    </form>
  );
}

function InvitationManagement() {
  const { createInvitation, invitations, revokeInvitation, status } = useGroups();
  const [lastCode, setLastCode] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);

  async function create() {
    try {
      const code = await createInvitation();
      setLastCode(code);
      setCopyMessage(null);
    } catch {
      // Mensagem fornecida pelo provider.
    }
  }

  async function copy(code: string) {
    const link = `${window.location.origin}/app/convite/${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopyMessage('Link copiado.');
    } catch {
      setCopyMessage('Não foi possível copiar automaticamente. Selecione o código abaixo.');
    }
  }

  return (
    <section className={styles.managementSection} aria-labelledby="group-invitations-title">
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.eyebrow}>Acesso</p>
          <h2 id="group-invitations-title">Convites</h2>
        </div>
        <Button onClick={() => void create()} disabled={status === 'saving'}>
          Gerar convite
        </Button>
      </div>

      {lastCode ? (
        <div className={styles.newInvitation} role="status">
          <span>Válido por sete dias</span>
          <code>{lastCode}</code>
          <Button variant="secondary" onClick={() => void copy(lastCode)}>
            Copiar link
          </Button>
        </div>
      ) : null}
      {copyMessage ? <p className={styles.helpText}>{copyMessage}</p> : null}

      {invitations.length > 0 ? (
        <ul className={styles.invitationList}>
          {invitations.map((invitation) => (
            <li key={invitation.code}>
              <div>
                <strong>
                  {invitation.status === 'active' ? 'Convite ativo' : 'Convite encerrado'}
                </strong>
                <span>
                  {invitation.status === 'revoked'
                    ? 'Revogado'
                    : invitation.status === 'expired'
                      ? 'Expirado'
                      : `Expira em ${formatDate(invitation.expiresAt)}`}
                </span>
              </div>
              {invitation.status === 'active' ? (
                <div className={styles.invitationActions}>
                  <Button variant="secondary" onClick={() => void copy(invitation.code)}>
                    Copiar link
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => void revokeInvitation(invitation.code).catch(() => undefined)}
                  >
                    Revogar
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.helpText}>Nenhum convite gerado ainda.</p>
      )}
    </section>
  );
}

function MemberManagement() {
  const { session } = useAuth();
  const { leaveGroup, members, removeMember, selectedGroup, transferOwnership, status } =
    useGroups();
  if (!selectedGroup || session.status !== 'authenticated') return null;
  const isOwner = selectedGroup.role === 'owner';

  async function confirmRemove(memberId: string, name: string) {
    if (!window.confirm(`Remover ${name} deste grupo?`)) return;
    await removeMember(memberId).catch(() => undefined);
  }

  async function confirmTransfer(memberId: string, name: string) {
    if (!window.confirm(`Transferir a propriedade para ${name}?`)) return;
    await transferOwnership(memberId).catch(() => undefined);
  }

  async function confirmLeave() {
    if (!window.confirm('Sair deste grupo? Você perderá o acesso às receitas compartilhadas.'))
      return;
    await leaveGroup().catch(() => undefined);
  }

  return (
    <section className={styles.managementSection} aria-labelledby="group-members-title">
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.eyebrow}>Pessoas</p>
          <h2 id="group-members-title">Participantes</h2>
        </div>
        <span className={styles.count}>{members.length}</span>
      </div>

      <ul className={styles.memberList}>
        {members.map((member) => {
          const isCurrentUser = member.uid === session.profile.uid;
          return (
            <li key={member.uid}>
              <div className={styles.avatar} aria-hidden="true">
                {member.photoUrl ? <img src={member.photoUrl} alt="" /> : member.name.slice(0, 1)}
              </div>
              <div className={styles.memberIdentity}>
                <strong>
                  {member.name} {isCurrentUser ? <span>(você)</span> : null}
                </strong>
                <span>{member.role === 'owner' ? 'Proprietário' : member.email}</span>
              </div>
              {isOwner && !isCurrentUser && member.role !== 'owner' ? (
                <div className={styles.memberActions}>
                  <Button
                    variant="secondary"
                    disabled={status === 'saving'}
                    onClick={() => void confirmTransfer(member.uid, member.name)}
                  >
                    Tornar proprietário
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={status === 'saving'}
                    onClick={() => void confirmRemove(member.uid, member.name)}
                  >
                    Remover
                  </Button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {!isOwner ? (
        <div className={styles.leaveAction}>
          <Button
            variant="secondary"
            disabled={status === 'saving'}
            onClick={() => void confirmLeave()}
          >
            Sair do grupo
          </Button>
        </div>
      ) : (
        <p className={styles.helpText}>
          Para sair, transfira primeiro a propriedade para outra pessoa.
        </p>
      )}
    </section>
  );
}

function ActiveGroup() {
  const { renameGroup, selectedGroup, status } = useGroups();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(selectedGroup?.name ?? '');

  if (!selectedGroup) return null;

  async function submitRename(event: FormEvent) {
    event.preventDefault();
    if (validateGroupName(name)) return;
    try {
      await renameGroup(name);
      setEditing(false);
    } catch {
      // Mantém o campo aberto e a entrada preservada.
    }
  }

  return (
    <article className={styles.workspace} key={selectedGroup.id}>
      <header className={styles.workspaceHeader}>
        <div>
          <p className={styles.eyebrow}>Cozinha selecionada</p>
          <h1>{selectedGroup.name}</h1>
          <p>
            {selectedGroup.role === 'owner'
              ? 'Você administra este espaço compartilhado.'
              : 'Você participa deste espaço compartilhado.'}
          </p>
        </div>
        {selectedGroup.role === 'owner' ? (
          <Button
            variant="secondary"
            onClick={() => {
              setName(selectedGroup.name);
              setEditing((current) => !current);
            }}
          >
            Renomear
          </Button>
        ) : null}
      </header>

      {editing ? (
        <form className={styles.renameForm} onSubmit={(event) => void submitRename(event)}>
          <label htmlFor="rename-group">Novo nome</label>
          <div className={styles.inlineField}>
            <input
              id="rename-group"
              value={name}
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
            />
            <Button type="submit" disabled={status === 'saving'}>
              Salvar nome
            </Button>
          </div>
        </form>
      ) : null}

      <MemberManagement />
      {selectedGroup.role === 'owner' ? <InvitationManagement /> : null}
    </article>
  );
}

export function GroupsPage() {
  const { clearError, error, groups, selectedGroup, selectGroup, status } = useGroups();

  if (status === 'loading') {
    return (
      <StatusView
        kind="loading"
        title="Abrindo suas cozinhas"
        description="Carregando os grupos dos quais você participa."
      />
    );
  }

  return (
    <div className={styles.page}>
      {error ? (
        <div className={styles.errorBanner} role="alert">
          <span>{error}</span>
          <button type="button" onClick={clearError} aria-label="Fechar aviso">
            Fechar
          </button>
        </div>
      ) : null}

      <aside className={styles.sidebar} aria-label="Seus grupos">
        <div className={styles.sidebarHeading}>
          <Icon name="group" />
          <div>
            <span>Suas cozinhas</span>
            <strong>{groups.length}</strong>
          </div>
        </div>

        {groups.length > 0 ? (
          <nav aria-label="Selecionar grupo">
            {groups.map((group) => (
              <button
                key={group.id}
                type="button"
                className={group.id === selectedGroup?.id ? styles.activeGroup : styles.groupButton}
                aria-current={group.id === selectedGroup?.id ? 'page' : undefined}
                onClick={() => selectGroup(group.id)}
              >
                <span>{group.name}</span>
                <small>{group.role === 'owner' ? 'Proprietário' : 'Participante'}</small>
              </button>
            ))}
          </nav>
        ) : (
          <div className={styles.emptyNavigation}>
            <strong>Sua primeira cozinha começa aqui.</strong>
            <span>Crie um grupo ou use um convite para entrar.</span>
          </div>
        )}

        <CreateGroupForm />
        <JoinGroupForm />
      </aside>

      {selectedGroup ? (
        <ActiveGroup />
      ) : (
        <section className={styles.emptyWorkspace}>
          <Icon name="soup_kitchen" size="large" />
          <h1>Reúna quem vai cozinhar</h1>
          <p>O grupo mantém participantes, receitas e preparos no mesmo espaço privado.</p>
        </section>
      )}
    </div>
  );
}
