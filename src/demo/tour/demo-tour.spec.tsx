import { useMutation, useQuery } from '@tanstack/react-query'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router'

import { getUser } from '@/api/get-user'
import { signIn } from '@/api/sign-in'
import type { UserRole } from '@/api/types'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { endSession, hasSession } from '@/lib/session'

import { makeUser } from '../../../test/factories'
import { renderWithProviders } from '../../../test/render-with-providers'
import { DemoBanner } from '../demo-banner'
import { DemoTour } from './demo-tour'
import type { TourStep } from './steps'
import { getTourProgress, startTour, stopTour } from './tour-store'

const mocked = vi.hoisted(() => ({
  tours: {} as Record<string, TourStep[]>,
}))

vi.mock('./steps', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./steps')>()),
  TARGET_TIMEOUT: 100,
  TOURS: mocked.tours,
}))
vi.mock('@/api/get-user', () => ({ getUser: vi.fn() }))
vi.mock('@/api/sign-in', () => ({ signIn: vi.fn() }))

function Where() {
  const { pathname, search } = useLocation()

  return <output aria-label="Endereço">{pathname + search}</output>
}

// A page whose button shows up once its data loads, and saves a status
function OrderPage() {
  const { data } = useQuery({
    queryKey: ['order'],
    queryFn: () => new Promise((resolve) => setTimeout(() => resolve(1), 30)),
  })
  const { mutate } = useMutation({
    mutationKey: ['change-service-order-status'],
    mutationFn: async (variables: { status: string }) => variables,
  })
  // Like the new order page, which opens the order it saved
  const navigate = useNavigate()
  const { mutateAsync: create } = useMutation({
    mutationKey: ['create-service-order'],
    mutationFn: async () => ({ id: '2' }),
  })

  if (!data) {
    return <p>Carregando</p>
  }

  return (
    <div>
      <button
        data-tour="status"
        onClick={() => mutate({ status: 'DELIVERED' })}
      >
        Entregar
      </button>
      <button onClick={() => mutate({ status: 'IN_ANALYSIS' })}>
        Voltar para análise
      </button>
      <button
        onClick={async () => {
          const { id } = await create()
          // The real page navigates once the request returns, a moment after
          // the cache hears that it saved
          await new Promise((resolve) => setTimeout(resolve))
          navigate(`/orders/${id}`)
        }}
      >
        Abrir outra OS
      </button>
      <Dialog>
        <DialogTrigger asChild>
          <button>Abrir diálogo</button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Um diálogo</DialogTitle>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function renderTour({
  role = 'OWNER',
  route = '/',
}: { role?: UserRole; route?: string } = {}) {
  vi.mocked(getUser).mockResolvedValue(makeUser({ role }))

  renderWithProviders(
    <>
      <Routes>
        <Route
          path="/"
          element={
            <div>
              <p data-tour="numbers">Os números</p>
              <Link to="/orders/1" data-tour="open">
                Abrir a OS
              </Link>
            </div>
          }
        />
        <Route path="/orders/:id" element={<OrderPage />} />
        <Route path="/empty" element={<p>Página vazia</p>} />
      </Routes>
      <Where />
      <DemoTour />
    </>,
    { route },
  )
}

function balloon(title: string) {
  return screen.findByRole('dialog', { name: title })
}

const NUMBERS: TourStep = {
  route: '/',
  target: 'numbers',
  title: 'Os números',
  text: 'Veja como a loja está.',
}

const END: TourStep = { title: 'Fim', text: 'Acabou o tour.' }

afterEach(() => {
  stopTour()
  endSession()
  localStorage.clear()
  sessionStorage.clear()
  for (const role of Object.keys(mocked.tours)) {
    delete mocked.tours[role]
  }
})

describe('Demo tour', () => {
  it('should start by itself the first time a role signs in, and go step by step', async () => {
    mocked.tours.OWNER = [NUMBERS, END]
    renderTour()

    const first = within(await balloon('Os números'))
    expect(first.getByText('Veja como a loja está.')).toBeInTheDocument()
    expect(first.getByText('1 de 2')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(first.getByRole('button', { name: 'Próximo' }))

    const last = within(await balloon('Fim'))
    expect(last.getByText('2 de 2')).toBeInTheDocument()

    await user.click(last.getByRole('button', { name: 'Fechar o tour' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(getTourProgress()).toBeNull()
  })

  it('should not start by itself again for a role that saw it', async () => {
    mocked.tours.OWNER = [NUMBERS]
    startTour('OWNER')
    stopTour()
    renderTour()

    await screen.findByText('Os números')
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('should start again from the banner', async () => {
    mocked.tours.OWNER = [NUMBERS]
    startTour('OWNER')
    stopTour()
    renderTour()
    renderWithProviders(<DemoBanner />)

    await userEvent
      .setup()
      .click(await screen.findByRole('button', { name: 'Tour' }))

    expect(await balloon('Os números')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver o código' })).toHaveAttribute(
      'href',
      'https://github.com/rafaelkremser/consertiva-web',
    )
  })

  it('should leave out whoever is not one of the demo roles', async () => {
    mocked.tours.OWNER = [NUMBERS]
    renderTour({ role: 'ADMIN' })

    await screen.findByText('Os números')
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('should go to the page of the step and wait for its target', async () => {
    mocked.tours.OWNER = [
      { route: '/orders/1', target: 'status', title: 'A OS', text: 'Aqui.' },
    ]
    renderTour({ route: '/empty' })

    expect(await balloon('A OS')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Endereço' })).toHaveTextContent(
      '/orders/1',
    )
    expect(screen.getByRole('button', { name: 'Entregar' })).toBeInTheDocument()
  })

  it('should point at the target from beside it', async () => {
    mocked.tours.OWNER = [NUMBERS, END]
    renderTour()

    const pointing = await balloon('Os números')

    expect(
      pointing.closest('[data-radix-popper-content-wrapper]'),
    ).toBeInTheDocument()
  })

  it('should wait in the corner beside a target taller than the screen', async () => {
    // Like a whole form on a phone
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue(
        DOMRect.fromRect({
          x: 0,
          y: 0,
          width: 300,
          height: window.innerHeight,
        }),
      )
    onTestFinished(() => rect.mockRestore())
    mocked.tours.OWNER = [NUMBERS, END]
    renderTour()

    const corner = await balloon('Os números')

    expect(corner.closest('[data-radix-popper-content-wrapper]')).toBeNull()
    expect(screen.getByText('Os números', { selector: 'p' })).toBeVisible()
  })

  it('should say the fallback when the target does not show up', async () => {
    mocked.tours.OWNER = [
      {
        route: '/empty',
        target: 'nothing',
        title: 'Sem alvo',
        text: 'Clique no botão.',
        fallback: 'Nada por aqui agora.',
        advance: { on: 'route', when: () => true },
      },
      END,
    ]
    renderTour()

    const step = within(await balloon('Sem alvo'))
    expect(step.getByText('Nada por aqui agora.')).toBeInTheDocument()

    await userEvent.setup().click(step.getByRole('button', { name: 'Próximo' }))

    expect(await balloon('Fim')).toBeInTheDocument()
  })

  it('should say the fallback when the route finds nothing', async () => {
    mocked.tours.OWNER = [
      {
        route: async () => null,
        target: 'status',
        title: 'Uma OS pronta',
        text: 'Entregue esta OS.',
        fallback: 'Nenhuma OS pronta agora.',
      },
    ]
    renderTour()

    expect(
      within(await balloon('Uma OS pronta')).getByText(
        'Nenhuma OS pronta agora.',
      ),
    ).toBeInTheDocument()
  })

  it('should move on when the visitor saves the change the step asks for', async () => {
    mocked.tours.OWNER = [
      {
        route: '/orders/1',
        target: 'status',
        title: 'Entregue a OS',
        text: 'Marque como entregue.',
        advance: {
          on: 'mutation',
          key: 'change-service-order-status',
          when: (variables) => variables.status === 'DELIVERED',
        },
      },
      END,
    ]
    renderTour()

    const step = within(await balloon('Entregue a OS'))
    // The visitor may skip what the step asks for
    expect(step.getByRole('button', { name: 'Pular' })).toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(
      screen.getByRole('button', { name: 'Voltar para análise' }),
    )
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.queryByRole('dialog', { name: 'Fim' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Entregar' }))

    expect(await balloon('Fim')).toBeInTheDocument()
  })

  it('should let the screen open its page after saving before going on', async () => {
    mocked.tours.OWNER = [
      {
        route: '/orders/1',
        target: 'status',
        title: 'Abra uma OS',
        text: 'Salve a OS.',
        advance: { on: 'mutation', key: 'create-service-order' },
      },
      // Like the team page, which the owner sees after the new order
      { route: '/', target: 'numbers', title: 'De volta', text: '.' },
    ]
    renderTour()

    await balloon('Abra uma OS')
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Abrir outra OS' }))

    expect(await balloon('De volta')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Endereço' })).toHaveTextContent(
      /^\/$/,
    )
  })

  it('should move on when the visitor opens the page the step asks for', async () => {
    mocked.tours.OWNER = [
      {
        route: '/',
        target: 'open',
        title: 'Abra a OS',
        text: 'Clique no link.',
        advance: {
          on: 'route',
          when: ({ pathname }) => pathname.startsWith('/orders/'),
        },
      },
      END,
    ]
    renderTour()

    await balloon('Abra a OS')
    await userEvent
      .setup()
      .click(screen.getByRole('link', { name: 'Abrir a OS' }))

    expect(await balloon('Fim')).toBeInTheDocument()
  })

  it('should not count the page it went to itself', async () => {
    mocked.tours.OWNER = [
      {
        route: '/orders/1',
        target: 'status',
        title: 'Na OS',
        text: 'Mude o status.',
        advance: {
          on: 'route',
          when: ({ pathname }) => pathname.startsWith('/orders/'),
        },
      },
      END,
    ]
    renderTour()

    expect(await balloon('Na OS')).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.queryByRole('dialog', { name: 'Fim' })).toBeNull()
  })

  it('should step aside while a dialog is open', async () => {
    mocked.tours.OWNER = [
      { route: '/orders/1', target: 'status', title: 'A OS', text: 'Aqui.' },
    ]
    renderTour()

    await balloon('A OS')
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Abrir diálogo' }))

    await screen.findByRole('dialog', { name: 'Um diálogo' })
    expect(screen.queryByRole('dialog', { name: 'A OS' })).toBeNull()

    await user.keyboard('{Escape}')

    expect(await balloon('A OS')).toBeInTheDocument()
  })

  it('should sign in with the next role from the last step', async () => {
    vi.mocked(signIn).mockResolvedValue({
      accessToken: 'access-2',
      refreshToken: 'refresh-2',
    })
    const assign = vi
      .spyOn(window.location, 'assign')
      .mockImplementation(() => {})
    mocked.tours.OWNER = [
      {
        title: 'Agora, o técnico',
        text: 'Veja a loja.',
        switchTo: 'TECHNICIAN',
      },
    ]
    renderTour()

    await userEvent.setup().click(
      within(await balloon('Agora, o técnico')).getByRole('button', {
        name: 'Entrar como técnico',
      }),
    )

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/'))
    expect(signIn).toHaveBeenCalledWith({
      tenantSlug: 'demo',
      email: 'tecnico@demo.consertiva.test',
      password: 'consertiva-demo',
    })
    expect(hasSession()).toBe(true)
    expect(getTourProgress()).toEqual({ role: 'TECHNICIAN', index: 0 })

    assign.mockRestore()
  })
})
