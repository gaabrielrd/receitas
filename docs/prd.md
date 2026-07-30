# PRD — Receitas

**Status:** Aprovado  
**Última atualização:** 2026-07-27

## 1. Visão do produto

### Problema

Grupos que cozinham juntos têm dificuldade para reunir todos os ingredientes e acompanhar, ao mesmo tempo, o que já foi comprado, quais etapas foram concluídas e o que ainda falta. Informações espalhadas e atualizações feitas por mensagens dificultam a coordenação durante o preparo.

### Proposta de valor

O Receitas reúne a criação da receita, a obtenção dos ingredientes e o preparo em uma experiência colaborativa. Cada participante acompanha as mudanças do grupo em tempo real, sabe quem realizou cada ação e conduz a sessão até o estado “Pronto para comer”.

### Objetivo da primeira versão

Permitir que um grupo privado com pelo menos duas pessoas crie uma receita, inicie uma sessão de preparo e conclua todos os ingredientes e etapas de forma colaborativa, com sincronização online e recuperação de marcações feitas sem conexão.

## 2. Usuários

### Usuário principal

Pessoas no Brasil que cozinham em grupo e precisam dividir a obtenção dos ingredientes e a execução das etapas usando principalmente o celular durante o preparo.

### Usuários secundários

Pessoas do mesmo grupo que consultam ou editam receitas pelo computador e participantes individuais que mantêm receitas para preparos futuros.

### Usuários não atendidos nesta versão

- Visitantes sem uma conta Google.
- Pessoas que procuram um catálogo público ou uma rede social de receitas.
- Restaurantes e operações profissionais que precisam de estoque, produção ou permissões empresariais.
- Pessoas que precisam de aplicativo nativo ou funcionamento integral sem conexão.

## 3. Jornada principal

1. A pessoa entra com uma conta Google e cria um grupo privado ou aceita um convite válido.
2. Dentro do grupo, cria uma receita manualmente ou pede uma sugestão à IA.
3. Revisa nome, porções, ingredientes e etapas; envia uma imagem, gera uma imagem ou mantém a receita sem imagem.
4. Salva a receita e inicia uma nova sessão de preparo, independente de sessões anteriores.
5. Participantes marcam ingredientes como obtidos e etapas como concluídas; mudanças online aparecem nos demais dispositivos e geram notificações temporárias.
6. Quando todos os ingredientes e etapas estão concluídos, uma pessoa confirma “Pronto para comer”.
7. A sessão fica no histórico em modo somente leitura e pode ser reaberta por qualquer participante mediante confirmação.

## 4. Escopo da primeira versão

| Capacidade            | Benefício para o usuário                                  | Limites                                                            |
| --------------------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| Acesso privado        | Identifica participantes e protege os dados do grupo      | Login somente com Google                                           |
| Grupos e convites     | Reúne as pessoas que cozinham juntas                      | Uma receita pertence a um grupo; convites expiram em sete dias     |
| Receitas              | Registra ingredientes e modo de preparo reutilizáveis     | Sem catálogo público e sem transferência entre grupos              |
| Preparo colaborativo  | Mostra o progresso de ingredientes e etapas em tempo real | Cada início cria uma sessão independente                           |
| Cronômetros           | Ajuda a acompanhar etapas com duração definida            | Duração é opcional e etapas podem ser concluídas em qualquer ordem |
| Assistência por IA    | Sugere uma receita estruturada para revisão               | Nunca salva automaticamente e respeita a cota individual           |
| Imagens               | Permite enviar ou gerar uma imagem para a receita         | Imagem é opcional e a geração respeita a cota individual           |
| Uso sem conexão       | Mantém a consulta e as marcações durante uma interrupção  | Login, convites, edição estrutural, imagens e IA exigem conexão    |
| Planos Free e Premium | Oferece cotas mensais diferentes de geração               | Premium individual por R$ 4,90 ao mês                              |
| Conta e privacidade   | Permite gerenciar assinatura e excluir a conta            | Dados compartilhados permanecem anonimizados no grupo              |

## 5. Requisitos funcionais

### RF-01 — Autenticar com Google

- **Quem:** visitante.
- **Interface/gatilho:** botão “Entrar com Google”.
- **Entrada:** conta Google escolhida no fluxo do Firebase Authentication.
- **Comportamento:** autenticar a pessoa e carregar os grupos dos quais participa.
- **Saída:** área autenticada ou mensagem clara de falha.
- **Exceções:** cancelamento mantém a pessoa fora da área autenticada; falha permite tentar novamente.

### RF-02 — Criar e acessar grupos privados

- **Quem:** pessoa autenticada.
- **Interface/gatilho:** criação de grupo ou abertura de grupo existente.
- **Entrada:** nome do grupo.
- **Comportamento:** criar o grupo com a pessoa no papel de proprietário ou mostrar somente grupos dos quais ela é participante.
- **Saída:** espaço privado com participantes e receitas do grupo.
- **Exceções:** acesso sem participação é negado; nome ausente impede a criação e mostra validação.

### RF-03 — Convidar e gerenciar participantes

- **Quem:** proprietário do grupo.
- **Interface/gatilho:** área de participantes.
- **Entrada:** geração de link ou código de convite.
- **Comportamento:** criar convite revogável com validade de sete dias, permitir remover participantes e transferir a propriedade.
- **Saída:** convite compartilhável e lista de participantes atualizada.
- **Exceções:** convite expirado ou revogado não permite entrada; o proprietário não pode sair antes de transferir a propriedade.

### RF-04 — Criar e editar receita manualmente

- **Quem:** participante do grupo.
- **Interface/gatilho:** formulário de nova receita ou edição.
- **Entrada:** nome, porções opcionais, pelo menos um ingrediente e pelo menos uma etapa; quantidade, unidade e duração são opcionais.
- **Comportamento:** validar os campos, preservar a ordem dos ingredientes e etapas e salvar a receita no grupo.
- **Saída:** receita disponível para todos os participantes.
- **Exceções:** nome ausente, ingrediente sem nome ou etapa sem instrução impede o salvamento; conflito de edição preserva a versão local e exige revisão da versão remota.

### RF-05 — Gerar sugestão de receita com IA

- **Quem:** pessoa autenticada com cota disponível.
- **Interface/gatilho:** ação “Gerar receita”.
- **Entrada:** descrição textual do prato desejado.
- **Comportamento:** verificar plano e consumo no servidor, solicitar ao Gemini uma resposta estruturada e preencher uma prévia editável.
- **Saída:** nome, porções, ingredientes e etapas para revisão, sem salvamento automático.
- **Exceções:** cota esgotada informa a data de renovação e apresenta o Premium quando aplicável; falha preserva o pedido e oferece nova tentativa ou criação manual.

### RF-06 — Definir imagem da receita

- **Quem:** participante do grupo.
- **Interface/gatilho:** área de imagem no formulário da receita.
- **Entrada:** arquivo selecionado no dispositivo, descrição para geração ou nenhuma imagem.
- **Comportamento:** enviar o arquivo ao Firebase Storage ou, após verificar a cota no servidor, gerar uma imagem 1K com Gemini e armazená-la.
- **Saída:** prévia editável associada à receita ou estado sem imagem.
- **Exceções:** arquivo inválido, falha no envio, bloqueio de segurança ou falha de geração mostra erro e não descarta os demais campos.

### RF-07 — Iniciar uma sessão de preparo

- **Quem:** participante do grupo.
- **Interface/gatilho:** ação “Iniciar preparo” em uma receita.
- **Entrada:** receita escolhida.
- **Comportamento:** criar uma sessão independente com uma cópia ordenada dos ingredientes e etapas vigentes.
- **Saída:** checklist novo, sem alterar sessões anteriores.
- **Exceções:** falha de persistência não confirma o início e permite tentar novamente.

### RF-08 — Atualizar o preparo colaborativamente

- **Quem:** participante do grupo.
- **Interface/gatilho:** marcação ou desmarcação de ingrediente ou etapa.
- **Entrada:** item, novo estado, pessoa e horário.
- **Comportamento:** salvar a mudança, sincronizar os dispositivos online e registrar a autoria da ação.
- **Saída:** checklist atualizado; nos outros dispositivos, toast de cinco segundos com pessoa, ação e horário.
- **Exceções:** atualizações concorrentes do mesmo item adotam a gravação mais recente; falha ou operação offline permanece sinalizada até o reenvio.

### RF-09 — Usar cronômetro de uma etapa

- **Quem:** participante da sessão.
- **Interface/gatilho:** ação de iniciar cronômetro em etapa com duração.
- **Entrada:** duração definida na etapa.
- **Comportamento:** contar o tempo no dispositivo e informar quando terminar, sem concluir a etapa automaticamente.
- **Saída:** tempo restante e aviso de término acessíveis.
- **Exceções:** etapa sem duração não mostra cronômetro; fechar o app não transforma a etapa em concluída.

### RF-10 — Concluir e reabrir o preparo

- **Quem:** participante do grupo.
- **Interface/gatilho:** ação “Pronto para comer” ou “Reabrir preparo”.
- **Entrada:** sessão com todos os ingredientes e etapas concluídos, ou confirmação de reabertura.
- **Comportamento:** encerrar a sessão em modo somente leitura ou reabri-la e registrar pessoa e horário.
- **Saída:** estado final visível no histórico ou sessão novamente ativa.
- **Exceções:** itens pendentes mantêm a conclusão indisponível; cancelar a confirmação não altera o estado.

### RF-11 — Assinar e gerenciar Premium

- **Quem:** pessoa autenticada.
- **Interface/gatilho:** ação de assinar ou gerenciar plano.
- **Entrada:** plano Premium mensal de R$ 4,90 e dados fornecidos no Stripe Checkout.
- **Comportamento:** redirecionar ao Checkout hospedado, ativar o Premium somente após confirmação do Stripe e oferecer o Portal do Cliente para cartão e cancelamento.
- **Saída:** plano e cotas atualizados ou retorno sem mudança após cancelamento do Checkout.
- **Exceções:** assinatura incompleta não libera Premium; cancelamento mantém acesso até o fim do período pago; estado `unpaid` ou `canceled` rebaixa para Free.

### RF-12 — Excluir dados e conta

- **Quem:** pessoa autenticada ou proprietário de grupo.
- **Interface/gatilho:** ação de excluir receita, grupo ou conta, sempre com confirmação.
- **Entrada:** alvo da exclusão e confirmação explícita.
- **Comportamento:** o autor exclui sua receita; o proprietário exclui o grupo e seus dados relacionados; a exclusão da conta cancela a assinatura, remove login e perfil e anonimiza autoria em dados compartilhados.
- **Saída:** alvo removido ou autoria anonimizada conforme a regra aplicável.
- **Exceções:** o proprietário deve transferir seus grupos antes de excluir a conta; registros que Stripe ou obrigações legais precisam conservar permanecem fora do app.

### RF-13 — Informar estados e recuperar falhas

- **Quem:** qualquer pessoa usando o app.
- **Interface/gatilho:** carregamento, ausência de dados, falta de permissão, operação indisponível ou falha.
- **Entrada:** estado atual da operação.
- **Comportamento:** mostrar feedback textual acessível, preservar entradas ainda não salvas e oferecer a próxima ação possível.
- **Saída:** carregamento, vazio, sucesso, erro, offline ou sem permissão claramente distinguíveis.
- **Exceções:** nenhuma operação confirma sucesso antes da persistência correspondente.

## 6. Regras de negócio

- **RN-01:** somente pessoas autenticadas com Google podem acessar o app.
- **RN-02:** uma pessoa pode participar de vários grupos, mas cada receita pertence a exatamente um grupo e não pode ser transferida nesta versão.
- **RN-03:** somente participantes do grupo podem ler ou alterar seus dados.
- **RN-04:** quem cria o grupo assume o papel de proprietário; somente essa pessoa gerencia convites, participantes e exclusão do grupo.
- **RN-05:** todos os participantes podem criar e editar receitas; somente o autor pode excluir sua própria receita.
- **RN-06:** convites são revogáveis e expiram sete dias após a criação.
- **RN-07:** o proprietário precisa transferir a propriedade antes de sair do grupo ou excluir a conta.
- **RN-08:** receita válida exige nome, pelo menos um ingrediente com nome e pelo menos uma etapa com instrução.
- **RN-09:** porções, quantidade, unidade, duração de etapa e imagem são opcionais.
- **RN-10:** cada início de preparo cria uma sessão independente e preserva o histórico anterior.
- **RN-11:** ingredientes e etapas podem ser concluídos em qualquer ordem; a atualização mais recente prevalece quando o mesmo item é alterado simultaneamente.
- **RN-12:** a estrutura de uma receita não pode ser sobrescrita silenciosamente por uma edição concorrente.
- **RN-13:** “Pronto para comer” só fica disponível quando todos os ingredientes e etapas estão concluídos.
- **RN-14:** uma sessão encerrada fica somente leitura até ser reaberta com confirmação; conclusão e reabertura registram pessoa e horário.
- **RN-15:** sugestões e imagens geradas por IA nunca são salvas sem revisão e confirmação da pessoa.
- **RN-16:** a cota mensal Free é de 10 receitas e 5 imagens; a cota mensal Premium é de 50 receitas e 15 imagens.
- **RN-17:** as cotas são individuais, consumidas por quem solicita a geração e reiniciadas à 0h do primeiro dia de cada mês no fuso `America/Sao_Paulo`; o resultado salvo pertence ao grupo.
- **RN-18:** Premium custa R$ 4,90 por mês, sem teste grátis, cupom ou plano anual nesta versão.
- **RN-19:** apenas confirmação válida do Stripe concede Premium; cancelamento preserva acesso até o fim do período pago e inadimplência definitiva rebaixa para Free.
- **RN-20:** reembolsos são tratados manualmente fora do app.

## 7. Dados e arquivos

| Dado/arquivo         | Formato                                                      | Origem                            | Obrigatório            | Armazenamento e prazo                                              | Alteração/exclusão                                                      | Sensível                                 |
| -------------------- | ------------------------------------------------------------ | --------------------------------- | ---------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------- | ---------------------------------------- |
| Perfil               | UID, nome, e-mail e foto da conta Google                     | Firebase Authentication           | Sim                    | Firebase enquanto a conta existir                                  | Removido ao excluir a conta                                             | Sim; acesso autenticado                  |
| Grupo e participação | Identificador, nome, proprietário, membros e convites        | Pessoas do grupo                  | Sim                    | Firestore até exclusão do grupo                                    | Proprietário gerencia; convite expira em sete dias                      | Sim; regras por participação             |
| Receita              | Nome, porções, ingredientes, etapas, imagem, autor e revisão | Pessoa ou sugestão revisada da IA | Sim                    | Firestore até exclusão da receita ou grupo                         | Participantes editam; autor exclui                                      | Não, mas é privada ao grupo              |
| Sessão de preparo    | Cópia dos itens, estados, autoria, horários e status         | Participantes                     | Sim ao iniciar preparo | Firestore até exclusão do grupo                                    | Participantes atualizam; histórico encerrado é somente leitura          | Não, mas é privada ao grupo              |
| Imagem               | Arquivo enviado ou imagem 1K gerada                          | Dispositivo ou Gemini             | Não                    | Firebase Storage até troca ou exclusão da receita ou grupo         | Participantes substituem; remoção acompanha a receita                   | Pode conter conteúdo enviado pela pessoa |
| Consumo de IA        | Pessoa, tipo de geração, período e contagem                  | Cloud Function                    | Sim para usar IA       | Firestore durante a conta e ciclos necessários à aplicação da cota | Atualizado somente pelo servidor; removido com a conta quando permitido | Sim; dado de uso individual              |
| Assinatura           | Identificadores Stripe, plano, status e período              | Stripe e extensão Firebase        | Não para Free          | Stripe e Firestore conforme a assinatura e obrigações aplicáveis   | Stripe é a fonte; exclusão segue regras aprovadas                       | Sim; sem dados de cartão no app          |

## 8. Integrações e dependências

| Integração/dependência                      | Finalidade                                                    | Comportamento em falha                                                     |
| ------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Firebase Authentication                     | Login com Google e identidade das ações                       | Bloqueia área privada e oferece nova tentativa                             |
| Cloud Firestore                             | Grupos, receitas, sessões, cotas e atualizações em tempo real | Mantém estado offline permitido, sinaliza pendências e tenta sincronizar   |
| Firebase Storage                            | Imagens enviadas ou geradas                                   | Mantém receita sem nova imagem e preserva os demais campos                 |
| Firebase Cloud Functions                    | Validar plano e cota antes de toda geração                    | Não consome cota nem confirma geração quando a operação falha              |
| Firebase App Check com reCAPTCHA Enterprise | Reduzir chamadas de clientes não autorizados                  | Bloqueia a operação e mostra erro recuperável sem expor detalhes internos  |
| Secret Manager                              | Proteger credenciais usadas no servidor                       | Geração e pagamento ficam indisponíveis; nenhum segredo vai ao navegador   |
| Gemini                                      | Gerar receita estruturada e imagem 1K                         | Preserva o pedido, oferece nova tentativa e alternativa manual             |
| Extensão Run Payments with Stripe           | Criar Checkout, Portal do Cliente e sincronizar assinatura    | Mantém o plano anterior até receber evento válido e mostra estado pendente |
| Stripe Checkout e Billing                   | Cobrar R$ 4,90 mensalmente e gerenciar assinatura             | Não ativa Premium sem confirmação; falhas seguem o ciclo do Stripe         |
| Firebase Hosting                            | Distribuir a PWA                                              | Exibe apenas a última versão publicada disponível                          |

## 9. Interface e estados

| Tela ou componente    | Carregando                       | Vazio                                              | Sucesso                                         | Erro                                                         | Sem permissão                               | Navegação por teclado                                |
| --------------------- | -------------------------------- | -------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------- | ---------------------------------------------------- |
| Entrada               | Indica abertura do provedor      | Não se aplica porque há uma ação única             | Abre a área autenticada                         | Explica falha e permite tentar novamente                     | Mantém a pessoa fora da área privada        | Foco visível no botão e retorno ao cancelar          |
| Lista de grupos       | Mostra estrutura de carregamento | Orienta a criar ou aceitar convite                 | Lista grupos acessíveis                         | Permite recarregar                                           | Não mostra dados privados                   | Ordem lógica entre criar, convite e grupos           |
| Receitas do grupo     | Mostra estrutura de carregamento | Orienta a criar manualmente ou com IA              | Lista receitas e sessões                        | Permite tentar novamente                                     | Explica que a pessoa não participa do grupo | Lista, ações e formulários operáveis por teclado     |
| Formulário de receita | Indica salvamento ou geração     | Campos iniciais vazios com instruções              | Confirma sem descartar a navegação              | Mantém campos e aponta erros                                 | Impede edição                               | Foco vai ao primeiro erro e preserva ordem visual    |
| Sessão de preparo     | Mostra itens carregando          | Não se aplica porque a receita válida possui itens | Atualiza checklists e toasts                    | Sinaliza item pendente de sincronização                      | Impede leitura e edição                     | Checklists, cronômetros e conclusão têm foco visível |
| Assinatura            | Carrega plano e cota             | Mostra plano Free quando não há assinatura         | Exibe plano, uso e renovação                    | Mantém estado confirmado anterior e permite tentar novamente | Exige login                                 | Botões de Checkout e Portal têm nome acessível       |
| Toast colaborativo    | Não se aplica                    | Não renderiza                                      | Exibe por cinco segundos pessoa, ação e horário | Não substitui erros persistentes                             | Não se aplica                               | Anunciado por leitor de tela sem mover o foco        |

## 10. Plataformas e distribuição

- **Dispositivos e navegadores:** celulares e computadores nas duas versões mais recentes de Chrome, Safari, Edge e Firefox.
- **Forma de entrega:** PWA responsiva e estática publicada no Firebase Hosting, com serviços gerenciados no Firebase.
- **Instalação e atualização:** instalação oferecida quando o navegador suportar PWA; novas versões entram após nova publicação e atualização dos arquivos do app.
- **Uso sem conexão:** permite consultar dados já carregados e marcar checklists; as marcações ficam sinalizadas e sincronizam ao reconectar. Login, convites, edição estrutural, upload, IA e pagamentos exigem conexão.

## 11. Restrições e requisitos de qualidade

- **Acessibilidade da interface:** atender WCAG 2.2 nível AA, navegação completa por teclado, foco visível, nomes acessíveis, anúncios de estado por leitor de tela e respeito à preferência de movimento reduzido.
- **Idiomas:** português do Brasil.
- **Desempenho:** manter Core Web Vitals na faixa “boa” e mostrar alterações online aos demais participantes em até dois segundos sob conexão estável.
- **Privacidade e acesso:** dados privados por grupo; regras do Firestore e Storage validam autenticação e participação; nenhum segredo ou dado de cartão é enviado ao bundle do app.
- **Portabilidade:** aplicação web instalável sem dependência de loja de aplicativos; dados ficam nos serviços aprovados do Firebase e Stripe.
- **Responsividade visual:** priorizar celular durante o preparo e reorganizar conteúdo sem perda de ações em telas maiores.
- **Outras restrições:** páginas de Privacidade, Termos e Assinatura/Cancelamento precisam de revisão jurídica antes do lançamento; alertas de orçamento e monitoramento de uso devem ser configurados no Firebase e Gemini.

## 12. Critérios de sucesso

| Indicador                | Meta                                                              | Como medir                                                       | Quando avaliar                                         |
| ------------------------ | ----------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------ |
| Grupos ativos no preparo | Três grupos com pelo menos duas pessoas concluem uma sessão       | Consultar sessões concluídas e participantes no Firestore        | Trinta dias após o lançamento                          |
| Conversão Premium        | Pelo menos uma assinatura real ativa                              | Consultar assinatura confirmada no Stripe                        | Trinta dias após o lançamento                          |
| Latência colaborativa    | Mudanças online visíveis em até dois segundos sob conexão estável | Teste com dois dispositivos autenticados no mesmo grupo          | Antes do lançamento e em cada versão relevante         |
| Confiabilidade offline   | Nenhuma marcação confirmada se perde após reconexão               | Teste automatizado ou manual de desconexão, marcação e reconexão | Antes do lançamento e em cada mudança de sincronização |

## 13. Critérios de aceite

- **CA-01:** dado um visitante, quando conclui o login Google, então vê somente os grupos dos quais participa.
- **CA-02:** dado um convite válido, quando uma pessoa autenticada o aceita, então entra no grupo; convite expirado ou revogado é rejeitado.
- **CA-03:** dado um participante, quando salva uma receita válida manualmente, então os demais participantes conseguem consultá-la.
- **CA-04:** dada uma cota disponível, quando a pessoa solicita uma receita à IA, então recebe uma prévia estruturada e editável que não é salva automaticamente.
- **CA-05:** dada uma cota disponível, quando a pessoa solicita uma imagem, então recebe uma imagem 1K revisável e a cota é consumida somente após geração confirmada.
- **CA-06:** dada uma receita, quando um participante inicia o preparo, então surge uma sessão nova e o histórico anterior permanece inalterado.
- **CA-07:** dados dois dispositivos online no mesmo grupo, quando um marca um item, então o outro mostra o novo estado em até dois segundos e um toast de cinco segundos com pessoa, ação e horário.
- **CA-08:** dado um dispositivo sem conexão com dados carregados, quando marca itens e reconecta, então as mudanças sinalizadas são sincronizadas sem perda silenciosa.
- **CA-09:** dada uma edição estrutural concorrente, quando a pessoa tenta salvar uma versão antiga, então o app preserva sua entrada e pede revisão da versão atualizada.
- **CA-10:** dada uma sessão com item pendente, quando a pessoa tenta concluí-la, então “Pronto para comer” permanece indisponível.
- **CA-11:** dada uma sessão com todos os itens concluídos, quando uma pessoa confirma “Pronto para comer”, então a sessão fica somente leitura e registra autoria e horário.
- **CA-12:** dada uma conta Free, quando atinge 10 receitas ou 5 imagens no mês, então novas gerações do tipo esgotado são bloqueadas no servidor.
- **CA-13:** dada uma conta Premium confirmada pelo Stripe, quando gera conteúdo, então os limites mensais aplicados são 50 receitas e 15 imagens.
- **CA-14:** dado um cancelamento Premium, quando chega o fim do período pago, então a conta volta ao plano Free; retorno do Checkout sem pagamento não ativa Premium.
- **CA-15:** dada uma falha externa, quando a operação termina com erro, então o app preserva entradas, não confirma sucesso e oferece recuperação aplicável.
- **CA-16:** dada uma pessoa que exclui a conta sem possuir grupos, então login e perfil são removidos, a assinatura é cancelada e a autoria compartilhada fica anonimizada.
- **CA-17:** dada qualquer tela interativa, quando usada somente por teclado e leitor de tela, então ações, foco, erros e mudanças de estado permanecem identificáveis.

## 14. Não escopo

- Catálogo público de receitas.
- Comentários, avaliações, seguidores ou perfis sociais.
- Planejamento de refeições ou calendário.
- Lista de compras combinando várias receitas.
- Cálculo nutricional ou informações de alérgenos.
- Comandos de voz.
- Notificações push ou por e-mail.
- Aplicativos nativos para Android ou iOS.
- Idiomas além de português do Brasil.
- Painel administrativo no app.
- Cupons, teste grátis, plano anual ou múltiplos planos pagos.
- Reembolso automático no app.
- Transferência de receita entre grupos.
- Edição estrutural, IA, imagens, convites ou pagamentos sem conexão.

## 15. Decisões e motivos

| Decisão                | Escolha                                           | Motivo                                                      | Alternativa descartada                                                    |
| ---------------------- | ------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| Identidade             | Login Google                                      | Reduz atrito e identifica ações colaborativas               | Link público sem login, por não proteger identidade e dados               |
| Unidade de colaboração | Grupo privado                                     | Limita acesso e reúne participantes recorrentes             | Receita pública, por fugir do problema aprovado                           |
| Histórico              | Receita reutilizável com sessões                  | Preserva cada preparo e permite repetir a receita           | Checklist direto na receita, por apagar o progresso anterior              |
| Atualização            | Firestore em tempo real                           | Sincroniza dispositivos e oferece suporte offline parcial   | Armazenamento apenas local, por não permitir colaboração remota           |
| IA                     | Gemini para receita e imagem                      | Reduz o trabalho inicial e atende a geração aprovada        | Criação somente manual, por entregar menos valor                          |
| Proteção da IA         | Cloud Function, App Check e Secret Manager        | Garante cotas por plano e mantém segredos fora do navegador | Chamada direta do cliente, por permitir contornar cotas mensais           |
| Monetização            | Premium individual de R$ 4,90/mês                 | Relaciona custo de IA a quem gera conteúdo                  | Premium por grupo, por dificultar autoria e controle de cota              |
| Pagamento              | Stripe Checkout e Portal por extensão gerenciada  | Evita manipular cartões e reduz backend próprio             | Checkout somente no cliente, por não suportar segredos e webhooks seguros |
| Distribuição           | PWA no Firebase Hosting                           | Atende celular e desktop com uma base web                   | Apps nativos, por ampliar o escopo inicial                                |
| Offline                | Consulta e checklists com sincronização posterior | Mantém o preparo durante falhas curtas de rede              | Operação integral offline, incompatível com IA, convites e pagamentos     |

## 16. Decisões em aberto

Nenhuma.
