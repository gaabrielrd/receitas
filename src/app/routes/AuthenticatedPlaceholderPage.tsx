import { StatusView } from '@/shared/components';

export function AuthenticatedPlaceholderPage() {
  return (
    <StatusView
      kind="empty"
      title="Você já está na sua cozinha"
      description="Seu acesso está protegido. Os grupos privados entram na próxima fase do desenvolvimento."
    />
  );
}
