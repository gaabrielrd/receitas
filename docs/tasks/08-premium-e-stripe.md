# Fase 08 — Premium e Stripe

## Contexto

A IA Free já possui controle de custo. O Premium amplia as cotas individuais e precisa confiar exclusivamente no ciclo de cobrança confirmado pelo Stripe.

## Objetivo

Entregar assinatura mensal de R$ 4,90 por Stripe Checkout, Portal do Cliente e sincronização confiável do plano Premium com cotas de 50 receitas e 15 imagens.

## Requisitos relacionados

- RF-11.
- RN-16 a RN-20.
- CA-13, CA-14 e CA-15.

## Dependências

- Fase 07 concluída.
- Conta Stripe, produto e preço de teste; extensão Run Payments with Stripe instalada no projeto de desenvolvimento.

## Suposições

- Premium é individual e mensal em BRL.
- Não há teste grátis, cupom, plano anual nem reembolso automático.
- Stripe é a fonte de verdade; a URL de sucesso não concede acesso.

## Solução proposta

Criar a feature `subscriptions` sobre os documentos sincronizados pela extensão. Checkout e Portal são hospedados pelo Stripe. Webhooks/entitlements atualizam o plano lido pela Function de IA. Estados incompleto, ativo, cancelamento ao fim do período, `unpaid` e `canceled` ficam explícitos.

## Escopo

- Catálogo com Free e Premium.
- Checkout mensal de R$ 4,90 em modo assinatura.
- Retorno de sucesso/cancelamento sem concessão pelo cliente.
- Portal para cartão e cancelamento.
- Sincronização de status e período.
- Aplicação das cotas Premium na geração.
- Estados pendente, ativo, cancelamento agendado e inadimplente.

## Não escopo

- Cupom, trial, plano anual, múltiplos níveis, Pix recorrente, painel próprio ou reembolso automático.

## Critérios de aceite

- [ ] Checkout é criado no servidor e nenhum segredo Stripe chega ao navegador.
- [ ] Retorno sem webhook válido não ativa Premium.
- [ ] Assinatura ativa aplica 50 receitas e 15 imagens por mês ao titular.
- [ ] Resultado gerado pelo Premium continua visível ao grupo.
- [ ] Cancelamento mantém Premium até o fim do período pago.
- [ ] Estado `unpaid` ou `canceled` rebaixa para Free sem apagar dados.
- [ ] Portal permite atualizar cartão e cancelar.
- [ ] Webhooks duplicados são idempotentes e verificam assinatura.
- [ ] `npm run validate` passa.

## Tarefas

- [ ] Criar produto/preço de teste e registrar IDs públicos por ambiente.
- [ ] Instalar e configurar a extensão com chave restrita e Secret Manager.
- [ ] Configurar endpoint e assinatura de webhooks no modo de teste.
- [ ] Gerar `subscriptions` e modelar plano, status e período.
- [ ] Implementar leitura dos documentos sincronizados e interface pública de entitlement.
- [ ] Criar tela de planos, uso atual, Checkout e retornos.
- [ ] Integrar Portal do Cliente e estados de cancelamento/inadimplência.
- [ ] Fazer a Function de IA consultar entitlement confirmado no servidor.
- [ ] Testar webhooks duplicados, falha, cancelamento e rebaixamento.
- [ ] Documentar configuração e validar apenas em modo de teste.

## Riscos

- Webhook fora de ordem pode regredir status; comparar versão/período do evento.
- Preço baixo exige monitoramento contínuo de custos de IA, Stripe e Firebase.
- Configuração de extensão e chaves deve ser repetível entre ambientes sem copiar segredos.
