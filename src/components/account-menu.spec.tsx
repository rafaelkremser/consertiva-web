import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { changePassword } from '@/api/change-password'
import { getTenant } from '@/api/get-tenant'
import { getUser } from '@/api/get-user'

import { apiError } from '../../test/api-error'
import { makeUser } from '../../test/factories'
import { renderWithProviders } from '../../test/render-with-providers'
import { AccountMenu } from './account-menu'

vi.mock('@/api/change-password', () => ({ changePassword: vi.fn() }))
vi.mock('@/api/get-tenant', () => ({ getTenant: vi.fn() }))
vi.mock('@/api/get-user', () => ({ getUser: vi.fn() }))

const tenant = vi.hoisted(() => ({ slug: null as string | null }))

vi.mock('@/lib/tenant', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/tenant')>()),
  getCurrentTenantSlug: () => tenant.slug,
}))

afterEach(() => {
  tenant.slug = null
})

beforeEach(() => {
  vi.mocked(getTenant).mockResolvedValue({
    id: 'loja-1',
    name: 'Oficina Demo',
    slug: 'oficina-demo',
  } as Awaited<ReturnType<typeof getTenant>>)
  vi.mocked(getUser).mockResolvedValue(makeUser({ name: 'Rafaela Dona' }))
})

async function openPasswordDialog() {
  const user = userEvent.setup()
  renderWithProviders(<AccountMenu />)

  await user.click(await screen.findByRole('button', { name: /Oficina Demo/ }))
  await user.click(screen.getByRole('menuitem', { name: 'Alterar senha' }))

  return { user, dialog: within(screen.getByRole('dialog')) }
}

describe('AccountMenu', () => {
  it('should change the password after checking the new one twice', async () => {
    vi.mocked(changePassword).mockResolvedValue()
    const { user, dialog } = await openPasswordDialog()

    await user.type(dialog.getByLabelText('Senha atual'), 'antiga-1')
    await user.type(dialog.getByLabelText('Nova senha'), 'nova-senha')
    await user.type(dialog.getByLabelText('Repita a nova senha'), 'nova-sneha')
    await user.click(dialog.getByRole('button', { name: 'Alterar senha' }))

    expect(
      await dialog.findByText('A confirmação está diferente da nova senha.'),
    ).toBeInTheDocument()
    expect(changePassword).not.toHaveBeenCalled()

    await user.clear(dialog.getByLabelText('Repita a nova senha'))
    await user.type(dialog.getByLabelText('Repita a nova senha'), 'nova-senha')
    await user.click(dialog.getByRole('button', { name: 'Alterar senha' }))

    expect(changePassword).toHaveBeenCalledWith(
      { currentPassword: 'antiga-1', newPassword: 'nova-senha' },
      expect.anything(),
    )
    expect(
      await screen.findByText(
        'Senha alterada. Use a nova senha no próximo acesso.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('should not send a new password shorter than 8 characters', async () => {
    const { user, dialog } = await openPasswordDialog()

    await user.type(dialog.getByLabelText('Senha atual'), 'antiga-1')
    await user.type(dialog.getByLabelText('Nova senha'), '1234567')
    await user.type(dialog.getByLabelText('Repita a nova senha'), '1234567')
    await user.click(dialog.getByRole('button', { name: 'Alterar senha' }))

    expect(
      await dialog.findByText('A senha precisa ter pelo menos 8 caracteres.'),
    ).toBeInTheDocument()
    expect(changePassword).not.toHaveBeenCalled()
  })

  it('should say when the current password is wrong', async () => {
    vi.mocked(changePassword).mockRejectedValue(apiError(403))
    const { user, dialog } = await openPasswordDialog()

    await user.type(dialog.getByLabelText('Senha atual'), 'chute')
    await user.type(dialog.getByLabelText('Nova senha'), 'nova-senha')
    await user.type(dialog.getByLabelText('Repita a nova senha'), 'nova-senha')
    await user.click(dialog.getByRole('button', { name: 'Alterar senha' }))

    expect(
      await dialog.findByText('A senha atual está incorreta.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('should keep the demo accounts with their public password', async () => {
    tenant.slug = 'demo'
    const user = userEvent.setup()
    renderWithProviders(<AccountMenu />)

    await user.click(
      await screen.findByRole('button', { name: /Oficina Demo/ }),
    )

    expect(screen.getByRole('menuitem', { name: 'Sair' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Alterar senha' })).toBeNull()
  })
})
