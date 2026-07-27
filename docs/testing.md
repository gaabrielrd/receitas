# Testes

## Filosofia

Testamos o **comportamento observável** da aplicação: o que o usuário vê e faz. Não testamos detalhes internos de implementação. Um bom teste continua passando mesmo que você reorganize o código por dentro, desde que o comportamento continue o mesmo.

## Tipos de teste

- **Unidade**: funções e lógica isoladas (ex.: cálculo, formatação).
- **Componente**: renderização e interação de componentes, com Vitest + React Testing Library.
- **Regras Firebase**: autorização observável contra Firestore Emulator, com `@firebase/rules-unit-testing`.
- **Contrato local**: setup transacional, regras arquiteturais, links da documentação e artefato de build.

## Localização

Os testes ficam dentro da feature, na pasta `tests/`:

```
features/minha-feature/
├── components/
├── model/
├── services/
└── tests/        # os testes desta feature
```

## Comandos

```bash
npm run test         # roda os testes uma vez
npm run test:unit    # roda apenas Vitest
npm run test:setup   # testa setup e regras arquiteturais em projetos temporários
npm run emulators:test # inicia Auth/Firestore, testa as regras e encerra a suíte
npm run test:watch   # roda em modo contínuo enquanto você edita
```

## Exemplo curto

```tsx
import { render, screen } from '../../../test/render';
import { Saudacao } from '../components/Saudacao';

test('mostra o nome informado', () => {
  render(<Saudacao nome="Ana" />);
  expect(screen.getByText('Olá, Ana')).toBeInTheDocument();
});
```

### Injeção de Dependências em Testes

Para componentes que dependem de estado global, providers de roteamento, ou clientes de API, o ambiente de testes deve fornecer instâncias ou mocks desses contextos (Dependency Injection via Context).

- Em vez de importar o `render` do `@testing-library/react` em cada arquivo, centralizamos essa configuração em um utilitário próprio, como um `renderWithProviders`.
- No nosso template, a importação customizada de `../../../test/render` (mostrada acima) se encarrega de envelopar o componente com todos os Providers necessários, garantindo que a árvore de componentes em teste tenha o mesmo contexto que a aplicação real.

O foco é no que aparece na tela, não em como o componente foi escrito por dentro.

No Receitas, `renderWithProviders` injeta `createFakeAppServices()`, `FakeAuthService`, `FakeThemePreferencesService`, `FakeGroupsService` e `FakeRecipesService`. Os testes de autenticação controlam restauração, entrada, cancelamento, falha e saída sem inicializar o Firebase ou acessar a rede. Os testes de temas cobrem catálogo, restauração, escolha, sincronização remota, rollback e logout. Os testes de grupos cobrem estado vazio, validação, criação, convite, administração, saída e preservação de entrada em erro. Os testes de receitas verificam validação/foco, ordenação, conflito sem perda local, upload inválido e exclusão por autoria. O workspace `functions` usa o runner nativo do Node para contratos puros de autenticação, nome, convite e propriedade.

`firebase-tests/` usa `@firebase/rules-unit-testing` somente para contratos que dependem da Emulator Suite, como a leitura e escrita do perfil pelo próprio UID, os IDs de tema permitidos, o isolamento de grupos por participação, a visibilidade dos convites, revisão/autoria das receitas e os tipos/tamanhos aceitos pelo Storage.

O setup também é comportamento público do template. Seus testes executam dry-run, personalização, repetição idempotente e rollback em pastas temporárias. A persistência testa migração, backup de dados inválidos, conflitos de revisão e sincronização entre abas. O smoke test serve `dist/` em uma porta efêmera e acessa o HTML e seus assets como um navegador faria.

## O que NÃO testar

- Estado interno ou nomes de variáveis do componente.
- Detalhes de implementação de bibliotecas de terceiros.
- Estilos puramente visuais sem impacto no comportamento.
- Casos impossíveis só para "aumentar cobertura".

## Investigar falhas

1. Leia a mensagem de erro: ela costuma indicar o que era esperado e o que aconteceu.
2. Rode em modo contínuo (`npm run test:watch`) e ajuste até passar.
3. Se um teste falha após uma mudança de comportamento intencional, atualize o teste para o novo comportamento esperado.
4. Se a falha for inesperada, corrija o código, não o teste.
