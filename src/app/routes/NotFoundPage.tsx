import { Link } from 'react-router-dom';

import { StatusView } from '@/shared/components';

export function NotFoundPage() {
  return (
    <StatusView
      kind="empty"
      title="Esta página não está na receita"
      description="O endereço pode estar incorreto ou a página ainda não existe."
    >
      <Link to="/">Voltar ao início</Link>
    </StatusView>
  );
}
