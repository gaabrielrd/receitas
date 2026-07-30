# Receitas

PWA colaborativa para grupos criarem receitas, reunirem ingredientes e acompanharem o preparo em tempo real. O projeto usa React, TypeScript, Vite e Firebase.

## Objetivo

Permitir que um grupo acompanhe, em um único lugar, o que precisa comprar, o que já foi preparado e quando a receita está pronta para comer.

O escopo completo e as decisões aprovadas estão no [PRD](docs/prd.md); a execução incremental está no [roadmap](docs/tasks/README.md).

## Pré-requisitos

- Node.js 22 (o arquivo `.nvmrc` já indica a versão; com `nvm`, rode `nvm use`)
- npm (vem junto com o Node)
- git
- Java 21 ou mais recente para os emuladores de Firestore e Storage

## Criar um novo projeto a partir do template

1. Crie o repositório a partir deste template (botão "Use this template" no GitHub) ou copie a pasta.
2. Entre na pasta do projeto.
3. Rode a instalação e o setup:

```bash
npm install
npm run setup
```

O `npm run setup` separa o identificador técnico do nome exibido, personaliza descrição, organização, licença e repositório, pode remover a demonstração de notas sem quebrar a composição e sincroniza as skills dos agentes. Antes de aplicar, use `npm run setup -- --name="meu-app" --dry-run`; execuções repetidas com os mesmos valores são idempotentes e uma falha restaura o estado anterior.

## Prompts Iniciais (Copie, Preencha e Cole no Agente)

Escolha o cenário que se encaixa no seu momento e cole no seu agente de IA.

**Cenário A — "Tenho uma ideia mas não sei o escopo"** _(fluxo completo)_

```text
Estou começando um projeto novo. Faça o seguinte:
1. Rode `npm install` e depois `npm run setup -- --name="[meu-app]" --display-name="[Meu App]" --description="[descreva aqui]" --remove-example --reset-tasks`.
2. Depois, use a skill plan-app para conduzir uma entrevista curta comigo e definirmos juntos o escopo do produto.
```

**Cenário B — "Já sei o que quero, planeje a feature"**

```text
O produto já está definido em docs/prd.md. Use a skill plan-feature para planejar a funcionalidade: [descreva a funcionalidade aqui]. Quero revisar o plano antes da implementação.
```

**Cenário C — "O plano foi aprovado, implemente"**

```text
O plano foi aprovado. Use a skill implement-feature para executar. Garanta que `npm run validate` passe limpo ao concluir.
```

## Instalação

```bash
npm install
```

## Execução

```bash
npm run dev
```

Quando `.env.local` está configurado, esse comando usa o projeto Firebase real. Para desenvolver sem tocar dados gerenciados, inicie Auth, Firestore, Storage, Functions e a interface da Emulator Suite em um terminal:

```bash
npm run emulators
```

Em outro terminal, suba o app no modo seguro `demo-receitas`:

```bash
npm run dev:emulator
```

O app fica normalmente em `http://localhost:5173` e a interface dos emuladores em `http://localhost:4000`. Nenhuma conta Firebase real é necessária para o desenvolvimento local nesse modo.

Para conectar um projeto Firebase real, copie `.env.example` para `.env.local` e use a configuração pública do app web e a site key pública do reCAPTCHA Enterprise. Habilite o provedor Google no Firebase Authentication, autorize os domínios usados pelo app e publique as regras testadas em `firestore.rules`. O App Check é inicializado pelo SDK; não adicione manualmente o script do `grecaptcha`. Não coloque chaves Gemini, Stripe ou outros segredos em variáveis `VITE_`; veja [Integrações e APIs](docs/integrations.md).

## Dependências da fundação

| Dependência                 | Uso                                                          |
| --------------------------- | ------------------------------------------------------------ |
| `firebase`                  | SDK modular de Auth, Firestore, Storage e callable Functions |
| `firebase-tools`            | Emulator Suite e futura publicação no Firebase               |
| `vite-plugin-pwa`           | Manifesto, service worker e shell instalável                 |
| `@material-symbols/svg-400` | Ícones Material importados individualmente                   |

## Validação

Antes de considerar qualquer alteração pronta, rode:

```bash
npm run validate
```

Esse comando executa, em sequência: verificação das skills, arquitetura e documentação, formatação, lint, checagem de tipos, testes, bundle de produção e um smoke test HTTP do artefato. Se todos passarem, a alteração está saudável.

## Comandos

| Comando                                         | O que faz                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------- |
| `npm run dev`                                   | Sobe o app usando a configuração local do projeto Firebase          |
| `npm run dev:emulator`                          | Sobe o app ligado ao projeto fictício e aos emuladores locais       |
| `npm run emulators`                             | Sobe a suíte Firebase local no projeto seguro `demo-receitas`       |
| `npm run emulators:test`                        | Executa os testes com a suíte Firebase local ativa                  |
| `npm run test:emulator`                         | Executa contratos que esperam os emuladores já ativos               |
| `npm run build`                                 | Gera a versão de produção                                           |
| `npm run lint`                                  | Verifica problemas de código com ESLint                             |
| `npm run check:architecture`                    | Impede imports que atravessam as fronteiras das features            |
| `npm run check:docs`                            | Valida links, comandos e referências da documentação                |
| `npm run format`                                | Formata os arquivos com Prettier                                    |
| `npm run format:check`                          | Confere se os arquivos estão formatados                             |
| `npm run typecheck`                             | Verifica os tipos do TypeScript                                     |
| `npm run test`                                  | Roda testes de unidade, componente, arquitetura e setup             |
| `npm run test:unit`                             | Roda apenas os testes Vitest                                        |
| `npm run test:setup`                            | Roda os testes black-box do setup e da arquitetura                  |
| `npm run test:watch`                            | Roda os testes em modo contínuo                                     |
| `npm run setup`                                 | Personaliza identificadores, apresentação e demonstração do projeto |
| `npm run generate:feature -- --name="clientes"` | Gera a estrutura inicial de uma feature                             |
| `npm run smoke:build`                           | Serve e verifica o conteúdo gerado em `dist/`                       |
| `npm run sync:skills`                           | Gera as cópias das skills em `.claude/skills` e `.agents/skills`    |
| `npm run check:skills`                          | Verifica se as cópias das skills estão sincronizadas                |
| `npm run validate`                              | Roda skills, arquitetura, formato, lint, tipos, testes e bundle     |

## Estrutura resumida

```
src/
├── app/          # composição geral (providers, rotas, layout) — sem regra de negócio
├── features/     # cada capacidade do produto em sua pasta
│   └── ...       # capacidades do produto, adicionadas por fase
├── shared/       # reutilizável e neutro (components, hooks, lib, styles, types)
├── test/         # setup.ts e render.tsx
└── main.tsx
docs/             # esta documentação
```

Detalhes em [docs/architecture.md](docs/architecture.md).

## Como usar agentes

As regras que os agentes devem seguir ficam em dois arquivos na raiz:

- `AGENTS.md` — regras gerais válidas para qualquer agente
- `CLAUDE.md` — instruções específicas para o Claude Code

Além disso, há skills que guiam tarefas comuns. Veja [docs/agents.md](docs/agents.md) para a lista e para exemplos de como acioná-las.

## Como criar uma feature

Se a ideia do aplicativo ainda não tem escopo fechado, comece com: "Use a skill plan-app para me ajudar a definir este produto". A skill conduz a conversa em linguagem simples, cria `docs/prd.md` após sua aprovação e registra as decisões em `docs/architecture.md`.

Depois que o produto estiver definido:

1. Peça ao agente um plano: "Use a skill plan-feature para planejar..."
2. Revise o plano.
3. Peça a implementação: "Use a skill implement-feature...".
4. Gere a base com `npm run generate:feature -- --name="minha-feature"`; use `--dry-run` para apenas listar os arquivos. O gerador cria `components`, `model`, `services`, `tests` e o `index.ts` público, mas não registra a feature na composição da aplicação.
5. Rode `npm run validate`.

Regras de arquitetura em [docs/architecture.md](docs/architecture.md).

## Como registrar uma decisão

Decisões relevantes de arquitetura ou tecnologia viram um ADR (Architecture Decision Record) em `docs/decisions/`. Use o formato do primeiro registro, [0001-initial-architecture.md](docs/decisions/0001-initial-architecture.md), como modelo.

## Limitações atuais

- As fases 1 a 4 estão concluídas. A fase 5 possui o fluxo principal e histórico de sessões, mas ainda não inicia o preparo em transação com a revisão atual da receita; a fase 6 possui colaboração, atualizações atômicas e cache offline, mas ainda não tem os testes de duas instâncias, reconexão e latência previstos no roadmap.
- A fase 7 está em andamento: geração estruturada, cotas Free, idempotência e fluxo de imagens estão implementados e testados localmente. A Vertex AI API está habilitada e `roles/aiplatform.user` foi concedido à conta de diagnóstico e ao service account da Function; a geração real pelo app aguarda novo deploy.
- Pessoas autenticadas podem criar vários grupos, aceitar convites de sete dias e, quando proprietárias, administrar participantes e propriedade.
- Participantes podem criar, ordenar, consultar e editar receitas, enviar imagens de até 5 MiB e excluir somente as próprias receitas.
- Participantes podem iniciar preparos, marcar itens, usar cronômetros, concluir, consultar o histórico e reabrir sessões; listeners exibem ações remotas e gravações pendentes.
- Pessoas autenticadas podem escolher entre seis temas, sincronizados pelo perfil no Firestore.
- Firestore e Storage autorizam dados por participação no grupo; mutações administrativas passam por callable Functions e receitas usam revisão monotônica contra sobrescrita concorrente.
- Segredos existem apenas no ambiente das Cloud Functions/Secret Manager; tudo no front-end é público.
- Não há gerenciador global de estado por padrão.
