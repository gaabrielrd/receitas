# Integrações e APIs

Como o Receitas acessa serviços externos sem levar segredos para o navegador.

## Consumo de APIs

Todo acesso a uma API passa por um **serviço** dentro da feature (`features/<nome>/services/`). Os componentes chamam o serviço; nunca fazem `fetch` diretamente. Isso concentra a lógica de rede e o tratamento de erros em um só lugar.

Prefira o `fetch` nativo. Só adote uma biblioteca de requisições se houver necessidade real (e registre a decisão em um ADR).

## Firebase no cliente

`AppProviders`, em `src/app/providers`, inicializa os clientes de Authentication, Firestore, Storage e callable Functions. As features recebem esses clientes por injeção e mantêm suas operações de domínio em `features/<nome>/services/`; componentes não importam o SDK para executar consultas diretamente.

Testes substituem toda a composição por `createFakeAppServices`, sem rede nem emuladores. Testes de regras e integração poderão usar `npm run emulators:test` quando uma feature realmente precisar da implementação Firebase.

## Variáveis públicas

- No Vite, apenas variáveis com prefixo `VITE_` são expostas ao código do cliente.
- Documente as variáveis necessárias em `.env.example`.
- Desenvolvimento e teste usam projetos fictícios `demo-*` e a Emulator Suite.
- Para um projeto gerenciado, crie `.env.local` a partir de `.env.example`.
- **Nunca** faça commit de `.env` ou `.env.local`.

A configuração do app web Firebase — inclusive `apiKey`, `projectId` e `appId` — identifica o projeto, mas não autoriza acesso. Ela é pública e protegida por Authentication, Security Rules e, em fase futura, App Check.

## Segredos: proibido no front-end

Tudo que vai para o navegador entra no bundle e é **público**. Qualquer pessoa consegue ler. Por isso:

- Não coloque chaves de API secretas, senhas ou tokens no código nem em variáveis `VITE_`.
- `GEMINI_API_KEY`, chaves secretas Stripe e segredos de webhook pertencem ao Secret Manager e ao runtime de Cloud Functions.
- O retorno do Checkout e qualquer valor enviado pelo cliente nunca são fonte de autorização ou concessão de plano.

## Emulator Suite

`npm run emulators` inicia Auth (9099), Functions (5001), Firestore (8080), Storage (9199) e a interface local (4000) com o projeto reservado `demo-receitas`. `.env.development` liga o SDK a esses endereços. O modo de produção rejeita explicitamente `VITE_USE_FIREBASE_EMULATORS=true`.

As regras iniciais negam toda leitura e escrita. Cada feature futura deve abrir somente os caminhos necessários, cobrir as regras com testes e preservar o isolamento por grupo.

## CORS

APIs externas precisam permitir a origem do seu app (cabeçalhos CORS). Se aparecer erro de CORS no navegador, o ajuste é do lado do servidor da API; não há como contornar apenas no front-end.

## Tratamento de erros

No serviço, verifique se a resposta foi bem-sucedida e traduza falhas em erros claros para a interface. Na tela, trate os estados explicitamente: **carregando**, **vazio**, **sucesso** e **erro**.

## Timeouts

Requisições podem travar. Use um timeout (por exemplo, com `AbortController`) para não deixar a interface esperando indefinidamente, e mostre uma mensagem de erro quando o tempo estourar.

## Dados fake em desenvolvimento e testes

Para desenvolver ou testar sem depender de uma API real, use um adaptador com dados fake que respeite a mesma interface do serviço. Assim a tela funciona igual, e os testes ficam rápidos e previsíveis.
