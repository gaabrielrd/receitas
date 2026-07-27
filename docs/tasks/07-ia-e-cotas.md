# Fase 07 — IA e cotas

## Contexto

O MVP colaborativo já funciona manualmente. A IA pode acelerar a criação sem se tornar requisito para o uso do produto, mas precisa de proteção de custo, cotas mensais e revisão humana.

## Objetivo

Gerar prévias estruturadas de receita e imagens 1K pelo Gemini, com App Check, segredo no servidor e cotas Free atômicas de 10 receitas e 5 imagens por mês.

## Requisitos relacionados

- RF-05 e parte de RF-06.
- RN-15 a RN-17.
- CA-04, CA-05, CA-12 e CA-15.

## Dependências

- Fase 06 concluída.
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

- [ ] Criar workspace/estrutura de Functions e contratos versionados de entrada/saída.
- [ ] Configurar Secret Manager, App Check e emuladores sem segredo real em testes.
- [ ] Modelar período, contadores, reservas e idempotência.
- [ ] Implementar transação de autorização, reserva, confirmação e liberação.
- [ ] Implementar geração estruturada de receita e validação defensiva da resposta.
- [ ] Implementar geração 1K, upload ao Storage e limpeza em falha.
- [ ] Gerar `ai-generation` no cliente e criar fluxo de pedido, progresso, revisão e erro.
- [ ] Integrar prévia ao formulário público de `recipes` sem importar seus internos.
- [ ] Testar cota, concorrência, falha, virada do mês e autorização.
- [ ] Configurar alertas de orçamento e documentar operação antes de validar.

## Riscos

- Modelos e preços mudam; nome do modelo e limites operacionais não devem ficar espalhados no código.
- Retentativa sem idempotência pode consumir duas unidades.
- Conteúdo inesperado precisa de validação e mensagens seguras antes de entrar no modelo.
