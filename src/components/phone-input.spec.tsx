import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm } from 'react-hook-form'

import { PhoneInput } from './phone-input'

function Form({ onSubmit }: { onSubmit: (data: { phone: string }) => void }) {
  const { register, handleSubmit } = useForm({
    defaultValues: { phone: '' },
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <label htmlFor="phone">Telefone</label>
      <PhoneInput id="phone" {...register('phone')} />
      <button type="submit">Salvar</button>
    </form>
  )
}

function renderForm() {
  const onSubmit = vi.fn()
  render(<Form onSubmit={onSubmit} />)

  return { onSubmit, input: screen.getByLabelText('Telefone') }
}

describe('PhoneInput', () => {
  it('should format the number as it is typed', async () => {
    const user = userEvent.setup()
    const { input } = renderForm()

    await user.type(input, '1198765')
    expect(input).toHaveValue('(11) 98765')

    await user.type(input, '4321')
    expect(input).toHaveValue('(11) 98765-4321')
  })

  it('should give the form the formatted number', async () => {
    const user = userEvent.setup()
    const { input, onSubmit } = renderForm()

    await user.type(input, '1134567890')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(onSubmit).toHaveBeenCalledWith(
      { phone: '(11) 3456-7890' },
      expect.anything(),
    )
  })

  it('should not take a digit past a full number', async () => {
    const user = userEvent.setup()
    const { input } = renderForm()

    await user.type(input, '119876543210')

    expect(input).toHaveValue('(11) 98765-4321')
  })

  it('should erase digits across the separators with Backspace', async () => {
    const user = userEvent.setup()
    const { input } = renderForm()

    await user.type(input, '11987654321')

    // The cursor right after the hyphen
    await user.keyboard('{ArrowLeft>4/}{Backspace}')
    expect(input).toHaveValue('(11) 98764-321')
    expect(input).toHaveProperty('selectionStart', 9)

    await user.keyboard('{End}{Backspace>10/}')
    expect(input).toHaveValue('')
  })

  it('should drop the country code from a pasted number', async () => {
    const user = userEvent.setup()
    const { input } = renderForm()

    await user.click(input)
    await user.paste('+55 11 98765-4321')

    expect(input).toHaveValue('(11) 98765-4321')
  })

  it('should open the phone keypad on a phone', () => {
    const { input } = renderForm()

    expect(input).toHaveAttribute('type', 'tel')
    expect(input).toHaveAttribute('inputmode', 'tel')
  })
})
