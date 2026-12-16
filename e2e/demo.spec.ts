import { spawnSync } from 'node:child_process'

import { expect, type Locator, type Page, test } from '@playwright/test'

import { storeUrl, uniquePhone } from './config.ts'

// The demo store, its accounts and its public password, from the API's
// src/infra/demo/demo.ts
const DEMO = 'demo'
const DEMO_PASSWORD = 'consertiva-demo'

// Back to how the store starts each day at 4h, so that each tour finds the
// orders it points at. Through the API's own command, on the test database
function resetDemoStore() {
  const result = spawnSync(process.execPath, ['dist/infra/cli/demo', 'reset'], {
    cwd: process.env.E2E_API_DIR,
    env: {
      ...process.env,
      DATABASE_URL: process.env.E2E_DATABASE_URL,
      DATABASE_URL_UNPOOLED: process.env.E2E_DATABASE_URL_UNPOOLED,
    },
    stdio: ['ignore', 'ignore', 'inherit'],
  })

  if (result.status !== 0) {
    throw new Error('Não deu para recriar a loja demo.')
  }
}

test.beforeEach(() => {
  resetDemoStore()
})

// The tour's balloons are dialogs too, but not modal ones: the page's own
// dialogs are the others
function appDialog(page: Page) {
  return page.getByRole('dialog').and(page.locator(':not([data-tour-balloon])'))
}

function balloon(page: Page, title: string) {
  return page.getByRole('dialog', { name: title })
}

async function step(page: Page, title: string, position: string) {
  const current = balloon(page, title)
  await expect(current).toContainText(position)

  return current
}

async function next(page: Page, title: string, position: string) {
  const current = await step(page, title, position)
  await current.getByRole('button', { name: 'Próximo' }).click()
  await expect(current).toBeHidden()
}

function firstOrder(page: Page) {
  return page.getByRole('table').getByRole('row').nth(1).getByRole('link')
}

async function changeStatus(page: Page, label: string, note?: string) {
  await page.getByRole('button', { name: 'Mudar status' }).click()
  const dialog = appDialog(page)
  await dialog.getByLabel('Novo status').click()
  await page.getByRole('option', { name: label, exact: true }).click()

  if (note) {
    await dialog.getByLabel(/Observação/).fill(note)
  }

  await dialog.getByRole('button', { name: 'Mudar status' }).click()
  await expect(
    page.getByText(`Status da OS alterado para "${label}".`),
  ).toBeVisible()
}

async function registerNotice(page: Page) {
  await page
    .getByRole('region', { name: 'Aviso ao cliente' })
    .getByRole('button', { name: 'Registrar aviso' })
    .click()
  await appDialog(page).getByRole('button', { name: 'Registrar aviso' }).click()
  await expect(page.getByText('Aviso registrado.')).toBeVisible()
}

async function switchRole(last: Locator, label: string) {
  await last.getByRole('button', { name: `Entrar como ${label}` }).click()
}

test('should open the demo with the three accounts and the notice', async ({
  page,
}) => {
  await page.goto(storeUrl(DEMO, '/sign-in'))

  await expect(page.getByText(DEMO_PASSWORD, { exact: true })).toBeVisible()
  await expect(
    page.getByRole('button', { name: /^Entrar como (dono|técnico|atendente)/ }),
  ).toHaveCount(3)

  await page.getByRole('button', { name: /^Entrar como dono/ }).click()

  await expect(page.getByText('Ambiente de demonstração.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver o código' })).toBeVisible()
  await step(page, 'Visão geral da loja', '1 de 13')

  // Not for the demo accounts
  await balloon(page, 'Visão geral da loja')
    .getByRole('button', { name: 'Fechar o tour' })
    .click()
  await page.getByRole('button', { name: 'Loja Demonstração' }).click()
  await expect(page.getByRole('menuitem', { name: 'Sair' })).toBeVisible()
  await expect(
    page.getByRole('menuitem', { name: 'Alterar senha' }),
  ).toBeHidden()
})

test('should walk the three tours, one role after the other', async ({
  page,
}) => {
  test.setTimeout(180_000)

  await page.goto(storeUrl(DEMO, '/sign-in'))
  await page.getByRole('button', { name: /^Entrar como dono/ }).click()

  // The owner
  await next(page, 'Visão geral da loja', '1 de 13')
  await next(page, 'Resultados financeiros', '2 de 13')
  await next(page, 'Por técnico e por etapa', '3 de 13')

  await step(page, 'Clientes aguardando aviso', '4 de 13')
  await page.getByRole('link', { name: 'Avisar os clientes' }).click()

  await step(page, 'Abra uma OS', '5 de 13')
  await firstOrder(page).click()

  await step(page, 'Registre o aviso', '6 de 13')
  await registerNotice(page)

  await step(page, 'Entrega ao cliente', '7 de 13')
  await changeStatus(page, 'Entregue')

  // The delivery counts in the month's revenue
  await expect(page).toHaveURL(storeUrl(DEMO, '/'))
  await next(page, 'Entrega no faturamento', '8 de 13')

  await step(page, 'Distribua o trabalho', '9 de 13')
  await page.getByRole('button', { name: 'Técnico', exact: true }).click()
  let dialog = appDialog(page)
  await dialog.getByLabel('Técnico').click()
  await page.getByRole('option', { name: /Lucas Prado/ }).click()
  await dialog.getByRole('button', { name: 'Atribuir' }).click()
  await expect(page.getByText('Técnico atribuído.')).toBeVisible()

  await step(page, 'Abertura da OS', '10 de 13')
  await page.getByRole('link', { name: 'Nova OS' }).click()

  await step(page, 'Preencha a OS', '11 de 13')
  await page.getByPlaceholder('Digite o nome do cliente').fill('Ana')
  await page.getByRole('button', { name: /Ana Beatriz Lima/ }).click()
  await page.getByRole('radio', { name: /Celular Samsung Galaxy A54/ }).click()
  await page.getByLabel('O que o cliente relatou').fill('Tela trincada')
  await page.getByRole('button', { name: 'Abrir OS' }).click()

  // After the new order, the tour goes on to the team page
  await expect(page).toHaveURL(storeUrl(DEMO, '/team'))
  await next(page, 'A equipe', '12 de 13')
  await switchRole(await step(page, 'Agora, o técnico', '13 de 13'), 'técnico')

  // The technician
  await next(page, 'O painel do técnico', '1 de 7')

  await step(page, 'Registre o diagnóstico', '2 de 7')
  await page.getByRole('button', { name: 'Editar' }).click()
  dialog = appDialog(page)
  await dialog.getByLabel('Diagnóstico').fill('Firmware corrompido')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('OS atualizada.')).toBeVisible()

  await step(page, 'Lance a peça', '3 de 7')
  await page.getByRole('button', { name: 'Adicionar item' }).click()
  dialog = appDialog(page)
  await dialog.getByLabel('Descrição').fill('Reinstalação do sistema')
  await dialog.getByLabel('Valor unitário').fill('120,00')
  await dialog.getByRole('button', { name: 'Adicionar' }).click()
  await expect(page.getByText('Item adicionado.')).toBeVisible()

  await step(page, 'Peça em falta', '4 de 7')
  await changeStatus(page, 'Aguardando peças', 'Pedido feito ao fornecedor')

  // With the note, in the history the next step shows
  await expect(page.getByText('Pedido feito ao fornecedor')).toBeVisible()
  await next(page, 'Histórico da OS', '5 de 7')
  await next(page, 'A equipe', '6 de 7')
  await switchRole(
    await step(page, 'Agora, a atendente', '7 de 7'),
    'atendente',
  )

  // The receptionist
  await walkReceptionistTour(page)

  const last = await step(page, 'Agora, o dono', '9 de 9')
  await last.getByRole('button', { name: 'Encerrar' }).click()
  await expect(last).toBeHidden()
})

async function walkReceptionistTour(page: Page) {
  const customerName = `Cliente ${Date.now().toString(36)}`

  await step(page, 'Cadastro do cliente', '1 de 9')
  await page.getByRole('button', { name: 'Novo cliente' }).click()
  let dialog = appDialog(page)
  await dialog.getByLabel('Nome', { exact: true }).fill(customerName)
  await dialog.getByLabel('Telefone', { exact: true }).fill(uniquePhone())
  await dialog.getByRole('button', { name: 'Cadastrar cliente' }).click()
  await expect(page.getByRole('heading', { name: customerName })).toBeVisible()

  await step(page, 'Cadastro do aparelho', '2 de 9')
  await page.getByRole('button', { name: 'Novo aparelho' }).click()
  dialog = appDialog(page)
  await dialog.getByLabel('Tipo').click()
  await page.getByRole('option', { name: 'Celular' }).click()
  await dialog.getByLabel('Marca').fill('Motorola')
  await dialog.getByLabel('Modelo').fill('Moto G84')
  await dialog.getByRole('button', { name: 'Cadastrar aparelho' }).click()
  await expect(page.getByText('Aparelho cadastrado.')).toBeVisible()

  await step(page, 'Abra a OS', '3 de 9')
  // The customer's button; each device also has one
  await page.getByRole('link', { name: 'Abrir OS', exact: true }).click()

  await step(page, 'Descreva o problema', '4 de 9')
  await page.getByRole('radio', { name: /Celular Motorola Moto G84/ }).click()
  await page.getByLabel('O que o cliente relatou').fill('Não carrega')
  await page.getByRole('button', { name: 'Abrir OS' }).click()

  await step(page, 'Clientes a avisar', '5 de 9')
  await page.getByRole('button', { name: 'Aviso pendente' }).click()
  // The list keeps showing the previous rows until the filtered ones arrive
  await expect(page.getByRole('table').getByRole('row').nth(1)).toContainText(
    'Avisar cliente',
  )

  await step(page, 'Abra uma OS', '6 de 9')
  await firstOrder(page).click()

  await step(page, 'Registre o aviso', '7 de 9')
  await registerNotice(page)

  await next(page, 'Permissões da atendente', '8 de 9')
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true })

  test('should walk the receptionist tour', async ({ page }) => {
    test.setTimeout(90_000)

    await page.goto(storeUrl(DEMO, '/sign-in'))
    await page.getByRole('button', { name: /^Entrar como atendente/ }).click()

    // Nothing wider than the screen, the header included
    await step(page, 'Cadastro do cliente', '1 de 9')
    expect(
      await page.evaluate<number>('document.documentElement.scrollWidth'),
    ).toBeLessThanOrEqual(375)

    await walkReceptionistTour(page)
    await step(page, 'Agora, o dono', '9 de 9')
  })
})
