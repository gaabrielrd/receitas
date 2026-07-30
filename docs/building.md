# Build & Deploy

O processo de build do template web é projetado para garantir que a aplicação possa ser entregue com confiabilidade, empacotando os assets de forma otimizada para produção.

## Comandos Principais

- `npm run build`: Roda o ciclo de build completo, incluindo verificação de tipos, build com Vite e smoke test.
- `npm run build:bundle`: Gera o bundle final via Vite (`vite build`).
- `npm run smoke:build`: Inicia um servidor efêmero e valida se os artefatos em `dist/` renderizam adequadamente no navegador.

## Variáveis de Ambiente

O Vite utiliza variáveis de ambiente com o prefixo `VITE_`. O contrato completo está em `.env.example`.

- `npm run dev:emulator` usa `.env.emulator` e aponta somente para o projeto local `demo-receitas`, mesmo que exista um `.env.local` real.
- `.env.test` reserva a mesma fronteira para testes explícitos com emuladores; testes unitários usam fakes.
- Produção recebe a configuração pública do app web Firebase durante o build. `VITE_USE_FIREBASE_EMULATORS` precisa ser `false`.
- `VITE_FIREBASE_STORAGE_BUCKET` deve reproduzir exatamente o bucket provisionado no console. O projeto atual usa o bucket legado `fome-64e16.appspot.com`; trocar o sufixo por `.firebasestorage.app` aponta para outro bucket e causa `storage/object-not-found` mesmo quando a Function gravou o objeto corretamente.
- Chaves Gemini, Stripe e de webhook nunca entram no build. Elas pertencem ao Secret Manager e às Cloud Functions.

Configuração ausente ou incoerente não derruba a página: o shell mostra quais nomes de variável precisam de revisão, sem imprimir seus valores.

## PWA e Hosting

`vite-plugin-pwa` gera o manifesto e o service worker durante `npm run build:bundle`. O cache do service worker contém apenas o shell estático; dados compartilhados usam o cache persistente do próprio Firestore. A implementação sinaliza conexão perdida e gravações pendentes, mas os cenários com duas instâncias, concorrência e reconexão ainda aguardam a validação prevista na fase 06. `firebase.json` prepara o diretório `dist` e o fallback de rotas para o Firebase Hosting.

O projeto padrão de publicação é `fome-64e16`, registrado em `.firebaserc`. Depois de autenticar o Firebase CLI, rode `npm run validate` e então `firebase deploy` para publicar Hosting, Functions, regras e índices do Firestore e regras do Storage. Os scripts de emulador informam `--project demo-receitas` explicitamente e não usam o destino real por acidente.

O deploy do Firebase não aplica CORS ao bucket. Quando os domínios permitidos mudarem, revise `storage.cors.json` e execute `gcloud storage buckets update gs://fome-64e16.appspot.com --cors-file=storage.cors.json`. A lista é restrita ao domínio customizado, aos domínios do Firebase Hosting e às origens locais de desenvolvimento; não substitua por `*` em produção.

## Smoke Test

O script `scripts/smoke-build.mjs` serve como um sanity check após o build. Ele sobe o bundle resultante (`dist/`) localmente, faz uma requisição para a raiz e verifica se o conteúdo base (como as tags do React ou conteúdo estático esperado) estão presentes. Se o smoke test falhar, a pipeline quebra, impedindo o deploy de um pacote com erro fatal.
