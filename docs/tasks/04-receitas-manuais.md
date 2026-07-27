# Fase 04 — Receitas manuais

## Contexto

O produto precisa ser útil sem IA. A criação manual valida o modelo de receita, as permissões do grupo e a experiência principal antes de adicionar custos externos.

## Objetivo

Entregar acervo privado com criação, consulta, edição concorrente e exclusão de receitas, incluindo ordenação de itens e imagem enviada opcional.

## Requisitos relacionados

- RF-04, parte de RF-06 e RF-12.
- RN-05, RN-08, RN-09 e RN-12.
- CA-03, CA-09 e CA-15.

## Dependências

- Fase 03 concluída.
- Firestore e Storage com regras testáveis no emulador.

## Suposições

- Nome, um ingrediente nomeado e uma etapa instruída são obrigatórios.
- Porções, quantidade, unidade, duração e imagem são opcionais.
- Apenas o autor exclui; qualquer participante edita.

## Solução proposta

Criar a feature `recipes` com modelo puro, repositório Firestore, adaptador Storage e formulários acessíveis. Cada receita possui revisão monotônica; salvar uma revisão antiga devolve conflito e preserva a entrada local.

## Escopo

- Listar e consultar receitas do grupo.
- Criar e editar campos aprovados.
- Adicionar, remover e reordenar ingredientes e etapas.
- Enviar, substituir ou remover imagem do dispositivo.
- Excluir receita pelo autor com confirmação.
- Detectar conflito estrutural de edição.

## Não escopo

- IA, preparo, transferência entre grupos, catálogo público ou busca avançada.

## Critérios de aceite

- [ ] Receita inválida não é salva e o foco vai ao primeiro erro.
- [ ] Receita válida aparece para todos os participantes do grupo.
- [ ] Ordem de ingredientes e etapas permanece após recarregar.
- [ ] Imagem opcional pode ser enviada, substituída e removida sem perder o formulário.
- [ ] Não participante não lê Firestore nem Storage do grupo.
- [ ] Somente o autor exclui a receita.
- [ ] Edição concorrente não sobrescreve silenciosamente a versão atual.
- [ ] `npm run validate` passa.

## Tarefas

- [ ] Gerar `recipes` e definir tipos, validação e interface pública.
- [ ] Projetar documento versionado e revisão monotônica.
- [ ] Implementar repositório Firestore e regras por participação/autoria.
- [ ] Implementar adaptador Storage com validação de tipo e tamanho definida na tarefa de implementação.
- [ ] Criar lista, detalhe e estados vazio/carregando/erro.
- [ ] Criar formulário dinâmico com ordenação e feedback acessível.
- [ ] Implementar salvamento transacional e experiência de conflito.
- [ ] Implementar exclusão confirmada e limpeza da imagem relacionada.
- [ ] Testar modelo, componentes, permissões, upload e conflito no emulador.
- [ ] Atualizar documentação do formato e validar.

## Riscos

- Edição concorrente de listas pode gerar perda de ordem sem revisão monotônica.
- Upload sem limites pode aumentar custo e tempo; limites precisam ser fechados antes da implementação desta fase.
- Exclusão parcial entre Firestore e Storage exige operação recuperável e observável.
