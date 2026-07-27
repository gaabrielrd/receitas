import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Button, StatusView } from '@/shared/components';

import { useGroups } from '../groupsContext';
import styles from './GroupsPage.module.css';

export function AcceptInvitationPage() {
  const { inviteCode = '' } = useParams();
  const navigate = useNavigate();
  const { acceptInvitation, error, status } = useGroups();
  const [accepted, setAccepted] = useState(false);

  async function accept() {
    try {
      await acceptInvitation(inviteCode);
      setAccepted(true);
    } catch {
      setAccepted(false);
    }
  }

  if (accepted) {
    return (
      <StatusView
        kind="empty"
        title="Convite aceito"
        description="Esta cozinha já está disponível na sua área compartilhada."
      >
        <Button onClick={() => void navigate('/app')}>Abrir cozinha</Button>
      </StatusView>
    );
  }

  return (
    <section className={styles.acceptPage}>
      <p className={styles.eyebrow}>Convite privado</p>
      <h1>Entrar nesta cozinha?</h1>
      <p>Ao aceitar, você poderá consultar e colaborar com as receitas deste grupo.</p>
      {error ? <p role="alert">{error}</p> : null}
      <Button onClick={() => void accept()} disabled={!inviteCode || status === 'saving'}>
        {status === 'saving' ? 'Aceitando…' : 'Entrar no grupo'}
      </Button>
    </section>
  );
}
