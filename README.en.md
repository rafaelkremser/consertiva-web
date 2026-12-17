# Consertiva Web

[![CI](https://github.com/rafaelkremser/consertiva-web/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rafaelkremser/consertiva-web/actions/workflows/ci.yml)

[Português](README.md) · **English**

Consertiva is a service order system for repair shops. With it, a shop:

- checks in the device and opens a service order;
- follows the repair step by step;
- lets the customer know;
- sees how much it earned.

Many shops use the same system, each at its own address (`yourshop.consertiva.com.br`) and with a team in different roles. The app's interface is in Brazilian Portuguese.

This repository is the front end, in React. The API, in NestJS, is in [consertiva-api](https://github.com/rafaelkremser/consertiva-api).

## Try it

The demo shop is at **[demo.consertiva.com.br](https://demo.consertiva.com.br)**. Choose a role to sign in with, and a tour with balloons walks through the screens, showing what that role does.

| Role | Email | What they do |
|---|---|---|
| Owner (Dono) | `dono@demo.consertiva.test` | Sees the revenue and the team's numbers, hands out the work and manages the accounts |
| Technician (Técnico) | `tecnico@demo.consertiva.test` | Diagnoses, adds parts and services and follows each repair |
| Receptionist (Atendente) | `atendente@demo.consertiva.test` | Checks in the customer and the device, opens the service order and lets the customer know when it is ready |

- **Password:** all three accounts use `consertiva-demo`.
- **Data:** it is fictional and is recreated every day at 4 a.m. (Brasília time).
- **First visit:** the API sleeps when nobody is using it, so the first visit may take a few seconds.

![The start of the owner's tour: the shop's numbers, the customer notice and the delivery that counts towards revenue](docs/images/tour.gif)

## What a shop does with it

- **Service orders:**
  - numbered per shop;
  - nine statuses, from "Aberta" (open) to "Entregue" (delivered) or "Cancelada" (cancelled);
  - parts and services, quote, discount, priority, expected delivery and warranty;
  - a history of every change, who made it and when.
- **Customer notice:** the shop records that it let the customer know, and the list shows who is still waiting for a notice. Outside the demo, the "Abrir WhatsApp" button opens a chat with the customer's number.
- **Customers and devices:** each customer's record, with their devices. Phone numbers have an input mask.
- **Dashboard:**
  - orders in progress, late, ready for pickup and awaiting a notice;
  - the month's revenue, compared with the same period of the previous month;
  - a chart of the last 30 days;
  - numbers per technician and the median time in each stage.
- **Team:** there are four roles (owner, admin, technician and receptionist). Each one sees only what it can do: the screen hides the rest, and the API refuses it.
- **Shop sign-up:** it is public, and a new shop starts out awaiting approval.

## Screens

The dashboard, with the shop's numbers:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img alt="The dashboard: orders in progress, ready and awaiting a notice, the month's revenue and the chart of the last 30 days" src="docs/images/dashboard-light.png">
</picture>

The list of service orders, with its filters:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/orders-dark.png">
  <img alt="The list of service orders, filtered by number, status, technician and pending notice" src="docs/images/orders-light.png">
</picture>

A service order being repaired, with its parts and services:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/order-dark.png">
  <img alt="Service order no. 21, being repaired: customer, device, technician, dates, diagnosis, parts and services" src="docs/images/order-light.png">
</picture>

On a phone:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/phone-dark.png">
  <img alt="Service order no. 21 on a phone" src="docs/images/phone-light.png" width="300">
</picture>

## How the front end is built

- **One shop per subdomain:** the front end finds the shop from the address (`shop.consertiva.com.br`) and sends it when signing in. After that, the shop comes from the token. The domain comes from an environment variable, never hard-coded.
- **Sessions:**
  - the access token lives only in memory, and the refresh token in `localStorage`;
  - a 401 refreshes the token in the axios interceptor and retries the request;
  - a 403 is a real refusal.
- **Roles:** each screen checks the role before showing a button. The API enforces the rule; the screen just does not offer what would be refused.
- **The demo tour** ([`src/demo/tour/`](src/demo/tour)):
  - it is its own engine, on top of Radix's Popover, with the steps declared per role;
  - it moves between screens, waits for the element to appear and moves on when the action succeeds, by listening to TanStack Query's mutations;
  - why it does not use driver.js is in the roadmap's Decisions.
- **A blocking CSP:** the site only loads what comes from itself, the API and Cloudflare Web Analytics. So:
  - zod runs without `new Function` (`jitless`);
  - the dashboard chart is hand-made SVG: the whole page is 3.8 kB compressed, against 108 kB for recharts alone.
- **Addresses the shop can read:** a service order opens by the number the shop sees (`/service-orders/21`), and the list's filters live in the address.

## Running locally

Requirements:

- Node 22.22 or newer.
- The API running at `http://localhost:3333`. The `CORS_ORIGINS` in its `.env.example` already allows `http://*.localhost:5173`.

```bash
npm install
npm run dev
```

Each shop has its own address, and the front end finds the shop from the subdomain:

| Local address | What it opens |
|---|---|
| `http://localhost:5173` | The public site, where shops sign up |
| `http://demo.localhost:5173` | The demo shop, which the API creates at startup |
| `http://loja-a.localhost:5173` | The `loja-a` shop |

Chrome and Edge send any `*.localhost` to the computer itself, so there is nothing to configure.

The development environment variables live in `.env.development`, which is committed because it holds no secrets. To change a value on your machine only, create a `.env.development.local`, which git ignores.

| Variable | What for |
|---|---|
| `VITE_API_URL` | The API's address |
| `VITE_APP_HOST` | The domain the shops' subdomains hang from, without the port |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server at `localhost:5173` |
| `npm run build` | Checks the types and builds the site into `dist/` |
| `npm run lint` | Runs oxlint |
| `npm run format` | Formats the project with Prettier |
| `npm test` | Runs the tests in watch mode; `npx vitest run` runs them once |
| `npm run test:e2e` | Runs the end-to-end tests against the real API (see below) |
| `npm run deploy` | Builds with `.env.production` and publishes to Cloudflare (see "Production") |

## Tests

- **Unit:** Vitest with Testing Library (happy-dom) covers the components, each role's rules, the service order cache and the tour engine.
- **On GitHub:** CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs the lint, the formatting, the unit tests, the types and the build on every push to `dev` and `main`, and looks for flaws in the dependencies (`npm audit`). The end-to-end tests stay out, because they need the API and a Neon branch.
- **End-to-end:** the tests in `e2e/` use Playwright and go through the screens the way a person would, against a real API and database. They include the demo's three tours, from the first balloon to the last.

`npm run test:e2e`:

1. builds the API from the folder next door (`../consertiva-api`; `E2E_API_DIR` changes the path);
2. creates a temporary Neon branch from `dev` and applies the API's migrations to it;
3. starts the API on port 3335 and the front end on 5175, so `npm run dev` can keep running;
4. runs the tests, each run with new shops, and deletes the branch at the end. If the script stops halfway, the branch expires on its own after two hours.

Requirements, on top of the API's:

- The Neon CLI, signed in (`neon auth`). The project comes from the API's `.neon` (`neon set-context`) or from `NEON_PROJECT_ID`.
- Playwright's browser, installed once with `npx playwright install chromium`.

Whatever comes after `--` goes to Playwright:

- `npm run test:e2e -- --headed` shows the browser;
- `npm run test:e2e -- e2e/sign-up.spec.ts` runs a single file.

When a test fails, the report is in `playwright-report/` (`npx playwright show-report`), with each failure step by step.

## Production

The site runs on Cloudflare Workers, which serves only the build's files. The main domain is the public site, and each shop opens on its own subdomain (`shop.consertiva.com.br`).

- **`wrangler.jsonc`:** the routes (the domain and the shops' wildcard), and sending any unknown page to the app, because React Router handles the paths.
- **`.env.production`:** the API's address and the domain, which go into the build. It holds no secrets, so it lives in git.
- **`public/_headers`:** the security headers, with the CSP that blocks anything that is not from the site, the API or Cloudflare Web Analytics.
- **Before the first `npm run deploy`:** run `npx wrangler login` on this machine.

The full step-by-step guide, with the API and DNS, is in the [API's `docs/deploy.md`](https://github.com/rafaelkremser/consertiva-api/blob/main/docs/deploy.md) (in Portuguese).

## Stack

- **Base:** React 19, Vite 8 and TypeScript 7.
- **Look:** Tailwind 4 and shadcn/ui, on top of Radix.
- **Routes and data:** React Router 8 in data mode, TanStack Query and axios.
- **Forms and toasts:** react-hook-form with zod, and sonner for the toasts.
- **Quality:** Vitest with Testing Library (happy-dom), Playwright, oxlint and Prettier.

## Decisions

The plan and the decisions, each with its reasoning and the alternatives that were ruled out, are in [`docs/roadmap.md`](docs/roadmap.md) (in Portuguese).

## License

All rights reserved. The code is open for reading and evaluation, not for use; the details are in [`LICENSE`](LICENSE). Third-party libraries keep their own licenses.
