# Roadmap da Consertiva Web

O projeto parte do `pizza-shop`, um projeto de escola com React, shadcn e TanStack Query, e o adapta para a Consertiva.

## Como usar este documento

- Cada etapa é commitada direto na `dev`, sem PR. A `main` guarda só o que está em produção: a cada deploy, ela avança até a `dev` (`git merge --ff-only dev`), e o `npm run deploy` sai dela. Até 2026-12-14, cada etapa teve uma branch curta e um PR, que as tabelas citam; de 2026-12-14 a 2026-12-16, os commits foram direto na `main`.
- O commit de cada etapa atualiza este arquivo: o status, o commit e as decisões tomadas.
- O que depende da API fica em "Mudanças na API". Cada mudança vira um commit no `consertiva-api`, feito antes da etapa que precisa dela.

## Etapas

| # | Entrega | Status |
|---|---|---|
| F0 | Base do projeto: Vite, Tailwind, shadcn, React Router, testes, lint, variáveis de ambiente, layouts e a loja descoberta pelo subdomínio | Feito (primeiro commit) |
| F1 | Cadastro da loja, login pelo subdomínio, renovação automática do token, sair e menu com o usuário e a loja | Feito ([PR #1](https://github.com/rafaelkremser/consertiva-web/pull/1)) |
| F2 | Clientes e aparelhos: lista com busca, cadastro, edição e exclusão conforme o papel | Feito ([PR #3](https://github.com/rafaelkremser/consertiva-web/pull/3)) |
| F3 | Ordens de serviço: lista com filtros, abertura, detalhes, status, itens, histórico, edição e técnico | Feito ([PR #4](https://github.com/rafaelkremser/consertiva-web/pull/4)) |
| F3.1 | Aviso ao cliente: marca e filtro na lista, registrar aviso na OS, atalho de WhatsApp com mensagem pronta | Feito (junto do F3, no [PR #4](https://github.com/rafaelkremser/consertiva-web/pull/4)) |
| F4 | Equipe: listar e criar usuários | Feito ([PR #5](https://github.com/rafaelkremser/consertiva-web/pull/5)) |
| F4.1 | Equipe: desativar, reativar e mudar o papel | Feito ([PR #10](https://github.com/rafaelkremser/consertiva-web/pull/10)) |
| F4.2 | Trocar a própria senha | Feito ([PR #11](https://github.com/rafaelkremser/consertiva-web/pull/11)) |
| F5 | Dashboard | Feito ([PR #6](https://github.com/rafaelkremser/consertiva-web/pull/6)) |
| F5.1 | Métricas por técnico e tempo em cada etapa, só para dono e administrador | Feito ([PR #7](https://github.com/rafaelkremser/consertiva-web/pull/7)) |
| F6 | Testes de ponta a ponta (Playwright) contra a API e um banco reais | Feito ([PR #8](https://github.com/rafaelkremser/consertiva-web/pull/8)) |
| F7 | Deploy: hospedagem da API e do front, domínio, e o checklist do primeiro deploy da API | Feito em 2026-12-16: no ar, com o front no Cloudflare e a API no Fly, em Ashburn, na Virgínia (arquivos do deploy no [PR #9](https://github.com/rafaelkremser/consertiva-web/pull/9) e no [consertiva-api #22](https://github.com/rafaelkremser/consertiva-api/pull/22)) |
| F8 | Loja demo para recrutadores: entrada com as três contas, aviso fixo e um tour guiado para cada papel | Feito ([PR #14](https://github.com/rafaelkremser/consertiva-web/pull/14)) |
| F9 | Máscara nos campos de telefone: os dois do cliente e o da loja no cadastro | Feito em 2026-12-15 |
| F10 | Cor da marca: o violeta nos botões, no menu, no logo e no gráfico; a moldura em volta do painel; o ponto antes dos títulos | Feito em 2026-12-16 |
| F11 | Máscara nos campos de dinheiro, como nos apps de banco: o orçamento, o valor final e o desconto da OS, e o valor unitário do item | Feito em 2026-12-16 |
| F12 | Textos em tom formal nas telas, no tour e na mensagem ao cliente; o tema claro como padrão | Feito em 2026-12-16 |
| F13 | CI no GitHub Actions: lint, formatação, testes de unidade, tipos, build e `npm audit`, com o selo no README | Feito em 2026-12-17 |

### F0: base do projeto

- **Loja pelo endereço:** `getTenantSlug` (`src/lib/tenant.ts`) lê a loja do subdomínio, e o domínio vem de `VITE_APP_HOST`. O próprio domínio e o `www` são o site público, e mais de um nível de subdomínio é ignorado.
- **Duas árvores de rotas** (`src/routes.tsx`):
  - o site público, no domínio, com o cadastro;
  - a loja, no subdomínio, com o login e o painel.
- **Tema claro, escuro ou do sistema,** salvo no navegador.
- **Páginas 404 e de erro.**
- **Cadastro, login e início só com o título.** Os formulários entram no F1.

### F1: cadastro, login e sessão

- **Site público** (`localhost:5173`):
  - **cadastro da loja:** sugere o endereço a partir do nome, até a pessoa editar, mostra onde a loja vai abrir e confere as regras do endereço antes de enviar. As regras são as mesmas da API, copiadas em `src/lib/slug.ts`. Depois do cadastro, leva ao login da loja nova;
  - **acesso à loja:** pede o endereço e leva ao subdomínio dela.
- **Login da loja** (`loja.localhost:5173/sign-in`): envia o slug do endereço junto com o e-mail e a senha. Avisa quando o e-mail ou a senha estão errados e quando o limite de tentativas estoura.
- **Sessão** (`src/lib/session.ts` e `src/lib/axios.ts`):
  - o token de acesso fica só na memória;
  - o de renovação fica no `localStorage`, separado por subdomínio;
  - depois de uma recarga, o primeiro pedido renova o token antes de sair;
  - um 401 renova o token e repete o pedido uma vez só;
  - pedidos que falham juntos dividem uma única renovação;
  - se a API recusa a renovação, a sessão termina e o painel volta ao login. Se a falha for outra, como a API fora do ar, a sessão continua;
  - sair numa aba sai nas outras abas da mesma loja.
- **Loja aguardando aprovação:** se a API devolve a loja inativa, o cadastro mostra "Cadastro recebido" em vez de levar ao login. No login, a loja pendente recebe um aviso próprio, porque a API só responde 403 quando a senha está certa. Se a API estiver com `TENANT_AUTO_APPROVAL=true`, o cadastro leva direto ao login, como antes.
- **Painel:** sem sessão, manda para o login. O menu da conta mostra a loja, o usuário e o papel, e tem o "Sair".
- **Testado contra a API real,** num branch temporário do Neon: cadastro, senha errada, login, recarga com uma única renovação, sair, token de renovação recusado, acesso pelo site público e endereço repetido. Com a aprovação: "Cadastro recebido", aviso de loja pendente no login, liberação pelo comando da API e login depois de liberada.

### F2: clientes e aparelhos

- **Lista de clientes** (`/customers`): busca pelo nome e página na URL, então dá para voltar e compartilhar o link; "página X de Y" com o total que o A1 trouxe; num celular, a tabela mostra só nome e telefone.
- **Cadastro e edição de cliente** num diálogo: só nome e telefone são obrigatórios, e o telefone precisa do DDD. Depois do cadastro, a tela vai para a página do cliente, onde se cadastra o aparelho.
- **Página do cliente** (`/customers/:id`): dados, endereço montado num texto só, e a lista de aparelhos com cadastro, edição e exclusão.
- **Exclusão** com confirmação, só para dono e administrador (o botão nem aparece para técnico e atendente). Cliente ou aparelho com OS não pode ser excluído, e a tela explica o motivo; excluir um cliente leva os aparelhos dele junto (A6).
- **Cabeçalho:** link "Clientes", que continua marcado nas páginas de dentro; num celular, os links mostram só o ícone.
- **Testado contra a API real,** num branch temporário do Neon, com 24 clientes: duas páginas, busca, cadastro com validação do DDD, aparelho com tipo, edição, exclusão de aparelho e de cliente, e os dois 409.

### F3: ordens de serviço

- **Lista** (`/service-orders`, onde o painel abre): número, cliente com telefone, aparelho, status com cor, técnico, entrada e previsão; filtros por número, status e técnico na URL; prioridade alta e urgente em destaque.
- **Nova OS** (`/service-orders/new`): busca o cliente pelo nome enquanto digita, escolhe o aparelho (ou cadastra um ali mesmo, que já vem escolhido), descreve o problema, prioridade, previsão e observação interna. Da página do cliente, ele já vem escolhido; da linha de um aparelho, o aparelho também.
- **Página da OS** (`/service-orders/:id`): resumo (cliente, aparelho, técnico, prazos, garantia, valores), problema, diagnóstico e solução, peças e serviços com total, e histórico com quem fez cada mudança.
- **Ações, conforme o papel:** mudar status (todos, com o próximo passo sugerido e uma observação que vai para o histórico), editar e lançar itens (dono, administrador e técnico), escolher o técnico (dono e administrador).
- **Página do cliente** ganhou as OS dele e o botão "Abrir OS".
- **Telas do painel carregam sob demanda;** a de login não baixa o código das OS.
- **Testado contra a API real,** com a loja demo: filtros, item com valor "35,50", mudança de status com observação, edição com valores e data, remoção de item, nova OS com aparelho cadastrado na hora, técnico, atalhos da página do cliente e a atendente vendo só "Mudar status".
- **Encontrados no teste e corrigidos:**
  - cadastrar um aparelho dentro da Nova OS também enviava o formulário da OS: o React leva o envio de um formulário dentro de um diálogo até os formulários em volta, mesmo pelo portal. Com o problema preenchido, a OS seria aberta sem querer. O diálogo saiu de dentro do formulário, e um teste cobre o caso;
  - o rodapé dos itens somava "itens − desconto", mas a API calcula o total sobre o valor final, ou o orçamento, quando existem. Agora o rodapé mostra qual valor vale.

### F3.1: aviso ao cliente

- **Quem precisa de aviso:** OS "Aguardando aprovação" ou "Pronta" que ainda não teve aviso registrado. Mudar o status apaga o aviso, então cada etapa pede o seu (A9).
- **Lista:** a marca "Avisar cliente" embaixo do status e o botão "Precisa avisar", que filtra na hora, sem passar pelo "Filtrar", e fica na URL como os outros filtros. "Limpar" desliga também.
- **Página da OS:**
  - um destaque diz o que falta ("Pronta: falta avisar o cliente para retirar" ou "Orçamento pronto: falta avisar o cliente para aprovar");
  - "Abrir WhatsApp" abre a conversa com o cliente e a mensagem já escrita, com o nome, a loja, o aparelho, o número da OS e o valor. A mensagem muda para pronta ou orçamento. O número ganha o 55 do Brasil, e o botão some se o telefone não servir;
  - o diálogo "Registrar aviso" pede o canal (WhatsApp, ligação, SMS, e-mail, pessoalmente) e uma observação opcional. Abrir o WhatsApp já deixa esse diálogo aberto, esperando a volta;
  - o resumo ganhou a linha "Aviso ao cliente" ("Ainda não avisado" ou "Avisado em ..."), e o histórico mostra o aviso com a observação embaixo;
  - "Registrar aviso" fica no cabeçalho, para todos os papéis, quando não há destaque: serve para anotar outros contatos, como um atraso.
- **Testado contra a API real,** com a loja demo e a atendente: três OS marcadas, o filtro deixando só elas, a mensagem montada com os dados da OS nº 7, aviso por ligação com observação, a OS saindo da lista e o histórico com o aviso. A OS nº 3 mostrou o texto e a mensagem de orçamento. Os dois temas foram conferidos.

### F4: equipe

- **Página da equipe** (`/team`, link "Equipe" no cabeçalho): nome, e-mail, papel e desde quando está na loja. Todos os papéis veem; quem está olhando aparece com "(você)", e quem foi desativado, com "Inativo". Num celular, o e-mail vai para baixo do nome.
- **Novo usuário,** só para dono e administrador: nome, e-mail, senha (mínimo de 8 caracteres desde o A18, antes 6, com botão para mostrar) e papel. O dono dá administrador, técnico ou atendente; o administrador, só técnico ou atendente, como na API. Ninguém cria outro dono. E-mail repetido na loja aparece no próprio campo.
- **Depois de cadastrar,** o diálogo mostra o endereço de login da loja, o e-mail e o papel, com o botão "Copiar acesso" (endereço e e-mail; a senha fica de fora). A lista e os técnicos das OS já trazem a pessoa nova.
- **Testado contra a API real,** num branch temporário do Neon e pelo front da 5173: a lista da loja demo, senha curta barrada antes de enviar, o dono criando uma administradora, e-mail repetido, login da pessoa nova com a senha definida e as opções dela limitadas a técnico e atendente.
- **Encontrado no teste e corrigido:** os diálogos guardavam o que tinham na memória entre uma abertura e outra, porque o componente continuava montado com o diálogo fechado. Reabrir o "Novo usuário" mostrava o resumo do anterior, e o mesmo valia para os diálogos do F2 e do F3:
  - mudar o status de novo trazia a observação anterior e a sugestão antiga, que a tela recusava como "status igual ao atual";
  - o registro de aviso trazia o canal e a observação anteriores;
  - um aparelho ou um item novo vinha com os dados do último.

  Agora o estado de cada diálogo fica dentro do `DialogContent`, que só existe com o diálogo aberto. Cada abertura começa do zero, e os diálogos de edição mostram os dados atuais. Dois testes cobrem o caso.

### F4.1: desativar e mudar o papel

- **Um menu em cada linha da equipe,** para dono e administrador, com "Mudar papel" e "Desativar acesso" (ou "Reativar acesso", para quem está inativo). Ele só aparece em quem a pessoa pode alterar, com a mesma regra da API:
  - o dono altera administradores, técnicos e atendentes;
  - o administrador, só técnicos e atendentes;
  - ninguém altera o dono nem a si mesmo.
- **Mudar papel:** um diálogo com os papéis que a pessoa pode dar. Avisa que o papel novo vale em até 15 minutos, quando a loja da pessoa renovar o acesso.
- **Desativar pede confirmação,** que explica que a pessoa não entra mais, que quem já estiver com a loja aberta sai em até 15 minutos, e que as OS e o histórico continuam. Se a API recusar, o diálogo fica aberto com o erro. Reativar é direto, sem confirmação.
- **A lista e os técnicos das OS atualizam na hora:** quem foi desativado some da escolha de técnico.
- **Testado contra a API real,** com a loja demo num banco temporário:
  - o dono trocou o papel do Carlos para atendente;
  - desativou a Ana, e o login dela passou a ser recusado (401);
  - reativou a Ana;
  - a tela foi conferida no celular.
- **Encontrado no teste e corrigido:** no celular, a coluna nova deixava a tabela 8 px mais larga que o cartão; a coluna "Papel" perdeu a largura fixa abaixo de 640 px. No menu, os itens quebravam em duas linhas; ele ficou mais largo.

### F4.2: trocar a própria senha

- **"Trocar senha" no menu da conta,** para todos os papéis: senha atual, nova senha (mínimo de 8 caracteres desde o A18, antes 6) e a repetição da nova, conferida antes de enviar. O diálogo avisa que quem estiver com a loja aberta em outro aparelho continua conectado até a sessão vencer.
- **Senha atual errada aparece no próprio campo,** e a sessão continua: a API responde 403, e não 401, que o front entenderia como token vencido.
- **Quem esqueceu a senha** pede à equipe da Consertiva, que gera uma temporária por comando na API (`users:reset-password`). A pessoa entra com ela e troca por aqui.
- **Testado contra a API real,** com a loja demo num banco temporário:
  - senha atual errada recusada no campo;
  - depois da troca, a antiga recusada e a nova aceita;
  - a senha temporária do comando de redefinir funcionando.

### F5: dashboard

- **Início** (`/`, onde o painel abre agora, com link "Início" no cabeçalho):
  - para todos: em andamento (com as atrasadas em destaque), prontas para retirada e esperando aviso, com atalhos para as listas;
  - "OS na loja": quantas há em cada status, de "Aberta" a "Pronta", e cada linha abre a lista com aquele status;
  - só para dono e administrador: faturamento e entregas do mês, comparados com o mesmo trecho do mês anterior ("+272% sobre o mesmo período de setembro"), e o faturamento dia a dia dos últimos 30 dias.
- **Gráfico feito à mão,** sem biblioteca: uma barra por dia, valor e entregas ao passar o mouse ou focar pelo teclado (as setas andam entre os dias, e o gráfico é uma parada só de Tab), escala com três valores e a tabela "Ver os números" com tudo. O azul das barras foi conferido contra o fundo dos dois temas.
- **Cabeçalho:** com quatro links, os nomes só aparecem a partir de 1024 px; abaixo disso, só os ícones. Em 640–1023 px os nomes quebravam linha ou empurravam o menu da loja.
- **Testado contra a API real,** pelo front da 5173, com entregas espalhadas num branch temporário: os números bateram com a conta feita à mão, a dica do gráfico, a tabela, os dois temas, celular, tablet e o técnico vendo só a operação (sem nem pedir o faturamento).
- **Corrigido em 2026-11-09, a pedido do dono do projeto:** em telas a partir de 1024 px, abrir "Ver os números" esticava os cartões de faturamento e entregas até a altura da tabela (de 171 para 624 px cada). Agora, com a tabela aberta, eles ficam no tamanho natural; com ela fechada, continuam acompanhando a altura do gráfico.

### F5.1: por técnico e por etapa

Pedido do dono do projeto em 2026-10-30. Tudo só para dono e administrador: o técnico não vê nem os próprios números.

- **Por técnico:** uma tabela no Início com em andamento e atrasadas agora, e concluídas, entregues e faturamento no mês; o nome abre a lista de OS do técnico. As OS sem ninguém aparecem na linha "Sem técnico". Tabela, e não gráfico, porque são vários números por pessoa, em escalas diferentes; no celular, ela rola de lado dentro do cartão.
- **Concluídas e entregues são coisas diferentes:** "concluída" (ficou pronta no mês) mede o trabalho do técnico; "entregue" depende de o cliente vir buscar.
- **Tempo em cada etapa,** ao lado de "OS na loja": quanto as OS costumam ficar em cada status (a mediana dos últimos 90 dias), para a loja toda, com quantas OS entraram na conta. A barra mais longa mostra onde o trabalho trava. Não há tempo por técnico: mistura o que não depende dele (peça, aprovação do cliente, conserto difícil) e viraria ranking.
- **Testado contra a API real,** num branch temporário com técnicos atribuídos e um histórico de status montado à mão: a tabela e os tempos bateram com a conta, nas larguras de celular, tablet e computador, e o técnico vê só a parte operacional, sem nem pedir as rotas novas.

### F6: testes de ponta a ponta

- **`npm run test:e2e`:**
  - compila a API da pasta ao lado;
  - cria um branch temporário do Neon a partir do `dev` e aplica nele as migrations;
  - sobe a API na porta 3335 e o front na 5175 e roda o Playwright no Chromium;
  - apaga o branch no fim. Se o script parar no meio, o branch expira em duas horas.

  Não toca no `dev` nem nas portas do `npm run dev`. Como usar está no README.
- **O que os testes cobrem** (7 testes em uns 40 segundos; a rodada inteira, com a compilação da API e o banco, leva uns 2 minutos):
  - **cadastro e login:** cadastro da loja no site público, com o endereço sugerido pelo nome; login no subdomínio; a sessão voltando depois de recarregar; o "Sair";
  - **o que o login recusa:** endereço já em uso, senha errada, e a conta de uma loja tentando entrar em outra;
  - **a OS completa, com o dono:**
    - cliente, aparelho, abertura, técnico e item;
    - "Pronta", aviso ao cliente e "Entregue";
    - no Início, a linha do técnico com a entrega e o faturamento;
  - **os papéis:**
    - o técnico trabalha na OS sem ver o faturamento nem criar usuários;
    - a atendente só muda o status e registra avisos;
    - o dono cria um técnico, que entra em seguida.
- **Os testes dividem uma loja.** Ela é criada pela API no começo da rodada, e cada teste cria os próprios clientes e técnicos, com nomes e telefones únicos. O que não é assunto do teste entra pela API, como no `seed:dev`: a loja, a equipe, uma OS para o técnico abrir.
- **Cada pessoa faz login uma vez por rodada,** pela API, e o teste já começa com o token de renovação no navegador. A API aceita só 10 logins por minuto do mesmo IP, por isso os testes rodam um de cada vez.
- **Encontrado no teste e corrigido:** o aviso "No `HydrateFallback` element provided" do React Router saía em toda tela do painel. O `hydrateFallbackElement: null` das rotas não conta como fallback; agora é um componente que não mostra nada, com o mesmo efeito na tela.

### F7: deploy

- **Feito pelo dono do projeto:** registrou o domínio `consertiva.com.br` e criou a conta no Cloudflare. Os servidores de DNS já são os do Cloudflare (em 2026-10-31, esperando o registro.br concluir a troca).
- **Front no Cloudflare Workers,** só com os arquivos do build (`wrangler.jsonc`):
  - o domínio principal é o site público;
  - a rota `*.consertiva.com.br/*` serve todas as lojas;
  - qualquer caminho que não é arquivo recebe o app, porque quem cuida das rotas é o React Router.
  - Publica com `npm run deploy`, que gera o build com o `.env.production` (API em `https://api.consertiva.com.br`).
- **Cabeçalhos de segurança** em `public/_headers`: `nosniff`, sem iframes, `Referrer-Policy` e `Permissions-Policy`. A política de conteúdo (CSP) só avisou no primeiro deploy e passou a bloquear no mesmo dia, depois de conferida.
- **Encontrado ao preparar e corrigido:** o zod compila os esquemas com `new Function`, que a CSP não permite. Agora todo arquivo pega o `z` de `src/lib/zod.ts`, que desliga isso antes de qualquer esquema existir, e o lint recusa importar o `zod` direto. Ligar a opção só no `main.tsx` não bastava: o build junta o zod e os primeiros esquemas num pedaço que roda antes.
- **Testado localmente,** com o build de produção servido pelo `wrangler dev`:
  - os caminhos das telas abrem o app;
  - os cabeçalhos saem em todas as respostas;
  - a validação do cadastro funciona;
  - a CSP não acusa nada.
- **A API (Dockerfile, `fly.toml`, segredos) e o passo a passo** estão no `consertiva-api` (`docs/deploy.md`). O ensaio contra uma cópia do banco de produção passou.
- **No ar em 2026-12-16:**
  - `consertiva.com.br`, as lojas pelo subdomínio e `demo.consertiva.com.br` abrem, com os cabeçalhos de segurança, e o `http://` leva ao `https://`;
  - as três contas da demo entram, e o tour de cada uma abre sozinho;
  - a API responde em `api.consertiva.com.br`, com o certificado emitido pelo Fly. Ela ficou em Ashburn, na Virgínia, e não em São Paulo, porque o Fly deixou de aceitar máquinas lá; o motivo está nas decisões do `consertiva-api`.
  - A CSP só acusou o script do Web Analytics que o Cloudflare põe nas páginas (`static.cloudflareinsights.com`). O dono do projeto quis manter as estatísticas de visita, então a CSP libera esse script e passou a bloquear todo o resto. Aqui o script manda a visita para `/cdn-cgi/rum`, no próprio site; a CSP também libera `cloudflareinsights.com`, o endereço que o Cloudflare indica para ele.

### F8: loja demo para recrutadores

Pedido do dono do projeto em 2026-12-14: deixar a Consertiva no ar para recrutadores testarem sem instalar nada. A loja `demo` fica no mesmo deploy das lojas de verdade, e a API a recria todo dia às 4h (A14).

- **A demo é a loja `demo`,** reconhecida pelo endereço, sem variável de build. As outras lojas não mudam em nada.
- **Entrada:** no lugar do login, três cartões (dono, técnico e atendente), cada um com o nome, o que o papel faz e o e-mail. Um clique entra com a senha pública, `consertiva-demo`, que a página também mostra. O cadastro e o "Acessar sua loja" do site público levam até ela.
- **Aviso fixo no topo:** "Ambiente de demonstração. Os dados são fictícios e são recriados todo dia às 4h. Não use dados reais.", com os botões **Tour** e **Ver o código**.
- **Escondido na demo,** como a API também recusa: o "Trocar senha", o menu de papel e de desativação das três contas, e o "Abrir WhatsApp", que abriria conversa com números fictícios.
- **Tour com balões,** em `src/demo/tour/`:
  - **um roteiro por papel:** dono em 13 passos, técnico em 7, atendente em 9. O último passo de cada um entra com o papel seguinte, e o tour dele começa;
  - **atravessa as telas:** cada passo diz a página, ou como achá-la pelos dados do dia (a primeira OS "Pronta", a última aberta), e o alvo, marcado com `data-tour`. O tour leva até a página, espera o alvo aparecer por até 6 segundos e, se não aparecer, mostra um texto alternativo;
  - **o visitante faz de verdade:** o passo que pede uma ação só avança quando ela dá certo, pelo `MutationCache` do TanStack Query. As mutações do roteiro têm `mutationKey`, em `src/lib/mutation-keys.ts`. Outros passos avançam pelo "Próximo" ou quando o visitante abre a página pedida;
  - **não atrapalha:** o balão não é modal e o resto da página continua clicável. Ele some enquanto um diálogo ou menu está aberto, desce para o canto quando o alvo é mais alto que a tela (um formulário no celular) ou some da página, e o "Pular" ou o "X" estão sempre à mão;
  - **começa sozinho** na primeira entrada de cada papel e volta pelo botão **Tour**. O passo atual fica no `sessionStorage`, e os papéis já vistos, no `localStorage`.
- **Testes:**
  - Vitest: o motor do tour (espera, texto alternativo, avanço por ação e por página, diálogos, balão no canto, troca de papel), a loja guardada, e um teste que confere que todo alvo e toda `mutationKey` dos roteiros existem no código;
  - Playwright, com a demo recriada pelo comando da API antes de cada teste: a entrada, os três tours encadeados no computador, e o tour da atendente na largura de celular, sem nada passando da tela.
- **Testado à mão,** com a API e um branch temporário: os três tours do começo ao fim, no computador e no celular, no tema escuro.
- **Encontrado no teste e corrigido:**
  - o realce em volta do alvo não aparecia: a sombra escrita no `style` apagava o contorno, e o escurecimento de 40% some no tema escuro. Agora o contorno é um `outline`, e o escurecimento é maior no tema escuro;
  - depois de salvar, a tela às vezes abre outra página (a OS nova abre a própria OS), e o passo seguinte ia para a página dele antes disso, ficando para trás. O tour agora espera um instante antes de seguir;
  - no celular, o botão da conta no cabeçalho não encolhia e passava da tela com nomes de loja compridos, como "Loja Demonstração". Agora ele encolhe e corta o nome.
- **README e licença (2026-12-16):**
  - o `README.md`, em português, e o `README.en.md` apresentam o projeto, as contas da demo, o que a loja faz, as telas e como o front é feito;
  - as imagens ficam em `docs/images/`: o GIF do começo do tour do dono e quatro telas (Início, lista, uma OS e a mesma OS no celular), cada uma no tema claro e no escuro;
  - as capturas saíram da demo local, recriada antes de cada rodada, por um script do Playwright que segue o tour;
  - o `LICENSE` diz "todos os direitos reservados", em português e em inglês, e o `package.json` ganhou `"license": "UNLICENSED"`.

### F9: máscara de telefone

Pedido do dono do projeto em 2026-12-15. Os três campos de telefone formatam o número enquanto ele é digitado: o telefone e o outro telefone do cliente, e o da loja no cadastro. O campo fica em `src/components/phone-input.tsx`, e a regra, em `src/lib/phone.ts`.

- **O hífen fica no lugar desde o começo:**
  - o número que começa com 9 depois do DDD é celular, "(11) 98765-4321";
  - os outros são fixos, "(11) 3456-7890".
- **O cursor não se perde:** digitando ou apagando no meio do número, ele continua depois dos mesmos dígitos. O Backspace e o Delete num parêntese ou num hífen apagam o dígito ao lado, em vez de parar no separador.
- **Até 11 dígitos:** o que passa disso fica de fora, e um número completo não muda.
- **Colar funciona,** com ou sem pontuação. O "+55" sai do número colado ou preenchido pelo navegador. Digitado, o 55 é o DDD.
- **No celular abre o teclado de telefone.** Nos campos do cliente, o navegador não sugere o telefone de quem está usando.
- **A validação ficou mais justa:**
  - o celular precisa de 11 dígitos e o fixo de 10, então "(11) 98765-432" pede o número completo;
  - o telefone da loja, que é opcional, passa a ser conferido e enviado só com os números, como o do cliente.
- **Testes:**
  - Vitest: a regra (digitar, apagar, colar, o limite e o cursor);
  - Vitest: o campo com o react-hook-form;
  - Vitest: as mensagens no cadastro do cliente e da loja.
- **Testado à mão no Chromium:**
  - digitar dígito por dígito, e o 12º dígito, que não entra;
  - o Backspace depois do hífen e o Delete antes do parêntese;
  - um número com "+55" inserido de uma vez, como faz o preenchimento automático.

### F10: cor da marca e moldura

Pedido do dono do projeto em 2026-12-16, depois de ver um layout no Dribbble: dar ao painel uma identidade visual. Uma prévia comparou o atual com azul, laranja e violeta, aplicados só no navegador, e ele escolheu o violeta, com a moldura e os pontos.

- **O violeta é o `--primary`** (`src/index.css`), então entra sozinho em tudo que já usava a cor principal:
  - os botões principais, do painel e do site público;
  - o anel de foco;
  - o contorno do tour;
  - o aparelho escolhido na Nova OS.
- **Os tons, conferidos pelo contraste:**
  - no tema claro, `#7c3aed`, com texto quase branco no botão (5,5:1) e 5,7:1 sobre o fundo branco;
  - no escuro, `#a78bfa`, com texto escuro (6,6:1) e 7,3:1 sobre o fundo, como o cinza claro que ele substitui;
  - o laranja ficou de fora porque se confunde com os alertas ("Aguardando peças", "Avisar cliente" e a faixa da demo), e o azul porque mudava pouco e se confundia com "Em reparo".
- **O item atual do menu** fica em violeta, sobre um fundo violeta a 10% (4,9:1 no claro, 6,5:1 no escuro). O logo, no cabeçalho e na tela de entrada, e o favicon também ficaram violeta; o favicon antes era quase preto e sumia nas abas escuras.
- **O gráfico do Início** usa o mesmo violeta (`#7c3aed` no claro, `#8b5cf6` no escuro), conferido com o script da skill dataviz nos dois temas.
- **A moldura:** em telas a partir de 640 px, o painel fica num cartão de cantos arredondados sobre um fundo cinza (`--frame`). No escuro, o fundo é mais escuro que o painel, com a borda. No celular, o conteúdo continua ocupando a largura toda.
- **O ponto antes dos títulos** é o utilitário `title-dot`, nos títulos dos cartões do Início e nas seções do cliente e da OS. Os passos numerados da Nova OS e o balão do tour ficam sem.
- **Testes:**
  - Vitest, tipos, oxlint e os 10 do Playwright passam;
  - o teste dos três tours falhou uma vez numa corrida antiga: a lista mantém as linhas anteriores enquanto busca a filtrada (`keepPreviousData`), e o teste clicava na primeira linha antes do filtro chegar. Agora ele espera a primeira linha mostrar "Avisar cliente".
- **Conferido à mão** no painel do navegador, no tema claro e no escuro, e no celular, sem nada passando da tela.
- **As telas e o GIF dos READMEs** foram refeitos com o violeta, nos dois repositórios, a partir de uma cópia limpa do commit e com a demo recriada antes de cada captura.

### F11: máscara de dinheiro

Pedido do dono do projeto em 2026-12-16: os campos de valor como nos apps de banco, com o número entrando da direita para a esquerda. É o padrão conhecido como "caixa eletrônico". A regra fica em `src/lib/money.ts` e o campo em `src/components/money-input.tsx`, no mesmo jeito da máscara de telefone (F9): sem biblioteca e sem controlar o campo, então o `register` do react-hook-form continua igual.

- **Os quatro campos:** o orçamento, o valor final e o desconto, na edição da OS, e o valor unitário, no item.
- **Cada dígito entra como centavo** e empurra os outros para a esquerda: 1, 5, 0, 0, 0 mostra "150,00". Digitar "150,00" inteiro também dá 150,00, porque a vírgula é ignorada.
- **O Backspace tira o último dígito.** Apagar tudo esvazia o campo; o orçamento e o valor final vazios continuam sem valor.
- **Um zero digitado é R$ 0,00,** para um valor final zero, como num conserto na garantia.
- **O cursor fica sempre no fim,** onde entra o próximo dígito, mesmo com um clique no meio. Uma seleção continua valendo, então selecionar tudo e digitar troca o valor.
- **Colar troca o valor** e lê do jeito que a pessoa escreveu: "R$ 1.234,56", "1234.5" e "1,234.56". Um número sem centavos, como "150" ou "1.500", é lido em reais. Um texto sem dígitos não muda nada.
- **Até R$ 99.999.999,99,** o que cabe nas colunas `Decimal(10, 2)` do banco. O dígito além disso fica de fora.
- **O "R$" aparece dentro do campo,** à esquerda, e saiu dos rótulos. No celular, abre o teclado só de números (`inputmode="numeric"`), sem vírgula, porque ela não faz falta.
- **O form recebe o texto formatado** ("1.234,56"), que o `parseMoney` já lia. Com o campo vazio, o valor unitário avisa "Informe o valor.".
- **O total do item** (quantidade × valor unitário) também precisa caber no limite. O diálogo avisa "O total do item passa de R$ 99.999.999,99." antes de enviar, e a API recusa do mesmo jeito (A17). A quantidade ganhou o teto da coluna `Int`.
- **Testes:**
  - Vitest: a regra (digitar, apagar, o zero, o limite e colar);
  - Vitest: o campo com o react-hook-form, inclusive o clique no meio e a seleção;
  - Vitest: o diálogo do item, que não envia um total acima do limite e envia um no limite exato;
  - mutação: as oito regras quebradas uma a uma, todas pegas pelos testes;
  - os 10 do Playwright passam sem mudança, porque o `fill('350,00')` continua dando R$ 350,00.
- **Testado à mão no Chromium:** digitar, o Backspace, o clique no meio, selecionar tudo e digitar, o zero no valor final salvo como 0 pela API, o aviso do valor unitário vazio, e o campo no celular.

### F12: tom formal e tema claro

Pedido do dono do projeto em 2026-12-16: textos mais formais e sérios, sem frases como "pode mexer à vontade", e o tema claro como padrão.

- **Os textos foram revistos** em todas as telas, nos avisos, no tour e na mensagem ao cliente:
  - "alterar" no lugar de "mexer" e de "trocar" (o menu tem "Alterar senha");
  - "aguardando aviso" no lugar de "esperando aviso", e o filtro "Precisa avisar" passou a "Aviso pendente";
  - "Tente novamente" no lugar de "Tente de novo", e nenhuma exclamação: "Ops! Algo deu errado..." passou a "Ocorreu um erro inesperado";
  - as frases de conversa ganharam a forma impessoal: "O número da OS sai sozinho" passou a "O número da OS é gerado automaticamente", e "Ninguém na equipe pega OS ainda" a "Ainda não há técnicos na equipe";
  - doze títulos do tour mudaram, como "O dinheiro da loja", que passou a "Resultados financeiros";
  - a mensagem ao cliente começa com "Olá, Maria. Esta é uma mensagem da Oficina Demo." e pergunta "Podemos prosseguir com o conserto?".
- **Os botões continuam com os nomes de antes** ("Mudar status", "Nova OS", "Avisar os clientes"): já eram neutros, e o tour aponta para eles.
- **O "Close" dos diálogos passou a "Fechar".** Era o nome, em inglês, que o leitor de tela lia no X do canto, herdado do shadcn. Com isso, o "Fechar" do novo usuário passou a "Concluir", para o diálogo não ter dois botões com o mesmo nome.
- **O tempo em cada etapa é a mediana** (a decisão da API de 2026-10-30), então a descrição diz "Duração mediana", e o README deixou de falar em tempo médio.
- **Os READMEs e os roadmaps** usam os mesmos termos, nos dois repositórios.
- **O tema claro é o padrão** para quem ainda não escolheu um, mesmo com o sistema no escuro. Quem escolhe "Escuro" ou "Sistema" no menu continua com a escolha, que fica guardada no navegador.
- **O balão do tour cabe na tela.** Com o texto mais longo, o balão do faturamento passou a 212 px de altura, e numa tela de 720 px não cabia nem abaixo nem acima dos cartões e do gráfico, que somam 358 px. O "Próximo" ficava fora da tela, e como o balão acompanha o alvo, rolar a página não o alcançava. Agora o tour rola até sobrar espaço para o balão de um dos lados (`src/demo/tour/balloon-room.ts`): centra o alvo quando dá, ou o sobe até caber o balão abaixo.
- **Testes:**
  - Vitest: o tema começa claro com o sistema no escuro, e a escolha guardada vale;
  - Vitest: o espaço do balão, com o caso dos cartões do faturamento numa tela de 720 px;
  - mutação: o tema voltando a seguir o sistema e as duas regras do espaço do balão, todas pegas pelos testes;
  - os testes que procuravam os textos antigos passaram aos novos;
  - Vitest (233), tipos, oxlint e os 10 do Playwright passam. O teste dos três tours travava no segundo balão antes da correção acima.
- **Conferido à mão** no painel do navegador, num branch temporário do Neon: a página clara com o sistema no escuro, a entrada da demo, o Início, a OS e o diálogo de aviso com os textos novos, e o balão do faturamento inteiro numa tela de 1280 × 720.
- **As telas e o GIF dos READMEs foram refeitos** com os textos novos, nos dois repositórios, com a demo recriada antes de cada tema. O GIF passou ao tema claro, o padrão. O texto da imagem do celular dizia "O Início", mas a imagem mostra a OS nº 21, e passou a dizer isso.

### F13: CI

O último passo do plano da demo para recrutadores, junto com o P2-7 da API.

- **Onde:** `.github/workflows/ci.yml`, a cada push na `dev` e na `main` e em cada PR, com o Node 24. Não usa segredos.
- **Passos:** `npm ci`, `npm run lint` (oxlint), `prettier --check .`, `vitest run`, `npm run build` (o `tsc -b` e o build do Vite) e `npm audit --audit-level=high`.
- **O `npm audit` olha tudo,** inclusive as ferramentas de desenvolvimento. Antes do CI, o `npm audit fix`, sem versão maior, zerou os 10 alertas (2 críticos, 3 altos, 5 moderados): subiram o Vite (8.3.5 para 8.4.4), o wrangler, a CLI do shadcn, o `ws` e o `cross-spawn`.
- **Os testes de ponta a ponta ficam fora,** porque precisam da API e de um branch do Neon (débito abaixo).
- **Dois arquivos foram formatados** (`playwright.config.ts` e `scripts/e2e.mjs`). Os nomes novos dos repositórios tinham deixado duas linhas mais longas que o Prettier aceita.
- **O selo do CI** fica no topo dos dois READMEs e mostra a `main`.
- **Testes:** Vitest, tipos, oxlint, build e os 10 do Playwright passam com as versões novas. Os passos do CI rodaram num clone limpo, sem `.env.local` e sem `node_modules`.

## Mudanças na API

| # | Mudança | Precisa para | Status |
|---|---|---|---|
| A1 | Total de registros nas listas de clientes, aparelhos e OS | F2: paginação com "página X de Y" | Feito ([consertiva-api #14](https://github.com/rafaelkremser/consertiva-api/pull/14)) |
| A2 | Lista de OS com o nome do cliente e a descrição do aparelho; hoje vêm só os IDs. Validar também o filtro de status, que hoje dá 500 com um valor desconhecido | F3: sem isso, a tabela faria uma chamada extra por linha | Feito ([consertiva-api #16](https://github.com/rafaelkremser/consertiva-api/pull/16)) |
| A3 | Rota para listar os usuários da loja | F3: escolher o técnico; F4: tela da equipe | Feito ([consertiva-api #18](https://github.com/rafaelkremser/consertiva-api/pull/18)) |
| A4 | Rotas de métricas: `GET /metrics/operations` (todos) e `GET /metrics/revenue` (dono e administrador) | F5 | Feito ([consertiva-api #20](https://github.com/rafaelkremser/consertiva-api/pull/20)) |
| A5 | Código de erro nas respostas, para o front não depender do texto da mensagem | Opcional: hoje o cadastro separa "endereço em uso" de "e-mail em uso" pelo texto do 409 | Pendente |
| A6 | Excluir cliente ou aparelho com OS responde 409, e não 500; excluir cliente sem OS leva os aparelhos junto | F2: sem isso, excluir quase qualquer cliente dava erro | Feito ([consertiva-api #15](https://github.com/rafaelkremser/consertiva-api/pull/15)) |
| A7 | Rota pública que diz se uma loja existe (`GET /tenants/:slug`, com o nome da loja; 404 se não existe), com limite de tentativas | Login e "Acessar sua loja" avisarem "Loja não encontrada" e o login mostrar o nome da loja. Adiado: não é prioridade agora | Pendente |
| A8 | Editar a OS não aceitar `technicianId`: hoje o técnico (que pode editar) consegue se atribuir por ali, sem passar pela rota de atribuição, que é só de dono e administrador, e sem registro no histórico | Fechar a brecha de papéis; o front já não envia esse campo | Feito ([consertiva-api #22](https://github.com/rafaelkremser/consertiva-api/pull/22)) |
| A10 | E-mail sem diferença entre maiúsculas e minúsculas: guardar em minúsculas no cadastro da loja, na criação de usuário e no login, convertendo os que já existem | Hoje "Ana@loja.com" e "ana@loja.com" são duas pessoas, e o login só entra com o e-mail escrito igual ao cadastro | Feito ([consertiva-api #27](https://github.com/rafaelkremser/consertiva-api/pull/27)); o front não muda, e o roadmap registrou no [PR #12](https://github.com/rafaelkremser/consertiva-web/pull/12) |
| A11 | Trocar a própria senha | Hoje a senha é a que o dono ou administrador definiu, e a pessoa não consegue trocá-la | Feito ([consertiva-api #26](https://github.com/rafaelkremser/consertiva-api/pull/26)); tela no F4.2 |
| A12 | Desativar um usuário e mudar o papel dele | Hoje não há como tirar alguém da loja; a tela da equipe já mostra "Inativo" | Feito ([consertiva-api #25](https://github.com/rafaelkremser/consertiva-api/pull/25)); tela no F4.1 |
| A13 | Métricas por técnico (`GET /metrics/technicians`) e tempo em cada etapa (`GET /metrics/stage-times`), só para dono e administrador | F5.1 | Feito ([consertiva-api #21](https://github.com/rafaelkremser/consertiva-api/pull/21)) |
| A14 | Loja demo: `demo` reservado, recriada todo dia às 4h pela própria API, as três contas travadas (senha, papel e desativação) e limites de gravação por IP | F8 | Feito na API, no commit [`ba9ec7d`](https://github.com/rafaelkremser/consertiva-api/commit/ba9ec7d), que entrou direto na `main`, sem PR; tela no F8 |
| A15 | Problema relatado da OS sem mínimo de caracteres, só sem ficar vazio, ao abrir e ao editar | Pedido do dono do projeto em 2026-12-15: "Não liga", o relato mais comum, tem 8 caracteres e era recusado pelo mínimo de 10. No front, a abertura e a edição da OS pedem só "Descreva o problema." | Feito na API, no commit [`ba09151`](https://github.com/rafaelkremser/consertiva-api/commit/ba09151); front no mesmo dia |
| A16 | OS pelo número que a loja vê (`GET /service-orders/number/:number`), procurada só entre as OS da loja | Pedido do dono do projeto em 2026-12-16: o endereço da tela da OS leva o número (`/service-orders/30`), e não o id. No front, a lista, o tour e a abertura de uma OS levam ao número; os dados da tela ficam guardados pelo número, e os diálogos continuam mandando o id à API | Feito na API, no commit [`4812164`](https://github.com/rafaelkremser/consertiva-api/commit/4812164); front no mesmo dia |
| A17 | Valores e quantidades que não cabem no banco dão 400, e não 500: os valores de 0 a 99.999.999,99, a quantidade inteira e o total do item no limite | F11: a máscara para no limite, mas o total do item e quem chama a API direto passavam dele | Feito em 2026-12-16 |
| A18 | Senha nova com pelo menos 8 caracteres, e não mais 6: no cadastro da loja, no novo usuário e na troca da própria senha. O login aceita qualquer tamanho, então quem escolheu uma senha curta antes continua entrando | Pedido do dono do projeto em 2026-12-17. No front, os três formulários usam o mesmo esquema (`src/lib/password.ts`) e avisam antes de enviar | Feito na API, no commit [`e23c9d0`](https://github.com/rafaelkremser/consertiva-api/commit/e23c9d0); front no mesmo dia |
| A19 | A busca por id só entre os registros da loja (`findById(tenantId, id)`): o registro de outra loja dá 404, como um id que não existe, e não mais 403 | Pedido do dono do projeto em 2026-12-17: a loja na própria consulta, em vez da conferência depois da busca em cada caso de uso. O front não muda, porque não recebe ids de outra loja | Feito na API, no commit [`a67dd9b`](https://github.com/rafaelkremser/consertiva-api/commit/a67dd9b) |
| A20 | A garantia conta da entrega, e não do dia em que o aparelho ficou pronto; uma migration recalcula a das OS que já existem | Pedido do dono do projeto em 2026-12-17: a página da OS já dizia "90 dias depois da entrega". O front não muda: sem entrega, a garantia vem vazia e a tela mostra esse texto | Feito na API, no commit [`92e4e76`](https://github.com/rafaelkremser/consertiva-api/commit/92e4e76) |
| A21 | O fim da garantia guardado como um dia (o dia da entrega na loja mais os dias da garantia, à meia-noite UTC), e não como um instante | Pedido do dono do projeto em 2026-12-17: a página da OS mostra a garantia como um dia sem hora, lido em UTC (a decisão de 2026-10-28), e uma entrega depois das 21h mostrava o dia seguinte. O front não muda | Feito na API, no commit [`86516c0`](https://github.com/rafaelkremser/consertiva-api/commit/86516c0) |
| A9 | Aviso ao cliente: a OS guarda quando a loja avisou o cliente, mudar o status apaga, `POST /service-orders/:id/notices` registra (com canal e observação, no histórico) e a lista filtra `needsCustomerNotice` | F3.1: marca "Avisar cliente", filtro "Precisa avisar", botão de registrar aviso e atalho de WhatsApp | Feito ([consertiva-api #19](https://github.com/rafaelkremser/consertiva-api/pull/19)); front no F3.1 |

## Débitos conhecidos

- **O tema é guardado por subdomínio:** cada loja lembra o seu.
- **O tema pode piscar no primeiro carregamento:** a página abre no tema claro por um instante antes de aplicar o escuro.
- **"Atrasadas" não abre uma lista:** a lista de OS não filtra por atraso. Dá para pedir um filtro à API se fizer falta.
- **O dashboard não escolhe período:** o mês corrente e os últimos 30 dias são fixos.
- **O bundle principal tem 717 kB (229 kB comprimido),** acima do aviso do Vite. As telas do painel já carregam sob demanda; o que sobra (React, rotas, formulários, validação) a tela de login também usa.
- **O histórico da OS só registra status, técnico e avisos:** itens lançados ou removidos e edições de valor não aparecem nele, porque a API não grava.
- **O atalho do WhatsApp supõe telefone do Brasil:** um número com DDD ganha o 55 na frente. Telefone de outro país não ganha o botão, mas o aviso pode ser registrado do mesmo jeito.
- **Abrir o WhatsApp não prova que a mensagem saiu:** quem registra o aviso é a pessoa, no diálogo que fica aberto.
- **Editar um cliente não confere telefone repetido:** a API só verifica no cadastro, então a edição aceita o telefone de outro cliente.
- **Telefones salvos por outros meios** com pontuação, como "(11) 98765-4321", não batem com a verificação de repetido, que compara o texto. O front sempre envia só os números.
- **O cadastro separa os dois 409 pelo texto da mensagem da API** ("address"). Se a mensagem mudar, o erro de endereço passa a aparecer no campo de e-mail. O A5 resolve.
- **O front não sabe se a loja existe:** qualquer subdomínio abre um login, e um endereço digitado errado (no navegador ou no "Acessar sua loja") só descobre o erro ao tentar entrar, com "e-mail ou senha incorretos". O A7 resolve; adiado por decisão do dono do projeto.
- **A senha de quem entra na equipe é definida por quem cria;** a pessoa troca depois em "Trocar senha". O ideal, mais adiante, é um convite por e-mail em que a própria pessoa escolhe a senha.
- **Não há "esqueci minha senha" na tela:** quem esquece pede à equipe da Consertiva, que redefine por comando. O fluxo por e-mail depende de envio de e-mail na API.
- **Desativar alguém ou mudar o papel leva até 15 minutos para valer** para quem já está com a loja aberta, o tempo do token de acesso (débito da API).
- **Os tokens ficam no `localStorage`,** então um script injetado no site (XSS) conseguiria lê-los. É o mesmo débito do roadmap da API; a alternativa é o token de renovação num cookie que o JavaScript não lê.
- **Sair só apaga os tokens deste navegador:** a API não revoga, então uma cópia do token de renovação vale até completar 7 dias do login (débito da API, P3-1).
- **Uma aba aberta durante um deploy pode não abrir uma tela nova:** cada tela carrega o próprio arquivo, e o deploy troca os nomes dos arquivos. A aba antiga pede um arquivo que não existe mais e cai na página de erro, e recarregar resolve. Dá para tratar mostrando "Há uma versão nova, recarregue" quando isso acontecer.
- **Os testes de ponta a ponta só rodam nesta máquina:** precisam do CLI do Neon com login e da API na pasta ao lado. Para rodar no GitHub a cada PR, faltam uma chave do Neon nos segredos do repositório e o checkout dos dois repositórios.
- **O front não testa o isolamento entre lojas por ID:** a tela não tem como pedir a OS de outra loja. Esse teste cabe aos testes de ponta a ponta da API (P2-5 no roadmap dela), que o fazem desde o [consertiva-api #24](https://github.com/rafaelkremser/consertiva-api/pull/24).
- **Cada rodada dos testes de ponta a ponta compila a API,** apagando e refazendo o `dist` dela. Um `npm run dev` da API ligado continua funcionando, porque já carregou o código.

## Decisões

| Data | Decisão | Motivo | Alternativas descartadas |
|---|---|---|---|
| 2026-10-27 | Base no `pizza-shop`, com as bibliotecas nas versões atuais | O código das telas quase não muda, nenhuma migração fica para depois, e o Vite 5 tinha falhas conhecidas | Copiar o `pizza-shop` com as versões dele |
| 2026-10-27 | TypeScript 7 e oxlint, como vêm no template do Vite | Sem o typescript-eslint, nada prende o projeto ao TypeScript 6 | ESLint com typescript-eslint, que exige o TypeScript 6 |
| 2026-10-27 | Loja pelo subdomínio, com o domínio em `VITE_APP_HOST` | Funciona local com `*.localhost`, e trocar de domínio no deploy não muda código | Domínio fixo no código |
| 2026-10-27 | Tudo local até o fluxo completo funcionar; domínio e hospedagem só no primeiro deploy | Ver funcionando antes de pagar por qualquer coisa | Deploy de prévia sem domínio |
| 2026-10-27 | Tema com o provider do `pizza-shop` | O `next-themes`, que o shadcn instala, injeta um `<script>` pensado para renderização no servidor, e o React 19 acusa erro num app que roda só no navegador | `next-themes` |
| 2026-10-27 | Título da página com o `<title>` do React 19 | O React já leva o título para o `<head>`, sem dependência | `react-helmet-async`, usado no `pizza-shop` |
| 2026-10-27 | MSW e Playwright só quando houver fluxo para testar | Na base não há chamada à API para simular | Instalar tudo já no F0 |
| 2026-10-27 | Token de acesso na memória e o de renovação no `localStorage` | Segue a decisão da API de devolver os tokens no corpo. O `localStorage` de cada subdomínio é separado, então cada loja tem a sua sessão | Os dois no `localStorage`; cookie, que exigiria mudar a API |
| 2026-10-27 | Renovar antes do primeiro pedido depois de uma recarga, e não esperar o 401 | Economiza um pedido que falharia em toda recarga | Renovar só no 401 |
| 2026-10-27 | Sem sessão, o pedido a uma rota protegida nem sai | Toda rota protegida exige token; sem ele, a API só responderia 401 | Enviar e esperar o 401 |
| 2026-10-27 | Depois do cadastro, o login da loja nova pede o e-mail de novo | Passar o e-mail pela URL o deixaria no histórico e nos logs do servidor de arquivos | E-mail na URL, como no `pizza-shop` |
| 2026-10-27 | Login do site público pede o endereço da loja e leva ao subdomínio | O login de verdade precisa do subdomínio, e a API não diz quais lojas existem | Lista de lojas; descobrir a loja pelo e-mail |
| 2026-10-27 | O cadastro decide pela resposta da API: loja inativa mostra "Cadastro recebido", loja ativa vai para o login | Funciona com a API nos dois modos (`TENANT_AUTO_APPROVAL`), sem configuração no front | Variável própria no front |
| 2026-10-27 | Testes simulam a API com um adaptador falso do axios e `vi.mock` nas funções de `src/api` | Cobre a renovação e as telas sem dependência nova; o MSW fica para quando os testes de ponta a ponta (F6) precisarem | MSW já no F1 |
| 2026-10-28 | Telefone enviado só com números e mostrado formatado; com DDD obrigatório | A API compara o texto para achar telefone repetido; "(11) 98765-4321" e "11987654321" seriam dois clientes | Guardar como foi digitado; máscara no campo |
| 2026-10-28 | Cliente em página própria, com os aparelhos dentro; cadastro e edição em diálogos | O aparelho só existe para o cliente, e a página é o ponto de partida da OS no F3 | Tudo em diálogos sobre a lista |
| 2026-10-28 | Botões de excluir escondidos para quem não pode (técnico e atendente) | Evita oferecer o que a API vai recusar; a API continua conferindo | Mostrar e tratar o 403 |
| 2026-10-28 | Avisar "Loja não encontrada" fica para depois (A7) | Não é prioridade agora; o login já recusa e nada vaza | Fazer antes do F3 |
| 2026-10-28 | O painel abre na lista de OS até existir o dashboard (F5) | É a tela do dia a dia; um "Início" vazio não ajudava | Manter o "Início" vazio |
| 2026-10-28 | Qualquer status pode ser escolhido, com o próximo passo do fluxo sugerido | A API não tem regra de transição, e a loja às vezes pula etapas | Só botões de "próximo passo", como no `pizza-shop` |
| 2026-10-28 | Aviso ao cliente como registro à parte, e não como status novo | O status diz onde o aparelho está; o aviso diz se o cliente sabe. Status como "Pronta, cliente avisado" dobrariam o fluxo | Status "Pronta, avisar cliente" e "Pronta, cliente avisado" |
| 2026-10-29 | WhatsApp por link (`wa.me`) com a mensagem pronta, enviada pela própria pessoa | Não custa nada, não exige integração e usa o WhatsApp que a loja já tem | Envio automático pela API do WhatsApp Business, que é paga e exige aprovação da Meta |
| 2026-10-29 | Abrir o WhatsApp deixa o diálogo de registro aberto, mas não registra sozinho | Abrir a conversa não garante que a mensagem foi enviada | Registrar o aviso ao clicar no botão |
| 2026-10-29 | O estado de cada diálogo fica num componente dentro do `DialogContent` | O Radix só monta o `DialogContent` com o diálogo aberto, então cada abertura começa do zero sem código extra, e a animação de saída continua | `key` que muda a cada abertura, em cada página; montar o diálogo só quando aberto, que corta a animação |
| 2026-10-29 | Quem cria o usuário define a senha, e o diálogo mostra o endereço da loja para passar adiante | É o que a API oferece hoje, e uma pessoa nova não sabe o endereço da loja | Convite por e-mail, que precisa de envio de e-mail na API |
| 2026-10-30 | O painel abre no Início (dashboard), e não mais na lista de OS | Agora existe o dashboard, e ele leva às listas que pedem ação | Manter a lista de OS como entrada |
| 2026-10-30 | Gráfico em HTML, sem biblioteca, por enquanto | Medido: um gráfico de barras com o recharts (base dos gráficos do shadcn) soma 108 kB comprimidos, contra 3,8 kB da página Início inteira, que é a primeira depois do login. Para uma série de barras e uma lista, não compensa. Rever quando vierem gráficos mais ricos (linhas acumuladas, barras empilhadas, escolha de período) | recharts, pelo componente de gráfico do shadcn |
| 2026-10-30 | Números por técnico e tempo por etapa só para dono e administrador | Decisão do dono do projeto, para não virar comparação dentro da equipe; antes estava previsto o técnico ver a própria linha | O técnico ver a própria linha |
| 2026-10-30 | Tempo por etapa para a loja, e não tempo de conserto por técnico | Mostra onde o trabalho trava sem apontar pessoas, e não cobra o técnico pelo que não depende dele | Tempo médio por técnico, da entrada até ficar pronta |
| 2026-10-30 | Técnico e atendente não veem o faturamento | Segue a matriz de papéis da API; o front nem pede a rota | Mostrar com os valores escondidos |
| 2026-10-30 | Testes de ponta a ponta contra a API e um banco reais, num branch do Neon criado e apagado a cada rodada | Decisão do dono do projeto. Pegam o que os testes unitários não pegam (CORS, subdomínio, renovação do token, as respostas de verdade) sem sujar o `dev`. Substitui o plano de usar o MSW no F6 | API simulada pelo Playwright ou pelo MSW; um branch fixo para os testes |
| 2026-10-30 | Só o Chromium nos testes de ponta a ponta | É o motor do Chrome e do Edge; cada navegador a mais repetiria a rodada inteira | Firefox e WebKit |
| 2026-10-30 | Deploy numa etapa própria (F7), separada dos testes | Depende de contratar a hospedagem e escolher o domínio, o que fica com o dono do projeto | Deixar o F6 aberto até o deploy |
| 2026-10-31 | O produto passa a se chamar Consertiva, no domínio `consertiva.com.br` | O `fastos.com.br` tem dono desde dezembro de 2025, e "Fastos" já é um SaaS jurídico em espanhol (`fastos.app`). Como o domínio aparece no endereço de toda loja, ele precisava ser o nome do produto. "Consertiva" não aparece na busca de marcas do INPI, tem uma pronúncia só, e o `.com.br` e o `.com` estavam livres. As pastas e os repositórios continuam `fastos-api` e `fastos-web` | Manter FastOS com um domínio alternativo; AssistecApp ("assistec" tem 141 pedidos no INPI, inclusive de software, e o INPI vem negando o nome puro); Consertio (duas pronúncias possíveis); Bancadix e Bancadeiro |
| 2026-10-31 | Front no Cloudflare Workers, só com os arquivos do build, e as lojas por uma rota curinga | Grátis, perto dos clientes, e aceita um subdomínio por loja com um registro curinga de DNS. O Cloudflare também cuida do DNS e do certificado | Cloudflare Pages, que não aceita domínio curinga; servir o front pelo Fly junto com a API |
| 2026-10-31 | CSP só avisando no primeiro deploy, bloqueando depois | Uma CSP errada quebraria o site em produção sem nenhum teste ter visto. Avisando, o console mostra o que ela bloquearia | Bloquear desde o primeiro deploy; ficar sem CSP |
| 2026-10-31 | O `z` sai de `src/lib/zod.ts`, com o `new Function` do zod desligado | Deixa a CSP bloquear `eval` sem quebrar os formulários; o lint impede importar o `zod` direto | Liberar `unsafe-eval` na CSP; ligar a opção só no `main.tsx`, que roda depois dos primeiros esquemas |
| 2026-10-28 | Técnico escolhido entre os usuários ativos que não são atendentes | Em loja pequena o dono também conserta; o atendente não | Só quem tem o papel de técnico |
| 2026-10-28 | O rodapé dos itens mostra o valor que vale no total (final, orçamento ou soma dos itens) | É a regra da API; sem isso, o total parece uma soma errada | Calcular o total no front |
| 2026-10-28 | Datas sem hora (previsão, garantia) mostradas em UTC | A API guarda o dia à meia-noite UTC; no fuso do Brasil ele apareceria como o dia anterior | Mandar a data com fuso |
| 2026-10-28 | Tipos de aparelho numa lista do front (Celular, Tablet, Notebook...), com o código salvo em inglês | A API aceita qualquer texto; a lista padroniza sem mudar a API, e um tipo desconhecido aparece como foi salvo | Tipo como enum na API |
| 2026-12-14 | A demo é reconhecida pelo endereço da loja (`demo`) | Um build só para todas as lojas, e nenhuma loja de verdade muda | Variável de build `VITE_DEMO_MODE`; um deploy à parte |
| 2026-12-14 | Tour próprio, com o Popover do Radix, em vez do driver.js | O driver.js cobre a página com uma camada que briga com os diálogos do Radix, que prendem o foco e fecham com clique fora, e não sabe esperar uma página carregar nem avançar quando uma ação dá certo. O Popover já faz parte do projeto, então nada entra no build | driver.js (MIT, uns 5 kB), previsto no plano; react-joyride |
| 2026-12-14 | O tour avança quando a ação dá certo, ouvindo o `MutationCache` | O visitante faz a ação de verdade, e o tour não precisa alterar as telas: basta a `mutationKey` | Só botões "Próximo"; um evento próprio em cada tela |
| 2026-12-14 | Na demo, esconder o que a API recusa para as três contas, e o WhatsApp | Os visitantes dividem as contas; o WhatsApp abriria conversa com números fictícios | Mostrar e tratar o 403 |
| 2026-12-14 | Repositórios renomeados para `consertiva-api` e `consertiva-web` | O produto se chama Consertiva desde 2026-10-31, e os repositórios ficam à vista de quem avalia o projeto. O GitHub redireciona os endereços antigos, inclusive os dos PRs | Manter `fastos-api` e `fastos-web` |
| 2026-12-15 | Máscara de telefone feita no projeto, sem biblioteca | É um formato só, em umas cem linhas com testes, e o campo continua o `<Input>` do shadcn com o `register` do react-hook-form | react-imask, @react-input/mask, react-number-format |
| 2026-12-15 | O celular é reconhecido pelo 9 depois do DDD, e não pela quantidade de dígitos | Assim o hífen não muda de lugar no último dígito. Desde 2016, todo celular do Brasil tem 9 dígitos e começa com 9, e nenhum fixo começa com 9 | Formatar pela quantidade de dígitos, "(11) 9876-5432" até chegar o 11º |
| 2026-12-14 | Commits direto na `main`, sem branch por tarefa nem PR | Pedido do dono do projeto, que trabalha sozinho: a branch e o PR só atrasavam. O deploy continua manual (`fly deploy` e `npm run deploy`), então um commit na `main` não vai sozinho para produção. A branch `dev` prevista para o primeiro deploy volta a ser decidida nele | Manter a branch curta e o PR por tarefa, o fluxo usado desde 2026-10-14 |
| 2026-12-16 | Branch `dev` para o trabalho do dia a dia, e a `main` só com o que está em produção. Cada commit vai direto na `dev`, sem PR; a cada deploy, a `main` avança até ela (`git merge --ff-only dev`) e o deploy sai da `main`. A `dev` corresponde ao branch `dev` do Neon, e a `main`, ao projeto `consertiva-production` | Pedido do dono do projeto, como boa prática: a `main` mostra sempre o que está no ar, e dá para voltar a ela sem procurar o commit do último deploy | Continuar só com a `main`, que mistura o que está no ar com o que ainda não foi publicado |
| 2026-12-16 | A CSP passa a bloquear e libera o Web Analytics do Cloudflare | O dono do projeto quer saber quantas pessoas visitam o site, principalmente a demo. O Web Analytics é grátis, já vinha ligado no Cloudflare e não usa cookies nem identifica quem visita, então não pede aviso de consentimento | Desligar o Web Analytics no painel do Cloudflare; um analytics com cookies, como o Google Analytics, que pediria aviso de consentimento |
| 2026-12-16 | O endereço da OS leva o número (`/service-orders/30`), e um endereço antigo, com o id, ainda abre e passa para o número | O número é o que a loja vê e fala com o cliente, e o subdomínio já diz qual é a loja. O site está no ar desde a véspera, então pode haver link guardado com o id | Manter o id no endereço; deixar de abrir os endereços antigos |
| 2026-12-16 | Licença "todos os direitos reservados" (`LICENSE` e `"license": "UNLICENSED"`), com o código aberto para leitura e avaliação | O repositório é público para recrutadores avaliarem, mas a Consertiva é um produto, e uma licença aberta deixaria qualquer um usar o código num serviço concorrente | MIT ou outra licença aberta; nenhum arquivo de licença, que tem o mesmo efeito legal mas não diz nada a quem lê |
| 2026-12-16 | As telas do README em `<picture>`, uma versão clara e uma escura, e o GIF do tour só no tema escuro | O GitHub mostra a versão do tema de quem lê. O GIF é um só porque são 11 quadros e 512 kB, e o tema escuro é o que mais aparece nas capturas do tour | Só imagens claras; um vídeo, que o GitHub só toca quando enviado pelo site, fora do repositório |
| 2026-12-16 | Violeta como a cor da marca, no `--primary`, com uma moldura em volta do painel e um ponto antes dos títulos | Uma prévia com as três cores mostrou que o violeta não se confunde com nenhum sinal do app (status, atraso, aviso), e o dono do projeto o escolheu. Ficar no `--primary` faz a cor chegar a todo componente sem mudar cada um | Laranja, com mais cara de oficina, mas que exigiria mudar as cores de alerta; azul, que mudava pouco; manter o preto e branco do shadcn; o menu lateral do layout de referência, que sobra para quatro seções e pediria uma gaveta no celular |
| 2026-12-16 | Máscara de dinheiro no estilo dos bancos, com o cursor sempre no fim e o valor colado lido como a pessoa escreveu | É o jeito que o dono do projeto pediu e que os clientes já usam no Pix: não precisa da vírgula, e o valor nunca fica num formato inválido. Prender o cursor no fim evita que um dígito entre no meio do valor | Uma biblioteca (react-currency-mask, react-hook-currency), que pediria um `Controller` em cada campo; uma máscara que formata enquanto a pessoa digita a vírgula, que não tem o efeito da direita para a esquerda; deixar o cursor livre, como na máscara de telefone |
| 2026-12-16 | Tom formal em todos os textos: a forma impessoal, "alterar", "aguardando", "Tente novamente" e nenhuma exclamação | Pedido do dono do projeto, que achou o tom de conversa pouco sério para um produto de loja. Os botões ficaram com os nomes de antes, porque já eram neutros e o tour e os testes apontam para eles | Manter o tom de conversa; trocar também os botões ("Alterar status"), que mudaria o vocabulário das telas sem ganhar em formalidade |
| 2026-12-16 | O tema claro como padrão, no lugar de seguir o sistema | Pedido do dono do projeto. A escolha de cada pessoa continua guardada no navegador, e "Sistema" continua no menu para quem prefere | Seguir o sistema, como até aqui; tirar a opção do tema escuro |
| 2026-12-16 | O tour rola até sobrar espaço para o balão abaixo ou acima do alvo, e não só até o alvo aparecer | Um alvo alto, como os cartões e o gráfico do faturamento, deixava o balão sem espaço dos dois lados numa tela baixa, com o "Próximo" fora dela. Subir o alvo resolve sem mudar o balão nem os textos | Encurtar o texto do balão, que voltaria a quebrar com o próximo texto longo; mandar todo balão para o canto da tela, longe do que ele explica |
| 2026-12-16 | O GIF do tour no tema claro, no lugar do escuro | O tema claro passou a ser o padrão, e o GIF mostra a tela que o visitante encontra ao entrar | Um GIF por tema em `<picture>`, que dobraria o peso das imagens no repositório |
| 2026-12-17 | CI sem os testes de ponta a ponta, e o `npm audit` de todas as dependências falhando com alerta alto (F13) | O CI fica sem segredos. Hoje não há nenhum alerta, então o limite pode ser alto, mais rígido que o da API, que ainda espera o zod 4 | Uma chave do Neon nos segredos, para os de ponta a ponta; auditar só as dependências de produção, que o navegador recebe |
