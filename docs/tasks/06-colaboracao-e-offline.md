# Fase 06 — Colaboração em tempo real e offline

**Estado auditado em 2026-07-29:** implementação disponível; validação colaborativa incompleta.

## Contexto

O fluxo de preparo já funciona em um dispositivo. Agora ele precisa cumprir a proposta colaborativa: refletir ações remotas rapidamente, explicar quem alterou cada item e sobreviver a interrupções de conexão.

## Objetivo

Entregar sincronização observável entre participantes, toasts remotos, resolução de concorrência e fila offline sem perda silenciosa de marcações.

## Requisitos relacionados

- RF-08 e RF-13.
- RN-11 e RN-12.
- CA-07, CA-08, CA-09 e CA-15.
- Meta de atualização em até dois segundos sob conexão estável.

## Dependências

- Fluxo principal e histórico da fase 05 disponíveis. O início transacional pendente não bloqueia os mecanismos desta fase.

## Suposições

- Firestore é a fonte de verdade colaborativa.
- A gravação mais recente prevalece apenas para o mesmo item de checklist.
- Edição estrutural de receita continua usando revisão e conflito explícito.

## Solução proposta

Usar listeners Firestore por tela ativa, metadados de escrita pendente e persistência offline. Distinguir evento local de remoto para não gerar toast da própria ação. Testes com duas instâncias do emulador comprovam sincronização, concorrência e reconexão.

## Escopo

- Listeners em receitas e sessões relevantes.
- Toast remoto de cinco segundos com pessoa, ação e horário.
- Indicador persistente de offline e de mutação pendente.
- Enfileiramento e confirmação de marcações após reconexão.
- Última gravação para o mesmo item e conflito estrutural explícito.
- Shell PWA disponível durante interrupção após primeiro carregamento.

## Não escopo

- Edição estrutural completa offline, notificações push/e-mail ou colaboração por cursor/presença.

## Critérios de aceite

- [ ] Ação online aparece no segundo dispositivo em até dois segundos sob conexão estável.
- [ ] Somente ações de outras pessoas geram toast, anunciado sem mover o foco.
- [ ] Toast informa pessoa, ação e horário e desaparece após cinco segundos.
- [ ] Offline é visível e marcações pendentes não parecem confirmadas.
- [ ] Reconexão envia as marcações e nenhuma confirmação se perde silenciosamente.
- [ ] Alterações concorrentes do mesmo item convergem para o estado mais recente.
- [ ] Conflito estrutural preserva a entrada local.
- [ ] `npm run validate` passa.

## Tarefas

- [x] Definir envelope comum de autoria, horário e origem da alteração.
- [x] Implementar listeners com ciclo de vida e consultas limitadas à tela ativa.
- [x] Criar fila/estado visual de mutações pendentes usando metadados do Firestore.
- [x] Implementar detecção de evento remoto e fila acessível de toasts.
- [x] Habilitar persistência offline e fallback quando o navegador não suportar o recurso.
- [x] Integrar o shell da PWA e estratégia de cache sem armazenar dados privados no service worker.
- [ ] Testar duas instâncias online, concorrência, desconexão e reconexão no emulador.
- [ ] Medir a meta de dois segundos em cenário controlado.
- [ ] Documentar limitações offline e validar.

## Evidências e pendências da auditoria

- Listeners de preparos usam metadados do Firestore para distinguir cache e gravações pendentes; a tela mostra sincronização e o shell informa perda de conexão.
- O Firestore usa cache local persistente com fallback, e o service worker armazena somente o shell estático.
- A detecção de ação remota ignora a própria pessoa e alimenta toasts de cinco segundos com autoria, ação e horário.
- Ainda não há teste com duas instâncias que comprove convergência, reconexão sem perda e a meta de dois segundos.
- Marcações usam transformações atômicas por item, evitando que uma alteração substitua o checklist inteiro; conclusão confere o estado atual em transação. Ainda falta comprovar o comportamento com duas instâncias reais do emulador.

## Riscos

- Listeners amplos aumentam leituras e custo; limitar consultas e remover assinaturas ao sair da tela.
- Horários do cliente não são confiáveis; usar timestamp do servidor para ordenação definitiva.
- Cache do service worker não deve guardar respostas privadas nem impedir atualização do app.
