# Integrações e APIs

Como o Receitas acessa serviços externos sem levar segredos para o navegador.

## Consumo de APIs

Todo acesso a uma API passa por um **serviço** dentro da feature (`features/<nome>/services/`). Os componentes chamam o serviço; nunca fazem `fetch` diretamente. Isso concentra a lógica de rede e o tratamento de erros em um só lugar.

Prefira o `fetch` nativo. Só adote uma biblioteca de requisições se houver necessidade real (e registre a decisão em um ADR).

## Firebase no cliente

`AppProviders`, em `src/app/providers`, inicializa App Check e os clientes de Authentication, Firestore, Storage e callable Functions. As features recebem esses clientes por injeção e mantêm suas operações de domínio em `features/<nome>/services/`; componentes não importam o SDK para executar consultas diretamente.

O bucket de produção é `fome-64e16.appspot.com`. Tanto o SDK do navegador quanto o Admin SDK das Functions precisam apontar para esse mesmo bucket; o sufixo `.firebasestorage.app`, usado por projetos novos, não é intercambiável com o bucket legado.

Downloads e uploads no navegador dependem também da política CORS versionada em `storage.cors.json`. Ela autoriza `https://receitas.roda.dev`, os domínios do Firebase Hosting e as origens locais conhecidas, preservando as Security Rules como a fronteira de autorização por usuário e grupo.

Testes de interface substituem toda a composição por `createFakeAppServices` e `FakeAuthService`, sem rede nem emuladores. Contratos das Security Rules usam `npm run emulators:test` contra o projeto reservado `demo-receitas`.

## Autenticação Google e perfil

A feature `auth` encapsula o Firebase Authentication. O serviço usa popup do Google, persistência local administrada pelo próprio SDK e o listener oficial de sessão; o app nunca persiste tokens manualmente. Depois de uma entrada válida, o serviço cria ou atualiza `profiles/{uid}` com apenas UID, nome, e-mail, foto opcional e horário do servidor.

## Preferência de tema

A feature `themes` observa e grava `themeId` no mesmo perfil, sempre por meio de `ThemePreferencesService`. O Firestore é a fonte de verdade entre dispositivos; não há persistência manual em `localStorage`. Valores ausentes ou desconhecidos usam **Caderno de Receitas**, e o logout restaura o tema público padrão.

O seletor aplica uma prévia local enquanto a escrita está pendente. A implementação Firebase ignora snapshots com gravações locais ainda não confirmadas; depois da confirmação do servidor, listeners propagam a escolha para outras abas ou dispositivos. Uma falha restaura o último tema confirmado e mostra uma mensagem na interface.

## Grupos e convites

`GroupsService` mantém Firestore e callable Functions fora dos componentes. Listeners leem os resumos pessoais em `profiles/{uid}/groups`, participantes em `groups/{groupId}/members` e, somente para o proprietário, convites em `groups/{groupId}/invitations`. A participação do grupo é a fonte de autorização; o resumo pessoal existe apenas para listar grupos sem consultar dados de terceiros.

As Functions `groupCreate`, `groupRename`, `groupInvitationCreate`, `groupInvitationRevoke`, `groupInvitationAccept`, `groupMemberRemove`, `groupOwnershipTransfer` e `groupLeave` exigem Authentication e App Check. Elas validam o proprietário no servidor e usam transações para manter grupo, participantes e resumos pessoais coerentes. O código compartilhável combina o identificador do grupo com um token aleatório de 144 bits, não previsível e válido por sete dias.

## Receitas e imagens

`RecipesService` observa `groups/{groupId}/recipes` e encapsula transações do Firestore e objetos do Storage. Uma receita versão 1 guarda nome, porções opcionais, ingredientes e etapas ordenados, autoria, imagem opcional, revisão e horários. Na edição, o serviço compara `expectedRevision` com a revisão atual; qualquer diferença gera `recipes/conflict` com a versão remota e preserva o formulário local para decisão da pessoa.

Uploads manuais aceitam somente `image/jpeg`, `image/png` ou `image/webp` de até 5 MiB, limite conferido no formulário, no serviço e nas Storage Rules. Uma imagem nova é enviada antes da transação e removida se a gravação falhar. Depois de substituir, remover ou excluir a receita, a referência antiga é apagada; se essa limpeza secundária falhar, o resultado principal continua confirmado e a interface mostra um aviso operacional.

## Sessões, colaboração e cache offline

`PreparationsService` observa `groups/{groupId}/preparations` e inclui os metadados `hasPendingWrites` e `fromCache` do Firestore. A feature guarda um snapshot da receita, autoria e horários, mostra gravações pendentes e produz toasts apenas para ações atribuídas a outra pessoa. O cliente inicializa o Firestore com cache local persistente e volta ao modo padrão se o navegador não aceitar essa configuração.

O service worker armazena somente arquivos estáticos do shell; dados privados permanecem sob responsabilidade do Firestore. Login, convites, edição estrutural, imagens, IA e pagamentos continuam dependentes de conexão. A sincronização com duas instâncias, a concorrência entre itens diferentes, a reconexão e a meta de dois segundos ainda precisam dos testes previstos na fase 06.

## Gemini, geração e cotas

As callables `aiGenerateRecipePreview` e `aiGenerateRecipeImage` exigem Authentication e App Check. O servidor mantém contadores em `profiles/{uid}/quotas/{AAAA-MM}`, reserva capacidade em transação e confirma ou libera a reserva conforme o resultado. O período usa `America/Sao_Paulo`; o cliente possui apenas leitura dos contadores.

`GEMINI_API_KEY` é um segredo do runtime de Functions e não deve existir em variáveis `VITE_`. A prévia estruturada de receita é validada e integrada ao formulário sem salvamento automático. Cada geração recebe um `requestId`; repetições concluídas reutilizam o resultado, concorrentes não duplicam a chamada, falhas liberam a reserva e reservas interrompidas expiram em dez minutos.

Imagens usam Vertex AI com API `v1`, modelo `gemini-3.1-flash-image`, `generateContent` e saída 16:9 em 1K. O modelo está disponível somente no endpoint `global`; Firestore e Storage permanecem em São Paulo, mas o processamento do prompt de imagem não possui residência regional garantida. O cliente acessa arquivos somente por `AIGenerationService`, usando o Storage injetado, e as regras isolam `generated/{userId}` pela própria conta. A API `aiplatform.googleapis.com` está habilitada e `roles/aiplatform.user` foi concedido à conta de diagnóstico e ao service account da Function. Para diagnóstico local, execute `gcloud auth application-default login` e depois `node functions/vertex_test.js <project-id>`.

As regras de Storage consultam o Firestore para validar participação nos grupos. O service agent gerenciado `gcp-sa-firebasestorage` possui os papéis padrão do Firebase Storage e `roles/firebaserules.firestoreServiceAgent`; o deploy isolado de `storage.rules` foi validado em produção em 29 de julho de 2026.

Antes de usar um projeto gerenciado:

1. habilite Google em **Authentication > Sign-in method**;
2. inclua `localhost` e os domínios publicados em **Authorized domains**;
3. cadastre o app web e o App Check com reCAPTCHA Enterprise;
4. configure os valores públicos em `.env.local`;
5. publique `firestore.rules`, já coberto pelos testes de emulador.

Se a fiscalização do App Check estiver ativa, cadastre o token de depuração exibido pelo SDK para desenvolvimento local ou use `npm run dev:emulator`. A site key do reCAPTCHA é pública; a chave secreta correspondente nunca pertence ao front-end.

## Variáveis públicas

- No Vite, apenas variáveis com prefixo `VITE_` são expostas ao código do cliente.
- Documente as variáveis necessárias em `.env.example`.
- `npm run dev:emulator` e os testes usam projetos fictícios `demo-*` e a Emulator Suite.
- Para um projeto gerenciado, crie `.env.local` a partir de `.env.example`.
- **Nunca** faça commit de `.env` ou `.env.local`.

A configuração do app web Firebase — inclusive `apiKey`, `projectId`, `appId` e a site key do reCAPTCHA Enterprise — identifica o projeto, mas não autoriza acesso. Ela é pública e protegida por Authentication, Security Rules e App Check.

## Segredos: proibido no front-end

Tudo que vai para o navegador entra no bundle e é **público**. Qualquer pessoa consegue ler. Por isso:

- Não coloque chaves de API secretas, senhas ou tokens no código nem em variáveis `VITE_`.
- `GEMINI_API_KEY`, chaves secretas Stripe e segredos de webhook pertencem ao Secret Manager e ao runtime de Cloud Functions.
- O retorno do Checkout e qualquer valor enviado pelo cliente nunca são fonte de autorização ou concessão de plano.

## Emulator Suite

`npm run emulators` inicia Auth (9099), Functions (5001), Firestore (8080), Storage (9199) e a interface local (4000) com o projeto reservado `demo-receitas`. `.env.emulator` liga o SDK a esses endereços quando o app roda com `npm run dev:emulator`. O modo de produção rejeita explicitamente `VITE_USE_FIREBASE_EMULATORS=true`.

As regras permitem que uma pessoa autenticada mantenha seu perfil mínimo, leia sua lista pessoal e leia grupos dos quais participa. `themeId` aceita apenas um dos seis temas publicados. Convites são visíveis somente ao proprietário e todas as mutações de grupo são negadas ao cliente, pois passam pelas Functions. Receitas e sessões podem ser lidas por participantes; receitas exigem revisão crescente e só podem ser excluídas pelo autor. Cotas são legíveis apenas pela própria pessoa e gravadas somente pelo servidor. O Storage usa a participação para imagens de receitas e permite leitura autenticada das imagens geradas. Os demais caminhos continuam negados.

## CORS

APIs externas precisam permitir a origem do seu app (cabeçalhos CORS). Se aparecer erro de CORS no navegador, o ajuste é do lado do servidor da API; não há como contornar apenas no front-end.

## Tratamento de erros

No serviço, verifique se a resposta foi bem-sucedida e traduza falhas em erros claros para a interface. Na tela, trate os estados explicitamente: **carregando**, **vazio**, **sucesso** e **erro**.

## Timeouts

Requisições podem travar. Use um timeout (por exemplo, com `AbortController`) para não deixar a interface esperando indefinidamente, e mostre uma mensagem de erro quando o tempo estourar.

## Dados fake em desenvolvimento e testes

Para desenvolver ou testar sem depender de uma API real, use um adaptador com dados fake que respeite a mesma interface do serviço. Assim a tela funciona igual, e os testes ficam rápidos e previsíveis.
