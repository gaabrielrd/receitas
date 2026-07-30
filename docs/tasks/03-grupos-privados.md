# Fase 03 — Grupos privados

## Contexto

O grupo é a fronteira de colaboração e autorização. Antes de criar receitas, o produto precisa saber quem pode acessar cada espaço e quem administra participantes.

## Objetivo

Permitir que pessoas autenticadas criem e acessem vários grupos privados, convidem participantes e administrem propriedade e participação com regras verificadas no servidor.

## Requisitos relacionados

- RF-02, RF-03.
- RN-02 a RN-07.
- CA-01 e CA-02.

## Dependências

- Fase 02 concluída.
- Firestore e callable Functions disponíveis no ambiente de desenvolvimento.

## Suposições

- Link e código representam o mesmo convite com token não previsível.
- Aceite de convite e mudanças de propriedade passam por operação transacional no servidor.
- Convites vencem exatamente sete dias após sua criação.

## Solução proposta

Criar a feature `groups`, documentos versionados e regras de segurança por participação. Operações sensíveis — aceitar convite, remover participante, transferir propriedade e sair — usam Functions para validar estado e atualizar documentos atomicamente.

## Escopo

- Criar, listar, selecionar e renomear grupo.
- Gerar, copiar, revogar e aceitar convite.
- Listar e remover participantes.
- Transferir propriedade e sair do grupo.
- Impedir acesso por não participantes.
- Estados vazio, carregando, expirado, revogado e sem permissão.

## Não escopo

- Receita, preparo, papéis adicionais, grupo público ou transferência de receita.

## Critérios de aceite

- [x] Pessoa autenticada cria um grupo e assume o papel de proprietário.
- [x] A lista mostra somente grupos dos quais a pessoa participa.
- [x] Convite válido permite entrada e convite expirado ou revogado é rejeitado.
- [x] Apenas o proprietário gerencia convites e participantes.
- [x] O proprietário transfere a propriedade antes de sair.
- [x] Convites ativos já criados permitem copiar novamente o link, além de revogá-lo.
- [x] Regras e Functions rejeitam acesso ou mutação forjados pelo cliente.
- [x] Estados vazios e de erro oferecem próxima ação clara.
- [x] `npm run validate` passa.

## Tarefas

- [x] Gerar a feature `groups` e modelar grupo, participação e convite versionados.
- [x] Definir repositório Firestore e contratos de Functions.
- [x] Implementar regras Firestore e testes de autorização no emulador.
- [x] Implementar criação, listagem, seleção e renomeação.
- [x] Implementar geração, nova cópia do link e revogação de convite pelo proprietário.
- [x] Implementar aceite transacional, expiração e idempotência do convite.
- [x] Implementar lista, remoção, transferência e saída de participantes.
- [x] Criar telas responsivas e acessíveis para lista e gestão do grupo.
- [x] Cobrir fluxos felizes, permissão negada, convite inválido e concorrência.
- [x] Documentar modelo e validar.

## Riscos

- Token exposto em URL pode aparecer no histórico; deve expirar, ser revogável e nunca conceder acesso sem login.
- Alterações concorrentes de propriedade exigem transação.
- Regras Firestore não podem confiar em papel enviado pelo cliente.
