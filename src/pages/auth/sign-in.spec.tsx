import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'

import { signIn } from '@/api/sign-in'
import { endSession, hasSession } from '@/lib/session'

import { apiError } from '../../../test/api-error'
import { renderWithProviders } from '../../../test/render-with-providers'
import { SignIn } from './sign-in'

vi.mock('@/api/sign-in', () => ({ signIn: vi.fn() }))

const tenant = vi.hoisted(() => ({ slug: 'loja-a' as string | null }))

vi.mock('@/lib/tenant', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/tenant')>()),
  getCurrentTenantSlug: () => tenant.slug,
}))

function renderSignIn() {
  renderWithProviders(
    <Routes>
      <Route path="/sign-in" element={<SignIn />} />
      <Route path="/" element={<p>Painel</p>} />
    </Routes>,
    { route: '/sign-in' },
  )
}

async function submit(email: string, password: string) {
  const user = userEvent.setup()

  await user.type(screen.getByLabelText('E-mail'), email)
  await user.type(screen.getByLabelText('Senha'), password)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

afterEach(() => {
  endSession()
  tenant.slug = 'loja-a'
})

describe('Sign In', () => {
  it('should sign in to the store of the subdomain', async () => {
    vi.mocked(signIn).mockResolvedValue({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
    })
    renderSignIn()

    await submit('maria@loja-a.com', '123456')

    expect(signIn).toHaveBeenCalledWith(
      {
        tenantSlug: 'loja-a',
        email: 'maria@loja-a.com',
        password: '123456',
      },
      // TanStack Query passes its own context as the second argument
      expect.anything(),
    )
    expect(await screen.findByText('Painel')).toBeInTheDocument()
    expect(hasSession()).toBe(true)
  })

  it('should say when the email or the password is wrong', async () => {
    vi.mocked(signIn).mockRejectedValue(apiError(401))
    renderSignIn()

    await submit('maria@loja-a.com', 'errada')

    expect(
      await screen.findByText('E-mail ou senha incorretos.'),
    ).toBeInTheDocument()
    expect(hasSession()).toBe(false)
  })

  it('should say when the store still waits for approval', async () => {
    vi.mocked(signIn).mockRejectedValue(apiError(403))
    renderSignIn()

    await submit('maria@loja-a.com', '123456')

    expect(
      await screen.findByText(/Sua loja ainda está aguardando aprovação/),
    ).toBeInTheDocument()
    expect(hasSession()).toBe(false)
  })

  it('should go straight to the panel when already signed in', async () => {
    localStorage.setItem('consertiva-refresh-token', 'refresh-1')

    renderSignIn()

    expect(await screen.findByText('Painel')).toBeInTheDocument()
  })

  it('should sign in to the demo store with one click per role', async () => {
    tenant.slug = 'demo'
    vi.mocked(signIn).mockResolvedValue({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
    })
    renderSignIn()

    expect(screen.queryByLabelText('Senha')).toBeNull()
    expect(screen.getByText('consertiva-demo')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Entrar como dono/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Entrar como atendente/ }),
    ).toBeInTheDocument()

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: /Entrar como técnico/ }))

    expect(signIn).toHaveBeenCalledWith({
      tenantSlug: 'demo',
      email: 'tecnico@demo.consertiva.test',
      password: 'consertiva-demo',
    })
    expect(await screen.findByText('Painel')).toBeInTheDocument()
    expect(hasSession()).toBe(true)
  })

  it('should say when the demo store takes no more sign-ins for now', async () => {
    tenant.slug = 'demo'
    vi.mocked(signIn).mockRejectedValue(apiError(429))
    renderSignIn()

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: /Entrar como dono/ }))

    expect(
      await screen.findByText(
        'Muitas tentativas de acesso. Aguarde um minuto e tente novamente.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Entrar como dono/ }),
    ).toBeEnabled()
  })
})
