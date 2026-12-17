# Consertiva Web

[![CI](https://github.com/rafaelkremser/consertiva-web/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rafaelkremser/consertiva-web/actions/workflows/ci.yml)

**Português** · [English](README.en.md)

A Consertiva é um sistema de ordens de serviço para assistências técnicas. Com ela, a loja:

- recebe o aparelho e abre a OS;
- acompanha o conserto etapa por etapa;
- avisa o cliente;
- vê quanto faturou.

Várias lojas usam o mesmo sistema, cada uma no próprio endereço (`sualoja.consertiva.com.br`) e com uma equipe de papéis diferentes.

Este repositório é o front, em React. A API, em NestJS, fica no [consertiva-api](https://github.com/rafaelkremser/consertiva-api).

## Experimente

A loja de demonstração está em **[demo.consertiva.com.br](https://demo.consertiva.com.br)**. Escolha um papel para entrar: um tour guiado percorre as telas e apresenta as atribuições daquele papel.

| Papel | E-mail | O que faz |
|---|---|---|
| Dono | `dono@demo.consertiva.test` | Acompanha o faturamento e os indicadores da equipe, distribui o trabalho e gerencia os acessos |
| Técnico | `tecnico@demo.consertiva.test` | Registra o diagnóstico, lança peças e serviços e acompanha cada conserto |
| Atendente | `atendente@demo.consertiva.test` | Recebe o cliente e o aparelho, abre a OS e avisa o cliente quando o conserto é concluído |

- **Senha:** as três contas usam `consertiva-demo`.
- **Dados:** são fictícios e recriados diariamente às 4h (horário de Brasília).
- **Primeiro acesso:** a API é suspensa quando fica sem uso, por isso o primeiro acesso pode levar alguns segundos.

![O começo do tour do dono: os números da loja, o aviso ao cliente e a entrega que entra no faturamento](docs/images/tour.gif)

## O que a loja faz nela

- **Ordens de serviço:**
  - numeradas por loja;
  - nove status, de "Aberta" a "Entregue" ou "Cancelada";
  - peças e serviços, orçamento, desconto, prioridade, previsão de entrega e garantia;
  - um histórico com cada mudança, quem fez e quando.
- **Aviso ao cliente:** a loja registra que avisou o cliente, e a lista mostra quem ainda aguarda aviso. Fora da demo, o botão "Abrir WhatsApp" já leva ao número do cliente.
- **Clientes e aparelhos:** o cadastro de cada cliente, com os aparelhos dele. O telefone tem máscara.
- **Início:**
  - as OS em andamento, as atrasadas, as prontas para retirada e as que aguardam aviso;
  - o faturamento do mês, comparado ao mesmo período do mês anterior;
  - o gráfico dos últimos 30 dias;
  - os números por técnico e o tempo mediano em cada etapa.
- **Equipe:** são quatro papéis (dono, administrador, técnico e atendente). Cada um vê só o que pode fazer: a tela esconde o resto, e a API recusa.
- **Cadastro de loja:** é público, e a loja nasce aguardando aprovação.

## Telas

O Início, com os números da loja:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img alt="O Início: OS em andamento, prontas e aguardando aviso, o faturamento do mês e o gráfico dos últimos 30 dias" src="docs/images/dashboard-light.png">
</picture>

A lista de ordens de serviço, com os filtros:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/orders-dark.png">
  <img alt="A lista de ordens de serviço, com filtros por número, status, técnico e aviso pendente" src="docs/images/orders-light.png">
</picture>

Uma OS em reparo, com as peças e os serviços:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/order-dark.png">
  <img alt="A OS nº 21, em reparo: cliente, aparelho, técnico, datas, diagnóstico, peças e serviços" src="docs/images/order-light.png">
</picture>

No celular:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/phone-dark.png">
  <img alt="A OS nº 21 no celular" src="docs/images/phone-light.png" width="300">
</picture>

## Como o front é feito

- **Uma loja por subdomínio:** o front descobre a loja pelo endereço (`loja.consertiva.com.br`) e manda o endereço dela no login. Depois disso, a loja vem do token. O domínio vem de variável de ambiente, nunca fixo no código.
- **Sessão:**
  - o token de acesso fica só na memória, e o de renovação no `localStorage`;
  - um 401 renova o token pelo interceptor do axios e repete o pedido;
  - um 403 é uma recusa de verdade.
- **Papéis:** cada tela pergunta o papel antes de mostrar um botão. Quem garante a regra é a API; a tela só não oferece o que vai ser recusado.
- **O tour da demo** ([`src/demo/tour/`](src/demo/tour)):
  - é um motor próprio, sobre o Popover do Radix, com os passos declarados por papel;
  - navega entre as telas, espera o elemento aparecer e avança quando a ação dá certo, ouvindo as mutações do TanStack Query;
  - o porquê de não usar o driver.js está nas Decisões do roadmap.
- **Uma CSP que bloqueia:** o site só carrega o que vem dele mesmo, da API e do Web Analytics do Cloudflare. Por isso:
  - o zod roda sem `new Function` (`jitless`);
  - o gráfico do Início é feito à mão, em SVG: a página inteira tem 3,8 kB comprimidos, contra 108 kB só do recharts.
- **Endereços que a loja lê:** a OS abre pelo número que a loja vê (`/service-orders/21`), e os filtros da lista ficam no endereço.

## Rodando localmente

Requisitos:

- Node 22.22 ou mais novo.
- A API rodando em `http://localhost:3333`. O `CORS_ORIGINS` do `.env.example` dela já libera `http://*.localhost:5173`.

```bash
npm install
npm run dev
```

Cada loja tem o próprio endereço, e o front descobre qual é a loja pelo subdomínio:

| Endereço local | O que abre |
|---|---|
| `http://localhost:5173` | Site público, onde as lojas se cadastram |
| `http://demo.localhost:5173` | A loja demo, que a API cria ao subir |
| `http://loja-a.localhost:5173` | A loja `loja-a` |

Chrome e Edge mandam qualquer `*.localhost` para o próprio computador, então nada precisa ser configurado.

As variáveis de ambiente de desenvolvimento ficam no `.env.development`, que é versionado porque não guarda segredos. Para mudar um valor só na sua máquina, crie um `.env.development.local`, que o git ignora.

| Variável | Para quê |
|---|---|
| `VITE_API_URL` | Endereço da API |
| `VITE_APP_HOST` | Domínio de onde saem os subdomínios das lojas, sem a porta |

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe o servidor de desenvolvimento em `localhost:5173` |
| `npm run build` | Confere os tipos e gera o site em `dist/` |
| `npm run lint` | Roda o oxlint |
| `npm run format` | Formata o projeto com o Prettier |
| `npm test` | Roda os testes em modo de observação; `npx vitest run` roda uma vez só |
| `npm run test:e2e` | Roda os testes de ponta a ponta contra a API de verdade (veja abaixo) |
| `npm run deploy` | Gera o build com o `.env.production` e publica no Cloudflare (veja "Produção") |

## Testes

- **Unidade:** Vitest com Testing Library (happy-dom) cobre os componentes, as regras de cada papel, o cache das OS e o motor do tour.
- **No GitHub:** o CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) roda a cada push na `dev` e na `main` o lint, a formatação, os testes de unidade, os tipos e o build, e procura falhas nas dependências (`npm audit`). Os testes de ponta a ponta ficam fora, porque precisam da API e de um branch do Neon.
- **Ponta a ponta:** os testes em `e2e/` usam o Playwright e passam pelas telas como uma pessoa faria, contra a API e um banco reais. Eles incluem os três tours da demo, do primeiro ao último balão.

O `npm run test:e2e`:

1. compila a API da pasta ao lado (`../consertiva-api`; `E2E_API_DIR` muda o caminho);
2. cria um branch temporário do Neon a partir do `dev` e aplica nele as migrations da API;
3. sobe a API na porta 3335 e o front na 5175, então o `npm run dev` pode continuar ligado;
4. roda os testes, cada rodada com lojas novas, e apaga o branch no fim. Se o script parar no meio, o branch expira sozinho em duas horas.

Requisitos, além dos da API:

- O CLI do Neon com login feito (`neon auth`). O projeto vem do `.neon` da API (`neon set-context`) ou de `NEON_PROJECT_ID`.
- O navegador do Playwright, instalado uma vez com `npx playwright install chromium`.

O que vem depois do `--` vai para o Playwright:

- `npm run test:e2e -- --headed` mostra o navegador;
- `npm run test:e2e -- e2e/sign-up.spec.ts` roda um arquivo só.

Quando um teste falha, o relatório fica em `playwright-report/` (`npx playwright show-report`), com o passo a passo de cada falha.

## Produção

O site roda no Cloudflare Workers, que serve só os arquivos do build. O domínio principal é o site público, e cada loja abre no próprio subdomínio (`loja.consertiva.com.br`).

- **`wrangler.jsonc`:** as rotas (o domínio e o curinga das lojas) e o envio de qualquer página desconhecida para o app, porque quem cuida dos caminhos é o React Router.
- **`.env.production`:** o endereço da API e o domínio, que entram no build. Não tem segredo, então fica no git.
- **`public/_headers`:** os cabeçalhos de segurança, com a CSP que bloqueia o que não for do site, da API ou do Web Analytics do Cloudflare.
- **Antes do primeiro `npm run deploy`:** um `npx wrangler login` nesta máquina.

O passo a passo completo, com a API e o DNS, está no [`docs/deploy.md` da API](https://github.com/rafaelkremser/consertiva-api/blob/main/docs/deploy.md).

## Stack

- **Base:** React 19, Vite 8 e TypeScript 7.
- **Visual:** Tailwind 4 e shadcn/ui, sobre Radix.
- **Rotas e dados:** React Router 8 no modo data, TanStack Query e axios.
- **Formulários e avisos:** react-hook-form com zod, e sonner para os avisos.
- **Qualidade:** Vitest com Testing Library (happy-dom), Playwright, oxlint e Prettier.

## Decisões

O plano das etapas e as decisões, cada uma com o porquê e as alternativas descartadas, estão em [`docs/roadmap.md`](docs/roadmap.md).

## Licença

Todos os direitos reservados. O código está aberto para leitura e avaliação, não para uso; os detalhes estão em [`LICENSE`](LICENSE). As bibliotecas de terceiros mantêm as licenças delas.
