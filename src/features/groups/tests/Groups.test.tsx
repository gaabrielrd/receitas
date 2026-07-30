import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { AuthProvider, FakeAuthService, type AuthProfile } from '@/features/auth';

import { GroupsPage } from '../components/GroupsPage';
import { GroupsProvider } from '../GroupsProvider';
import { parseGroupInvitation, validateGroupName, type GroupMember } from '../model';
import { FakeGroupsService, GroupsError, type FakeGroupSeed } from '../services';

const profile: AuthProfile = {
  uid: 'ana',
  displayName: 'Ana Cozinha',
  email: 'ana@example.com',
  photoUrl: null,
};

const owner: GroupMember = {
  uid: 'ana',
  name: 'Ana Cozinha',
  email: 'ana@example.com',
  photoUrl: null,
  role: 'owner',
  joinedAt: new Date('2026-07-27T12:00:00Z'),
};

const member: GroupMember = {
  uid: 'bia',
  name: 'Bia',
  email: 'bia@example.com',
  photoUrl: null,
  role: 'member',
  joinedAt: new Date('2026-07-27T12:00:00Z'),
};

function renderGroups(seed: readonly FakeGroupSeed[] = [], service = new FakeGroupsService(seed)) {
  return {
    service,
    user: userEvent.setup(),
    ...render(
      <AuthProvider service={new FakeAuthService({ initialProfile: profile })}>
        <GroupsProvider service={service}>
          <GroupsPage />
        </GroupsProvider>
      </AuthProvider>,
    ),
  };
}

describe('modelo de grupos', () => {
  it('valida nomes e calcula o estado temporal do convite', () => {
    expect(validateGroupName('   ')).toBe('Informe o nome do grupo.');
    expect(validateGroupName('Cozinha da Ana')).toBeNull();
    expect(
      parseGroupInvitation(
        'grupo',
        'token',
        {
          createdAt: new Date('2026-07-01T12:00:00Z'),
          expiresAt: new Date('2026-07-08T12:00:00Z'),
          revokedAt: null,
        },
        new Date('2026-07-09T12:00:00Z'),
      )?.status,
    ).toBe('expired');
  });
});

describe('área de grupos', () => {
  it('orienta o estado vazio, valida e cria a primeira cozinha', async () => {
    const { user } = renderGroups();

    expect(await screen.findByRole('heading', { name: 'Reúna quem vai cozinhar' })).toBeVisible();
    const name = screen.getByLabelText('Nome da nova cozinha');
    await user.click(screen.getByRole('button', { name: 'Criar grupo' }));
    expect(name).toHaveFocus();
    expect(screen.getByRole('alert')).toHaveTextContent('Informe o nome do grupo.');

    await user.type(name, 'Domingo em família');
    await user.click(screen.getByRole('button', { name: 'Criar grupo' }));

    expect(await screen.findByRole('heading', { name: 'Domingo em família' })).toBeVisible();
    expect(screen.getByRole('button', { name: /Domingo em família/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('permite ao proprietário copiar convite existente e administrar participantes', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { user } = renderGroups([
      {
        id: 'familia',
        name: 'Família',
        role: 'owner',
        members: [owner, member],
        invitations: [
          {
            code: 'familia.convite-existente',
            createdAt: new Date('2026-07-30T10:00:00Z'),
            expiresAt: new Date('2026-08-06T10:00:00Z'),
            status: 'active',
          },
        ],
      },
    ]);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');

    expect(await screen.findByText('Proprietário')).toBeVisible();
    await user.click(await screen.findByRole('button', { name: 'Copiar link' }));
    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/app/convite/familia.convite-existente`,
    );
    expect(screen.getByText('Link copiado.')).toBeVisible();

    await user.click(await screen.findByRole('button', { name: 'Gerar convite' }));
    expect(await screen.findByText(/familia\.convite-/)).toBeVisible();
    expect(screen.getByText('Válido por sete dias')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Remover' }));
    await waitFor(() => expect(screen.queryByText('bia@example.com')).not.toBeInTheDocument());
    expect(confirm).toHaveBeenCalledWith('Remover Bia deste grupo?');
    confirm.mockRestore();
  });

  it('oculta a gestão de convites para participantes e permite sair', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { user } = renderGroups([
      { id: 'amigos', name: 'Amigos', role: 'member', members: [member] },
    ]);

    expect(await screen.findByRole('heading', { name: 'Amigos' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Gerar convite' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sair do grupo' }));
    expect(await screen.findByRole('heading', { name: 'Reúna quem vai cozinhar' })).toBeVisible();
    confirm.mockRestore();
  });

  it('preserva o código e mostra erro quando o convite é inválido', async () => {
    const service = new FakeGroupsService();
    service.setOperationError(new GroupsError('Este convite não é mais válido.'));
    const { user } = renderGroups([], service);

    const code = await screen.findByLabelText('Recebeu um convite?');
    await user.type(code, 'grupo.expirado');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Este convite não é mais válido.');
    expect(code).toHaveValue('grupo.expirado');
  });
});
