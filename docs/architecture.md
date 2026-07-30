# Arquitetura

Este documento descreve como o código do `Receitas` é organizado e as regras que mantêm o projeto simples e sustentável.

## Princípios

- Organização por funcionalidades (features), não por camadas técnicas.
- Cada parte tem uma responsabilidade clara.
- Simplicidade primeiro: só adicione abstração quando houver necessidade real.
- Regra de negócio fica nas features; a base (`app` e `shared`) permanece neutra.

## Documentos de produto e arquitetura

Ao iniciar um aplicativo a partir do template, use a skill `plan-app` para conduzir a descoberta antes de implementar. Ela cria `docs/prd.md` com o problema, os usuários, o escopo, o não escopo, os requisitos e os critérios de aceite aprovados.

Este arquivo continua sendo a fonte das decisões técnicas. A `plan-app` deve preservar as regras do template e acrescentar uma seção `Decisões do produto` com o limite do sistema, o mapa de features, o fluxo de dados, a persistência, as integrações e os trade-offs definidos para o aplicativo. O PRD explica **o que e por que** construir; a arquitetura explica **como o sistema será organizado**.

## Árvore de pastas

```
src/
├── app/          # composição geral: providers, rotas, layout — sem regra de negócio
├── features/     # cada capacidade do produto em sua própria pasta
├── shared/       # reutilizável e neutro: components, hooks, lib, styles, types
├── test/         # setup.ts e render.tsx (utilidades de teste)
└── main.tsx      # ponto de entrada da aplicação
```

Uma feature típica:

```
features/minha-feature/
├── components/   # componentes de tela desta feature
├── model/        # tipos e lógica de negócio
├── services/     # acesso a APIs e persistência
├── tests/        # testes desta feature
└── index.ts      # interface pública da feature
```

## Responsabilidades

- **app/**: monta a aplicação. Providers, rotas e layout. Não contém regra de negócio.
- **features/**: cada capacidade do produto (ex.: "cadastro de clientes"). Reúne tudo que aquela funcionalidade precisa.
- **shared/**: peças reutilizáveis e neutras (botões, hooks genéricos, utilitários, estilos, tipos). Não conhece nenhuma feature específica.
- **test/**: configuração e utilitários compartilhados de teste.

## Regras de dependência

1. Cada funcionalidade tem sua própria pasta em `features/`.
2. Uma feature não importa arquivos internos de outra feature.
3. Uma feature expõe sua interface pública pelo `index.ts`.
4. Chamadas HTTP ficam em serviços/clientes, não nos componentes.
5. Acesso a `localStorage` fica em adaptadores/repositórios.
6. Componentes de apresentação não conhecem detalhes de persistência.
7. `shared` é neutro: não depende de nenhuma feature.
8. Não crie abstrações sem necessidade concreta.
9. Sem gerenciador global de estado por padrão.
10. Sem biblioteca de requisições se `fetch` já resolve.
11. Nenhuma credencial no código.
12. Estados de tela explícitos: carregando, vazio, sucesso e erro.
13. Toda mudança de comportamento considera os testes.
14. Toda decisão relevante atualiza a documentação ou gera um ADR.
15. Imports externos usam apenas o `index.ts` da feature; `npm run check:architecture` verifica essa fronteira.

## Acesso a APIs

Todo acesso a APIs passa por serviços dentro da feature (`services/`). Os componentes chamam o serviço; nunca fazem `fetch` diretamente. Isso concentra o tratamento de erros e facilita substituir a fonte por dados fake nos testes. Veja [integrations.md](integrations.md).

## Armazenamento

Persistência local, quando necessária, fica isolada em adaptadores/repositórios. Dados lidos na fronteira são validados antes de entrar no modelo. No Receitas, os dados compartilhados ficam no Firebase; armazenamento do navegador limita-se ao cache offline gerenciado e a preferências locais não sensíveis. Falhas de leitura, conflito e escrita têm códigos estáveis e são apresentadas pela interface; uma operação nunca confirma sucesso antes da persistência terminar.

Novas versões do formato persistido devem ter migração explícita e teste do formato anterior. Nunca apague silenciosamente dados que não puderem ser interpretados.

## Estado

O estado é local aos componentes ou às features. Não usamos gerenciador global de estado por padrão. Se, no futuro, a complexidade justificar, a decisão deve ser registrada em um ADR.

## Decisões do produto

### Estado incremental da implementação

Na auditoria de 30 de julho de 2026, as fases 01 a 04 estão concluídas. `preparations` possui fluxo principal, histórico navegável e atualizações atômicas; o início transacional e a validação colaborativa completa continuam pendentes. `ai-generation`, da fase 07, possui prévias, cotas idempotentes e imagens publicadas com API, IAM e endpoint global configurados; falta confirmar a geração completa pelo app. As seções seguintes descrevem a arquitetura aprovada, inclusive capacidades futuras, e não devem ser interpretadas isoladamente como comprovação de conclusão.

### Limite do sistema e interfaces

O Receitas é uma PWA em português do Brasil para grupos privados criarem receitas e acompanharem sessões de preparo colaborativas. A interface React roda no navegador; Firebase e Stripe fornecem os serviços gerenciados. A primeira versão atende celulares e computadores nas duas versões mais recentes de Chrome, Safari, Edge e Firefox e é distribuída como aplicação estática pelo Firebase Hosting.

O backend gerenciado é uma exceção aprovada ao limite original do template. Ele é necessário para colaboração remota, imagens, cotas individuais de IA, segredos e webhooks de assinatura. Não haverá servidor de aplicação geral nem painel administrativo próprio.

A composição inicial dessa fronteira está registrada em [ADR 0006](decisions/0006-firebase-managed-foundation.md). `app/providers` valida a configuração pública e injeta os quatro clientes Firebase; operações de negócio permanecem nos serviços de cada feature. O workspace `functions/` começa somente com um health check neutro para validar o emulador e recebe código de domínio apenas nas fases que precisarem de execução confiável no servidor.

### Mapa de features

| Feature         | Responsabilidade                                                        | Dependências externas                          |
| --------------- | ----------------------------------------------------------------------- | ---------------------------------------------- |
| `auth`          | Login Google, sessão autenticada e exclusão da conta                    | Firebase Authentication                        |
| `themes`        | Catálogo visual e preferência de tema vinculada ao perfil               | Firestore                                      |
| `groups`        | Grupos, propriedade, participantes e convites de sete dias              | Firestore                                      |
| `recipes`       | Receita reutilizável, ingredientes, etapas, revisões e imagem           | Firestore e Storage                            |
| `preparations`  | Sessões, checklists, cronômetros, histórico e colaboração em tempo real | Firestore                                      |
| `ai-generation` | Prévia de receita, geração de imagem e apresentação das cotas           | Cloud Functions, Gemini e Firestore            |
| `subscriptions` | Plano atual, Checkout, Portal do Cliente e estados de cobrança          | Extensão Firebase–Stripe e Firestore           |
| `legal`         | Privacidade, Termos e Assinatura/Cancelamento                           | Conteúdo estático revisado antes do lançamento |

Cada feature expõe somente seu `index.ts`. Dependências entre capacidades passam por tipos e funções públicas; nenhuma feature importa componentes, modelos ou serviços internos de outra.

### Responsabilidades internas e rotas

- `model/` contém tipos, validação e regras puras: receita válida, permissões, transições da sessão, revisão concorrente, cotas e estados de assinatura.
- `services/` contém adaptadores para Authentication, Firestore, Storage, callable Cloud Functions e extensão Stripe. Componentes nunca chamam SDKs ou `fetch` diretamente.
- `components/` contém telas e feedback observável, inclusive carregando, vazio, sucesso, erro, offline, conflito e sem permissão.
- `app/routes/` compõe as rotas de entrada, grupos, receitas, sessões, conta, assinatura e páginas legais. Rotas não contêm regra de negócio.
- Interfaces públicas das features fornecem componentes de rota, tipos compartilháveis e operações de alto nível necessárias à composição.

### Dados e persistência

O modelo persistido possui as entidades lógicas perfil, grupo, participação, convite, receita, sessão de preparo, consumo mensal de IA e assinatura. Documentos do Firestore devem ser versionados quando houver formato sujeito a migração e validados na fronteira antes de entrar nos modelos.

- Grupos referenciam proprietário e participantes; receitas e sessões pertencem a exatamente um grupo.
- Receitas guardam uma revisão monotônica. O salvamento compara a revisão lida com a atual e rejeita sobrescrita concorrente, preservando a entrada local para revisão.
- Uma sessão recebe uma cópia ordenada dos ingredientes e etapas da receita no momento em que começa. Alterar a receita depois não modifica sessões existentes.
- Atualizações de checklist registram estado, pessoa e horário. Para o mesmo item, a gravação mais recente prevalece.
- Imagens ficam no Firebase Storage; o Firestore mantém somente metadados e referência ao objeto.
- Contadores mensais de IA são gravados apenas pelo servidor e reiniciados à 0h do primeiro dia do mês no fuso `America/Sao_Paulo`. O cliente pode exibi-los, mas não conceder ou consumir cota por conta própria.
- Status de assinatura sincronizado por webhook é a fonte de verdade para o plano; o retorno do Checkout nunca concede Premium sozinho.

Dados compartilhados permanecem no grupo quando uma conta é excluída, com autoria anonimizada. A exclusão de grupo remove seus dados e imagens relacionados. Registros mantidos pelo Stripe ou por obrigação legal seguem a retenção do provedor e não são tratados como dados ativos do app.

### Fluxos externos

#### Autenticação e autorização

O Firebase Authentication identifica a pessoa com Google. Regras do Firestore e Storage autorizam acesso pela participação no grupo; apenas o proprietário gerencia participantes e apenas o autor exclui sua receita. App Check com reCAPTCHA Enterprise reduz chamadas originadas fora do app.

Na fase 2, `features/auth` expõe o contrato de sessão, o adaptador Firebase, um fake de testes e os componentes de entrada e proteção de rotas. `AuthProvider` observa a sessão antes de liberar qualquer rota privada, evitando a exibição transitória de conteúdo protegido. O perfil externo é validado na fronteira e persistido em `profiles/{uid}`; as regras permitem somente ao próprio UID ler ou gravar os campos previstos e negam todos os demais caminhos. A persistência da sessão e dos tokens permanece exclusivamente sob responsabilidade do Firebase Authentication.

`features/themes` mantém seis paletas fechadas, aplica tokens semânticos no elemento raiz e observa `themeId` no perfil autenticado. `ThemeProvider` fica dentro de `AuthProvider`, recebe o serviço Firestore pela composição de `app/` e retorna ao tema público padrão no logout. A seleção é pré-visualizada imediatamente, mas só vira estado confirmado após a escrita; falhas restauram a última escolha confirmada. As regras aceitam apenas os seis identificadores conhecidos.

Na fase 3, `features/groups` observa a lista pessoal em `profiles/{uid}/groups` e usa `groups/{groupId}/members/{uid}` como fonte de autorização. O grupo, participantes e convites são documentos versionados. O cliente possui somente leitura autorizada: criação, renomeação, convites, aceite, remoção, transferência e saída chamam Functions autenticadas com App Check, que validam o proprietário e atualizam grupo, participação e resumo pessoal em transação. Convites usam token opaco, expiram em sete dias e podem ser revogados; enquanto ativos, seus links podem ser copiados novamente. O aceite repetido por quem já participa é idempotente.

Na fase 4, `features/recipes` persiste documentos em `groups/{groupId}/recipes/{recipeId}`. Ingredientes e etapas são listas ordenadas com identificadores estáveis; cada edição compara a revisão lida em uma transação e incrementa o número exatamente uma vez. Em conflito, o serviço devolve a versão atual sem descartar o rascunho local. Participantes podem criar e editar, mas somente o autor exclui. Imagens opcionais ficam em `groups/{groupId}/recipes/{recipeId}/`, aceitam JPEG, PNG ou WebP de até 5 MiB e são substituídas depois que a nova gravação está pronta; falha de limpeza vira aviso separado do resultado principal.

#### Colaboração e offline

Listeners do Firestore atualizam receitas e sessões online. Eventos remotos de checklist produzem toast de cinco segundos com pessoa, ação e horário, sem mover o foco. A persistência offline permite consultar dados já carregados e enfileirar marcações; operações pendentes ficam visíveis até confirmação. Login, convites, edição estrutural, imagens, IA e pagamentos permanecem indisponíveis sem conexão.

#### Geração por IA

O navegador chama uma callable Cloud Function autenticada e protegida por App Check. A função usa transação no Firestore para verificar plano e consumo e reservar uma unidade da cota, rejeita limites esgotados, acessa o Gemini com credenciais do Secret Manager e confirma o consumo somente quando a geração termina. Uma falha libera a reserva sem consumir a cota; reservas possuem validade de dez minutos para recuperação automática após interrupções abruptas. Respostas de receita seguem um formato estruturado; imagens são geradas em resolução 1K pelo `gemini-3.1-flash-image` no endpoint global e armazenadas no Storage em São Paulo. Portanto, a persistência permanece regional, mas o processamento de IA não possui residência no Brasil. Toda resposta volta como prévia editável e nunca é salva automaticamente.

Essa fronteira substitui a chamada direta do navegador ao Firebase AI Logic porque a limitação nativa por usuário não distingue cotas mensais Free e Premium.

#### Assinaturas

A extensão gerenciada Run Payments with Stripe fornece Cloud Functions para Checkout, Portal do Cliente e webhooks. O Stripe recebe os dados de pagamento; o app persiste somente identificadores e estados necessários. Eventos válidos ativam, renovam, encerram ou rebaixam a assinatura. Segredos ficam no Secret Manager.

### Estado e consistência

Estado efêmero permanece nos componentes ou na feature. Firestore é a fonte do estado colaborativo; Stripe é a fonte do ciclo de cobrança. Não será adicionado gerenciador global por padrão. Providers em `app/` podem expor clientes configurados e a sessão autenticada, sem concentrar regra de negócio.

Operações otimistas só mostram confirmação definitiva depois da persistência. Conflitos estruturais, falhas de sincronização e estados pendentes têm códigos estáveis nos serviços e mensagens compreensíveis na interface.

### Distribuição, operação e qualidade

- O bundle da PWA é publicado no Firebase Hosting; Functions, Firestore, Storage, Authentication, App Check, Secret Manager e a extensão Stripe ficam no mesmo ecossistema gerenciado.
- Ambientes de desenvolvimento e produção usam projetos Firebase e credenciais Stripe separados. Nenhum segredo usa variável `VITE_` ou entra no repositório.
- Alertas de orçamento, cotas dos provedores e observabilidade de Functions, Gemini, Firestore e Stripe devem ser habilitados antes do lançamento.
- O app atende WCAG 2.2 AA, uso por teclado e leitor de tela, foco visível e movimento reduzido.
- Core Web Vitals devem permanecer na faixa “boa”; mudanças online devem aparecer em até dois segundos sob conexão estável.
- Privacidade, Termos e Assinatura/Cancelamento são páginas públicas em pt-BR e exigem revisão jurídica antes da publicação comercial.

### Restrições e trade-offs

- Imagens geradas usam uma capacidade do Gemini sujeita a cobrança e mudança do provedor; cotas mensais e alertas limitam a exposição financeira.
- O Premium de R$ 4,90 é individual. O resultado salvo pertence ao grupo, mas o consumo pertence a quem pediu a geração.
- A PWA reduz custo de distribuição, mas não promete comportamento idêntico a aplicativo nativo nem funcionamento integral offline.
- Stripe e Firebase reduzem código próprio, mas criam dependência operacional desses provedores.
- Catálogo público, recursos sociais, planejamento, notificações externas, painel administrativo e múltiplos planos ficam fora da primeira versão.

## Testes

Os testes ficam colocalizados dentro da feature, na pasta `tests/`. Testam o comportamento observável da funcionalidade. Os scripts de arquitetura usam a AST do TypeScript para cobrir imports estáticos, reexports e imports dinâmicos. Detalhes em [testing.md](testing.md).

## Evolução incremental

O template começa simples de propósito. Adicione estrutura, bibliotecas ou camadas apenas quando um problema real aparecer, e registre a mudança em um ADR (`docs/decisions/`).
