# Fase 10 — Qualidade e lançamento

## Contexto

Todas as capacidades do PRD estão implementadas, mas produção exige evidência integrada de segurança, acessibilidade, desempenho, custo e recuperação.

## Objetivo

Validar a jornada completa, endurecer regras e operação e publicar uma versão que possa medir os critérios de sucesso dos primeiros 30 dias.

## Requisitos relacionados

- RF-13 e todos os critérios CA-01 a CA-17.
- WCAG 2.2 AA, Core Web Vitals na faixa “boa” e latência colaborativa de até dois segundos.
- Critérios de sucesso do PRD.

## Dependências

- Fases 01 a 09 concluídas.
- Conteúdo jurídico revisado e ambientes de produção disponíveis.

## Suposições

- Testes de pagamento real usam cobrança controlada e são executados apenas quando a conta estiver pronta.
- Métricas de sucesso podem ser obtidas de dados operacionais agregados sem painel administrativo.

## Solução proposta

Executar uma matriz de testes ponta a ponta com múltiplos dispositivos, auditorias de regras e acessibilidade, orçamento de desempenho e checklist operacional. Publicar primeiro em ambiente de homologação, realizar ensaio de rollback e só então promover a mesma configuração para produção.

## Escopo

- Testes integrados da jornada manual, colaborativa, IA, assinatura e exclusão.
- Auditoria de Firestore, Storage, Functions, App Check e segredos.
- Testes de teclado, leitor de tela, contraste e movimento reduzido.
- Medição de Core Web Vitals e latência em navegadores suportados.
- Observabilidade, alertas de orçamento, quotas e runbooks.
- Homologação, smoke test, rollback e publicação de produção.
- Forma de medir três grupos ativos e uma assinatura em 30 dias.

## Não escopo

- Novas funcionalidades, redesenho amplo ou expansão do roadmap.

## Critérios de aceite

- [ ] Jornada completa passa nos navegadores e tamanhos de tela suportados.
- [ ] Regras negam leituras e escritas fora do grupo e mutações privilegiadas forjadas.
- [ ] Nenhum segredo ou dado de cartão aparece no bundle, logs do cliente ou repositório.
- [ ] Interface atende WCAG 2.2 AA nos fluxos críticos.
- [ ] Core Web Vitals ficam na faixa “boa” no cenário definido.
- [ ] Atualização colaborativa atende dois segundos sob conexão estável.
- [ ] Teste offline não perde marcação confirmada.
- [ ] Alertas de custo e falha chegam ao responsável definido.
- [ ] Rollback e recuperação de provedor possuem instruções testadas.
- [ ] `npm run validate` e smoke tests de homologação/produção passam.

## Tarefas

- [ ] Criar matriz rastreando RF, RN e CA a testes automatizados ou ensaios documentados.
- [ ] Executar testes E2E com duas contas, dois dispositivos e emuladores/provedores de teste.
- [ ] Auditar e testar regras, App Check, IAM, chaves restritas e Secret Manager.
- [ ] Fazer auditoria WCAG dos fluxos críticos e corrigir bloqueios.
- [ ] Medir e otimizar Core Web Vitals e latência colaborativa.
- [ ] Configurar dashboards, logs, alertas de custo, erro e quota.
- [ ] Escrever runbooks de indisponibilidade, webhook atrasado, quota e rollback.
- [ ] Publicar em homologação e executar aceite completo.
- [ ] Confirmar revisão jurídica e executar pagamento real controlado.
- [ ] Publicar produção, executar smoke test e iniciar medição de 30 dias.

## Riscos

- Testes em emulador não cobrem todas as diferenças de produção; manter ensaio controlado real.
- Metas podem degradar com volume; consultas e listeners precisam de monitoramento após lançamento.
- Critério de sucesso depende de adoção, não apenas de implementação; separar falha técnica de falta de uso.
