# Fase 05 — Sessões de preparo

**Estado auditado em 2026-07-29:** em andamento; fluxo principal e histórico navegável disponíveis, início transacional pendente.

## Contexto

Receitas são modelos reutilizáveis; o valor principal aparece quando um grupo transforma uma receita em um preparo com progresso próprio e histórico preservado.

## Objetivo

Permitir iniciar, executar, concluir, reabrir e consultar sessões de preparo, inicialmente com persistência online básica e comportamento correto em um dispositivo.

## Requisitos relacionados

- RF-07, RF-08, RF-09 e RF-10.
- RN-10, RN-11, RN-13 e RN-14.
- CA-06, CA-10 e CA-11.

## Dependências

- Fase 04 concluída.

## Suposições

- A sessão recebe um snapshot da receita e não muda quando a receita é editada depois.
- Etapas podem ser concluídas em qualquer ordem.
- Cronômetro informa o término, mas nunca conclui a etapa automaticamente.

## Solução proposta

Criar a feature `preparations` com máquina de estados simples, snapshot versionado e eventos de autoria. Nesta fase, focar nas regras e no fluxo completo; sincronização multiusuário, toasts e fila offline ficam para a fase 06.

## Escopo

- Iniciar nova sessão a partir de uma receita.
- Marcar e desmarcar ingredientes e etapas.
- Cronômetro local por etapa com duração.
- Bloquear conclusão enquanto houver pendências.
- Concluir, exibir em histórico e reabrir com confirmação.
- Registrar pessoa e horário das ações relevantes.

## Não escopo

- Toast remoto, meta de dois segundos, persistência offline e reconciliação avançada.

## Critérios de aceite

- [x] Cada início cria sessão nova sem alterar históricos anteriores.
- [x] Editar a receita não muda sessão já iniciada.
- [x] Ingredientes e etapas podem ser marcados e desmarcados.
- [x] Cronômetro mostra tempo restante e término sem concluir a etapa.
- [x] “Pronto para comer” fica indisponível com qualquer item pendente.
- [x] Conclusão torna a sessão somente leitura e registra autoria e horário.
- [x] Reabertura exige confirmação e volta ao estado ativo.
- [ ] `npm run validate` passa.

## Tarefas

- [x] Gerar `preparations` e modelar estados, snapshot, itens e eventos.
- [x] Implementar regras puras de transição com testes de unidade.
- [x] Criar repositório de sessões e regras de acesso do grupo.
- [ ] Implementar início transacional a partir da revisão atual da receita.
- [x] Criar tela de checklist mobile-first e controles acessíveis.
- [x] Implementar cronômetro local resiliente a re-renderizações.
- [x] Implementar conclusão, histórico e reabertura confirmada.
- [ ] Testar jornada completa, itens pendentes e histórico independente.
- [ ] Documentar formato da sessão e validar.

## Evidências e pendências da auditoria

- `features/preparations` contém snapshot versionado, transições, checklist, cronômetro, conclusão, histórico navegável e reabertura.
- Os testes unitários das transições e o contrato de acesso do Firestore Emulator passam.
- O início ainda grava o snapshot recebido pelo cliente com `setDoc`; falta a leitura transacional da revisão atual da receita prevista no plano.
- Sessões concluídas permanecem no Firestore e são listadas no histórico da receita.
- Faltam testes observáveis da jornada de interface, do cronômetro e da independência do histórico.
- A validação completa está bloqueada pela formatação de uma alteração em andamento da fase 07, não por uma falha conhecida da feature `preparations`.

## Riscos

- Copiar dados demais aumenta documentos; snapshot deve conter apenas o necessário ao histórico.
- Cronômetro baseado apenas em intervalos deriva ao suspender a aba; calcular pelo horário-alvo.
- Reabertura precisa ser explícita para não alterar histórico acidentalmente.
