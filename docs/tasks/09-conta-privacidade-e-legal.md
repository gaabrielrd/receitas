# Fase 09 — Conta, privacidade e conteúdo legal

## Contexto

Com dados compartilhados e assinatura real, o produto precisa oferecer um ciclo de saída previsível, sem apagar o histórico do grupo nem manter acesso ou cobrança indevidos.

## Objetivo

Permitir exclusão segura da conta, anonimização de autoria, cancelamento da assinatura e acesso público aos documentos de Privacidade, Termos e Assinatura/Cancelamento.

## Requisitos relacionados

- RF-12.
- RN-07, RN-19 e RN-20.
- CA-16.
- Restrições de privacidade e revisão jurídica do PRD.

## Dependências

- Fase 08 concluída.
- Conteúdo jurídico revisado fornecido antes de ativar pagamentos em produção.

## Suposições

- Pessoa proprietária deve transferir todos os grupos antes de excluir a conta.
- Dados compartilhados permanecem com autoria anonimizada.
- Registros obrigatórios do Stripe seguem retenção externa e não aparecem como conta ativa.

## Solução proposta

Completar `auth` com fluxo transacional de exclusão coordenado por Function. A operação valida propriedade, cancela a assinatura, anonimiza referências compartilhadas, remove perfil e autenticação e apresenta resultado recuperável. A feature `legal` publica páginas estáticas versionadas.

## Escopo

- Tela de conta com plano, grupos possuídos e ação de exclusão.
- Bloqueio com orientação para transferência de grupos.
- Confirmação forte e estado de processamento.
- Cancelamento Stripe e anonimização de autoria.
- Remoção de perfil, consumo de IA elegível e credencial Firebase.
- Páginas públicas de Privacidade, Termos e Assinatura/Cancelamento.
- Registro de versão aceita quando exigido pelo conteúdo revisado.

## Não escopo

- Redação jurídica automática, exportação de dados, central de suporte ou reembolso no app.

## Critérios de aceite

- [ ] Proprietária de grupo não exclui a conta até transferir propriedade.
- [ ] Confirmação cancelada não altera dados nem assinatura.
- [ ] Exclusão cancela a assinatura e impede novo login com a credencial removida.
- [ ] Perfil deixa de aparecer e autoria compartilhada fica anonimizada.
- [ ] Receitas e sessões do grupo permanecem utilizáveis.
- [ ] Falha parcial fica observável e pode ser retomada sem duplicar efeitos.
- [ ] Páginas legais são públicas, acessíveis e exibem versão/data.
- [ ] `npm run validate` passa.

## Tarefas

- [ ] Definir contrato idempotente e etapas da exclusão no servidor.
- [ ] Implementar verificação de grupos possuídos e orientação de transferência.
- [ ] Implementar cancelamento Stripe e anonimização transacional.
- [ ] Remover perfil, contadores elegíveis e usuário Authentication na ordem recuperável.
- [ ] Criar tela de conta, confirmação e acompanhamento do processamento.
- [ ] Gerar feature `legal` e rotas públicas para os três documentos.
- [ ] Inserir somente conteúdo revisado e registrar versão/data aplicável.
- [ ] Testar bloqueio, sucesso, falha intermediária, repetição e anonimização.
- [ ] Atualizar documentação de retenção e validar.

## Riscos

- Exclusão atravessa provedores e não é uma transação única; usar etapas idempotentes e estado de operação.
- Anonimização incompleta pode expor nome ou foto em eventos históricos.
- Lançar cobrança sem conteúdo jurídico revisado cria risco operacional e legal.
