# Fase 02 — Autenticação

## Contexto

Grupos, receitas e assinaturas dependem de uma identidade confiável. A primeira fatia de produto deve permitir entrada com Google e impedir acesso anônimo às áreas privadas.

## Objetivo

Entregar login e logout com Google, restauração de sessão e proteção de rotas, com os estados de carregamento, cancelamento e falha definidos no PRD.

## Requisitos relacionados

- RF-01, RN-01, CA-01.
- Privacidade por grupo e identidade das ações futuras.

## Dependências

- Fase 01 concluída.
- Provedor Google habilitado no Firebase Authentication de desenvolvimento.

## Suposições

- Não haverá login anônimo, e-mail/senha ou outro provedor na primeira versão.
- Perfil inicial contém somente UID, nome, e-mail e foto fornecidos pelo Google.

## Solução proposta

Criar a feature `auth` com modelo de sessão, serviço Firebase, provider de sessão e telas de entrada. Rotas privadas aguardam a restauração da sessão antes de redirecionar, evitando exibição transitória de conteúdo protegido.

## Escopo

- Entrar com Google, cancelar o fluxo, sair e restaurar sessão.
- Criar ou atualizar o perfil mínimo após autenticação.
- Rotas públicas e privadas.
- Estados de carregamento, sucesso e erro acessíveis.
- Testes com serviço fake e Emulator Suite.

## Não escopo

- Exclusão de conta, convites, grupos, papéis ou assinatura.

## Critérios de aceite

- [ ] Visitante vê apenas a tela de entrada e páginas públicas.
- [ ] Login concluído abre a área autenticada; cancelamento mantém a tela de entrada.
- [ ] Recarregar a página preserva uma sessão válida sem piscar conteúdo privado.
- [ ] Logout remove o acesso às rotas privadas.
- [ ] Falhas mostram mensagem e ação para tentar novamente.
- [ ] O fluxo funciona por teclado e leitor de tela.
- [ ] `npm run validate` passa.

## Tarefas

- [ ] Gerar a feature `auth` e definir sua interface pública.
- [ ] Modelar sessão e perfil mínimo, validando dados recebidos do Firebase.
- [ ] Implementar adaptador Firebase Authentication e fake de testes.
- [ ] Criar provider e hooks públicos de sessão sem regra de domínio em `app/`.
- [ ] Implementar tela de entrada, logout e guarda de rotas.
- [ ] Persistir o perfil mínimo sem armazenar tokens manualmente.
- [ ] Testar sucesso, cancelamento, falha, restauração e logout.
- [ ] Atualizar documentação de configuração Google e validar.

## Riscos

- Domínios não autorizados no Firebase bloqueiam o popup de login.
- Testes não devem depender de uma conta Google real.
- O perfil recebido é dado externo e precisa ser validado antes de uso.
