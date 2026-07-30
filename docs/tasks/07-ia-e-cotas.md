# Fase 07 — IA e cotas

**Estado auditado em 2026-07-30:** implementação e deploy da Function de imagem disponíveis; falta confirmar a geração completa pelo app.

## Contexto

O MVP colaborativo já funciona manualmente. A IA pode acelerar a criação sem se tornar requisito para o uso do produto, mas precisa de proteção de custo, cotas mensais e revisão humana.

## Objetivo

Gerar prévias estruturadas de receita e imagens 1K pelo Gemini, com App Check, segredo no servidor e cotas Free atômicas de 10 receitas e 5 imagens por mês.

## Requisitos relacionados

- RF-05 e parte de RF-06.
- RN-15 a RN-17.
- CA-04, CA-05, CA-12 e CA-15.

## Dependências

- Mecanismos da fase 06 disponíveis, com validação colaborativa ainda pendente. A fase 07 foi iniciada antes do fechamento formal dessa dependência.
- Projeto Firebase no plano Blaze, Gemini habilitado e App Check configurável.

## Suposições

- O cliente nunca chama Gemini com uma chave própria.
- Cotas reiniciam à 0h do primeiro dia do mês em `America/Sao_Paulo`.
- Plano Premium ainda pode ser simulado por fixture administrativa de teste; Stripe entra na fase 08.

## Solução proposta

Criar a feature `ai-generation` e uma callable Function. Em transação, a função identifica a conta, verifica plano e período, reserva uma unidade, chama Gemini pelo segredo e confirma ou libera a reserva. A receita usa schema estruturado; imagem 1K vai ao Storage. O cliente recebe prévia editável.

## Escopo

- App Check e autenticação obrigatórios nas Functions de geração.
- Contadores separados para receita e imagem.
- Reserva atômica, idempotência e liberação em falha.
- Geração estruturada de nome, porções, ingredientes e etapas.
- Geração e armazenamento de imagem 1K.
- Revisão, edição e confirmação antes de salvar.
- Exibição de cota, renovação e convite para Premium.

## Não escopo

- Chat, geração automática sem revisão, edição de imagem, grounding web ou cobrança Premium real.

## Critérios de aceite

- [ ] Nenhum segredo Gemini aparece no cliente, logs ou repositório.
- [ ] Usuário não autenticado ou sem App Check válido é rejeitado.
- [ ] Receita gerada segue o schema e permanece uma prévia não salva.
- [ ] Imagem gerada é 1K, revisável e só é associada após confirmação.
- [ ] Conta Free é bloqueada após 10 receitas ou 5 imagens no mês.
- [ ] Chamadas simultâneas não ultrapassam a cota.
- [ ] Falha libera a reserva e preserva o pedido no cliente.
- [ ] Virada do mês usa o fuso aprovado.
- [ ] `npm run validate` passa.

## Tarefas

- [x] Criar workspace/estrutura de Functions e contratos de entrada/saída.
- [x] Configurar Secret Manager e App Check sem expor segredo no cliente.
- [x] Modelar período, contadores, reservas e idempotência.
- [x] Implementar transação de autorização, reserva, confirmação e liberação.
- [x] Implementar geração estruturada de receita e validação defensiva da resposta.
- [x] Implementar geração 1K, upload ao Storage e limpeza em falha.
- [x] Gerar `ai-generation` no cliente e criar fluxo de pedido, progresso, revisão e erro.
- [x] Integrar prévia ao formulário público de `recipes` sem importar seus internos.
- [x] Testar cota, concorrência, falha, virada do mês e autorização.
- [ ] Configurar alertas de orçamento e documentar operação antes de validar.

## Evidências e pendências da auditoria

- As callables exigem autenticação e App Check; `GEMINI_API_KEY` é declarado como segredo do runtime e não entra no bundle.
- A geração estruturada de receita, a prévia editável e os contadores mensais Free já possuem implementação.
- Requisições carregam um identificador idempotente. Reservas simultâneas com o mesmo identificador não geram duas vezes; resultados confirmados são reutilizados, falhas removem a reserva e leases de dez minutos recuperam interrupções abruptas.
- A resposta estruturada é validada quanto a nome, porções, ingredientes e etapas antes de chegar ao cliente.
- A imagem usa Vertex AI com API `v1`, `gemini-3.1-flash-image`, `generateContent`, proporção 16:9 e tamanho 1K. O endpoint é `global`, única localização suportada pelo modelo; Firestore e Storage continuam em São Paulo.
- Todo acesso do cliente ao Storage passa por `AIGenerationService` e pelo cliente Firebase injetado. Imagens em `generated/{userId}` são legíveis somente pela própria conta, com contrato no Storage Emulator.
- O service agent do Firebase Storage foi provisionado com os papéis padrão e acesso cross-service ao Firestore; `storage.rules` compilou e foi publicado com sucesso.
- `functions/ai-generation.js` participa da verificação sintática e possui testes de formato, período, limite mensal, idempotência, concorrência, falha, expiração de reserva, nova tentativa e autenticação.
- A Vertex AI API foi habilitada e `roles/aiplatform.user` foi concedido tanto à conta de diagnóstico quanto ao service account confirmado da Function. Em 30 de julho de 2026, os logs confirmaram autenticação e App Check válidos, mas o endpoint Imagen anterior não estava acessível; a implementação foi migrada e publicada na revisão `aigeneraterecipeimage-00010-wof` com o modelo Gemini de imagem recomendado. Falta repetir a geração autenticada pelo app.

## Riscos

- Modelos e preços mudam; nome do modelo e limites operacionais não devem ficar espalhados no código.
- Retentativa sem idempotência pode consumir duas unidades.
- Conteúdo inesperado precisa de validação e mensagens seguras antes de entrar no modelo.
