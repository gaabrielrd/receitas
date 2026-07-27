import { StatusView } from '@/shared/components';

export function AuthenticatedPlaceholderPage() {
  return (
    <StatusView
      kind="empty"
      title="Sua cozinha compartilhada começa aqui"
      description="O acesso com Google e os grupos privados entram na próxima fase do desenvolvimento."
    />
  );
}
