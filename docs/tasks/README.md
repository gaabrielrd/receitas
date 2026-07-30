# Roadmap de desenvolvimento

Este diretório transforma o [PRD](../prd.md) em entregas incrementais. Cada fase deve ser implementada isoladamente, revisada e validada antes do início da próxima. O objetivo é colocar primeiro o fluxo manual e colaborativo nas mãos das pessoas; IA e monetização entram somente depois que essa base estiver estável.

## Premissas do plano

- Uma fase por vez, preferencialmente em uma branch e um pull request próprios.
- Não há prazo fechado; a ordem representa dependência e redução de risco, não estimativa.
- Desenvolvimento e produção usam projetos Firebase e contas Stripe separados.
- Firebase Emulator Suite e Stripe em modo de teste são usados antes de qualquer serviço real.
- Dependências novas só entram na fase que demonstra sua necessidade.
- Nenhuma fase está concluída sem testes observáveis, documentação afetada e `npm run validate` verde.
- Conteúdo jurídico e ativação comercial dependem de revisão externa antes do lançamento.

## Fases

| Ordem | Fase                                                                   | Entrega utilizável                                                     | Depende de | Estado       |
| ----- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---------- | ------------ |
| 01    | [Fundação técnica](01-fundacao-tecnica.md)                             | Shell navegável, contratos Firebase, emuladores e base PWA             | Nenhuma    | Concluída    |
| 02    | [Autenticação](02-autenticacao.md)                                     | Login Google e rotas privadas                                          | 01         | Concluída    |
| 03    | [Grupos privados](03-grupos-privados.md)                               | Criar, acessar e administrar grupos e convites                         | 02         | Concluída    |
| 04    | [Receitas manuais](04-receitas-manuais.md)                             | Criar, editar, consultar e excluir receitas com imagem enviada         | 03         | Concluída    |
| 05    | [Sessões de preparo](05-sessoes-de-preparo.md)                         | Iniciar, acompanhar, concluir, reabrir e consultar preparos            | 04         | Em andamento |
| 06    | [Colaboração e offline](06-colaboracao-e-offline.md)                   | Atualização em tempo real, toasts, conflitos e sincronização offline   | 05         | Em validação |
| 07    | [IA e cotas](07-ia-e-cotas.md)                                         | Gerar receitas e imagens com cotas Free protegidas no servidor         | 06         | Em andamento |
| 08    | [Premium e Stripe](08-premium-e-stripe.md)                             | Assinar, gerenciar e cancelar Premium com cotas ampliadas              | 07         | Planejada    |
| 09    | [Conta, privacidade e conteúdo legal](09-conta-privacidade-e-legal.md) | Excluir conta, anonimizar dados e publicar páginas legais              | 08         | Planejada    |
| 10    | [Qualidade e lançamento](10-qualidade-e-lancamento.md)                 | Segurança, acessibilidade, desempenho e operação prontos para produção | 09         | Planejada    |

`Em validação` significa que a implementação principal existe, mas ainda faltam evidências exigidas pelos critérios de aceite. `Em andamento` indica implementação incompleta. Em 29 de julho de 2026, a fase 05 possui fluxo, regras e histórico, mas ainda não inicia a sessão em transação com a revisão atual da receita; a fase 06 possui listeners, feedback de conectividade, atualizações atômicas, toasts e cache offline, mas não os testes colaborativos previstos; e a fase 07 possui API e IAM configurados, aguardando validação autenticada pelo app e novo deploy.

## Marcos incrementais

- **Base navegável — fases 01–03:** pessoas autenticadas conseguem formar grupos privados.
- **Produto manual — fase 04:** grupos já conseguem manter seu acervo sem IA.
- **MVP colaborativo — fases 05–06:** implementação principal e histórico disponíveis, ainda sem início transacional e sem validação completa de latência e reconexão.
- **Beta com IA — fase 07:** implementação e testes locais disponíveis; API e IAM configurados, com geração real pelo app aguardando deploy.
- **Beta monetizado — fase 08:** Premium passa a financiar o uso ampliado da IA.
- **Pronto para lançamento — fases 09–10:** ciclo de conta, conteúdo legal e requisitos transversais são concluídos.

## Regras de execução

1. Antes de implementar uma fase, revisar seu arquivo com `plan-feature` e resolver qualquer dependência externa indicada.
2. Manter cada capacidade em `src/features/<feature>` e consumir somente seus `index.ts` públicos.
3. Serviços encapsulam Firebase, Gemini e Stripe; componentes não acessam SDKs diretamente.
4. Testar resultados observáveis e regras de segurança, usando adaptadores fake ou emuladores quando o provedor não fizer parte do teste.
5. Atualizar o estado desta tabela e os checkboxes do arquivo da fase apenas com evidência da conclusão.

## Não escopo do roadmap

Este roadmap não adiciona nada ao não escopo do PRD. Catálogo público, recursos sociais, planejamento de refeições, lista de compras entre receitas, nutrição, voz, notificações externas, apps nativos, outros idiomas, painel administrativo, múltiplos planos e reembolsos automáticos permanecem excluídos.
