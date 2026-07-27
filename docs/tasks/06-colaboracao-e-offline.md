# Fase 06 — Colaboração em tempo real e offline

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

- Fase 05 concluída.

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

- [ ] Definir envelope comum de autoria, horário e origem da alteração.
- [ ] Implementar listeners com ciclo de vida e consultas limitadas à tela ativa.
- [ ] Criar fila/estado visual de mutações pendentes usando metadados do Firestore.
- [ ] Implementar detecção de evento remoto e fila acessível de toasts.
- [ ] Habilitar persistência offline e fallback quando o navegador não suportar o recurso.
- [ ] Integrar o shell da PWA e estratégia de cache sem armazenar dados privados no service worker.
- [ ] Testar duas instâncias online, concorrência, desconexão e reconexão no emulador.
- [ ] Medir a meta de dois segundos em cenário controlado.
- [ ] Documentar limitações offline e validar.

## Riscos

- Listeners amplos aumentam leituras e custo; limitar consultas e remover assinaturas ao sair da tela.
- Horários do cliente não são confiáveis; usar timestamp do servidor para ordenação definitiva.
- Cache do service worker não deve guardar respostas privadas nem impedir atualização do app.
