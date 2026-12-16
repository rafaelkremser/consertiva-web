import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm } from 'react-hook-form'

import { MoneyInput } from './money-input'

function Form({
  defaultValue = '',
  onSubmit,
}: {
  defaultValue?: string
  onSubmit: (data: { amount: string }) => void
}) {
  const { register, handleSubmit } = useForm({
    defaultValues: { amount: defaultValue },
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <label htmlFor="amount">Valor</label>
      <MoneyInput id="amount" {...register('amount')} />
      <button type="submit">Salvar</button>
    </form>
  )
}

function renderForm(defaultValue?: string) {
  const onSubmit = vi.fn()
  render(<Form defaultValue={defaultValue} onSubmit={onSubmit} />)

  return { onSubmit, input: screen.getByLabelText('Valor') }
}

describe('MoneyInput', () => {
  it('should bring the digits in from the right as they are typed', async () => {
    const user = userEvent.setup()
    const { input } = renderForm()

    await user.type(input, '1')
    expect(input).toHaveValue('0,01')

    await user.type(input, '5')
    expect(input).toHaveValue('0,15')

    await user.type(input, '000')
    expect(input).toHaveValue('150,00')

    await user.type(input, '0')
    expect(input).toHaveValue('1.500,00')
  })

  it('should give the form the formatted amount', async () => {
    const user = userEvent.setup()
    const { input, onSubmit } = renderForm()

    await user.type(input, '123456')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(onSubmit).toHaveBeenCalledWith(
      { amount: '1.234,56' },
      expect.anything(),
    )
  })

  it('should take the last digit out on Backspace, down to an empty field', async () => {
    const user = userEvent.setup()
    const { input } = renderForm('189,90')

    await user.type(input, '{Backspace}')
    expect(input).toHaveValue('18,99')

    await user.type(input, '{Backspace}{Backspace}{Backspace}{Backspace}')
    expect(input).toHaveValue('')
  })

  it('should add the digit at the end wherever the click left the cursor', async () => {
    const user = userEvent.setup()
    const { input } = renderForm('150,00')

    await user.pointer({ target: input, offset: 1, keys: '[MouseLeft]' })
    await user.keyboard('5')

    expect(input).toHaveValue('1.500,05')
  })

  it('should replace the amount when all of it is selected', async () => {
    const user = userEvent.setup()
    const { input } = renderForm('150,00')

    await user.tripleClick(input)
    await user.keyboard('9')

    expect(input).toHaveValue('0,09')
  })

  it('should read an amount pasted as people write it', async () => {
    const user = userEvent.setup()
    const { input } = renderForm('1,50')

    await user.click(input)
    await user.paste('R$ 1.234,5')

    expect(input).toHaveValue('1.234,50')
  })

  it('should open the number keyboard on a phone', () => {
    const { input } = renderForm()

    expect(input).toHaveAttribute('inputmode', 'numeric')
  })
})
