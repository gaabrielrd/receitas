# Fase 01 — Fundação técnica

## Contexto

O repositório contém apenas o shell React. As fases seguintes precisam de navegação, configuração Firebase, contratos testáveis e uma base PWA sem acoplar componentes aos provedores externos.

## Objetivo

Preparar uma fundação executável para as features do produto, com ambientes separados, emuladores, injeção de serviços, layout responsivo e pipeline de validação preservado.

## Requisitos relacionados

- Arquitetura: features isoladas, serviços nas fronteiras e estado local por padrão.
- PRD: PWA no Firebase Hosting, projetos separados, estados explícitos, acessibilidade e nenhuma credencial no bundle.

## Dependências

Nenhuma fase anterior. Requer que o responsável crie ou disponibilize projetos Firebase de desenvolvimento e produção sem fornecer segredos ao repositório.

## Suposições

- O SDK modular do Firebase será a primeira dependência de produção adicionada.
- Firebase Emulator Suite será a referência local para Authentication, Firestore, Storage e Functions.
- A infraestrutura de Functions pode existir como workspace separado, sem transformar `shared` em camada de domínio.

## Solução proposta

Criar providers e interfaces mínimas para serviços, rotas vazias protegíveis, configuração validada por ambiente, arquivos Firebase locais, shell visual mobile-first e manifesto PWA. Registrar em ADR a exceção de backend gerenciado e a separação entre cliente e Functions.

## Escopo

- Estrutura base de rotas e layout autenticado/não autenticado.
- Configuração Firebase para desenvolvimento, teste e produção.
- Emulator Suite e comandos locais documentados.
- Providers injetáveis e adaptadores fake para testes.
- Manifesto, ícones temporários próprios e shell instalável da PWA.
- Estados compartilhados neutros de carregamento, erro, vazio e offline.
- ADR da infraestrutura gerenciada e documentação de variáveis públicas versus segredos.

## Não escopo

- Login funcional, regras de domínio, coleções definitivas, IA, Stripe ou deploy de produção.
- Design final de todas as telas.

## Critérios de aceite

- [x] O app abre nas rotas base sem importar features inexistentes.
- [x] Configuração ausente ou inválida produz erro compreensível sem expor valores.
- [x] Testes podem substituir os serviços Firebase por fakes.
- [x] Emuladores iniciam por comando documentado e não usam dados de produção.
- [x] A PWA possui manifesto válido e shell responsivo básico.
- [x] Nenhum segredo usa prefixo `VITE_` ou aparece no repositório.
- [x] `npm run validate` passa.

## Tarefas

- [x] Registrar o ADR do backend Firebase gerenciado, Functions e extensão Stripe futura.
- [x] Adicionar SDKs e ferramentas estritamente necessários, explicando cada dependência.
- [x] Criar `.env.example` somente com configurações públicas e validação de ambiente.
- [x] Configurar Firebase Emulator Suite e scripts de desenvolvimento/teste.
- [x] Definir interfaces públicas mínimas para autenticação, banco, arquivos e funções chamáveis.
- [x] Criar providers em `app/` e adaptadores fake reutilizáveis nos testes.
- [x] Estruturar rotas e layout com estados globais neutros e Error Boundary.
- [x] Adicionar manifesto PWA, metadados e comportamento de instalação básico.
- [x] Cobrir inicialização, falha de configuração e navegação base com testes observáveis.
- [x] Documentar execução local e validar o projeto.

## Riscos

- Inicializar todos os produtos Firebase cedo demais pode criar abstrações sem uso; manter interfaces mínimas.
- Service worker pode servir arquivos antigos durante desenvolvimento; usar estratégia simples e desativável localmente.
- Configuração Firebase do cliente é pública, mas chaves Gemini e Stripe continuam proibidas no cliente.
