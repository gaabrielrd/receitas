# 0006 - Fundação gerenciada com Firebase

- **Status**: Aceito
- **Data**: 2026-07-27

## Contexto

O Receitas precisa sincronizar checklists entre pessoas, armazenar imagens, autenticar contas Google e executar IA e cobrança sem expor segredos. A decisão inicial do template não previa backend, mas o PRD aprovado exige uma fronteira remota confiável e atualizações em tempo real.

## Decisão

- Usar Firebase Authentication, Firestore, Storage, callable Cloud Functions e Hosting como infraestrutura gerenciada.
- Manter `app/providers` como ponto único de inicialização dos SDKs. Features recebem clientes injetados e encapsulam operações externas em seus próprios serviços.
- Manter Cloud Functions em um workspace separado. A fase 1 contém apenas um health check neutro necessário para provar a configuração do emulador.
- Usar projetos Firebase distintos por ambiente. Desenvolvimento e teste usam o identificador reservado `demo-receitas` e a Emulator Suite; produção rejeita a opção de emuladores.
- Tratar toda variável `VITE_` como pública. Gemini, Stripe e webhooks usam Secret Manager e nunca entram no bundle ou no repositório.
- Começar com Security Rules que negam todo acesso. Cada fase abre e testa somente as permissões que demonstrar necessidade.
- Gerar manifesto e service worker com `vite-plugin-pwa`, mantendo nesta fase apenas o cache do shell estático.

## Alternativas consideradas

- **Supabase**: oferece um conjunto gerenciado semelhante, mas Firestore atende diretamente o modelo de listeners e offline aprovado no PRD e reduz o número de provedores.
- **Backend próprio**: daria controle total, porém ampliaria operação, autenticação e observabilidade antes de existir regra de domínio que justificasse esse custo.
- **Firebase direto sem injeção**: seria menor no primeiro arquivo, mas acoplaria componentes ao SDK e tornaria testes unitários dependentes de rede ou emuladores.
- **Chamar Gemini no navegador**: descartado porque não protege a chave nem permite aplicar cotas mensais Free e Premium de forma confiável.

## Consequências

Positivas:

- Desenvolvimento local previsível sem tocar dados reais.
- Features e testes substituem os provedores sem importar detalhes de inicialização.
- Segredos e decisões financeiras permanecem em uma fronteira controlada pelo servidor.
- A PWA já possui shell instalável e caminho de publicação compatível com Hosting.

Limitações e riscos:

- Há dependência operacional e comercial do Firebase.
- Emuladores de Firestore e Storage exigem Java local.
- O cache offline de dados, App Check, regras por grupo e observabilidade ainda precisam ser implementados nas fases correspondentes.
- Advisories transitivos das ferramentas oficiais devem ser acompanhados; correções forçadas que façam downgrade dos runtimes não são aplicadas sem avaliação.
