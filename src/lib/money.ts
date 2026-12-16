import { onlyDigits } from '@/lib/format'

// Up to R$ 99.999.999,99, what the database columns hold: 10 digits,
// counting the cents
const MAX_DIGITS = 10
export const MAX_AMOUNT = 99_999_999.99

// The quantity times the unit price, an item's total, is stored too. In
// cents: in floating point, 41 times 2.439.024,39, exactly the limit, would
// come out a little over it
export function fitsItemTotal(quantity: number, unitPrice: number) {
  return Math.round(unitPrice * 100) * quantity <= Math.round(MAX_AMOUNT * 100)
}

// "123456" -> "1.234,56": digits read as cents, as a bank app shows them
export function formatCents(digits: string) {
  const padded = digits.replace(/^0+/, '').padStart(3, '0')
  const reais = padded.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

  return `${reais},${padded.slice(-2)}`
}

// "R$ 1.234,56", "1234.5" or "150" -> the cents as digits: "123456",
// "123450" and "15000". A comma or a dot with one or two digits after it, at
// the end, starts the cents; any other one groups thousands, as in "1.500".
// Null when the text has no digit
export function pastedCents(text: string) {
  const amount = text.replace(/[^\d.,]/g, '')

  if (!/\d/.test(amount)) {
    return null
  }

  const withCents = /^(.*)[.,](\d{1,2})$/.exec(amount)

  return withCents
    ? onlyDigits(withCents[1]) + withCents[2].padEnd(2, '0')
    : `${onlyDigits(amount)}00`
}

interface MoneyEdit {
  // The field's text after the edit, and before it
  value: string
  previous: string
  // From the input event: "insertText" for a key, "deleteContentBackward"
  // for Backspace, "insertFromPaste"...
  inputType?: string
  // The text pasted, when the edit is a paste
  pasted?: string
}

// What a money field shows after an edit. Each digit typed comes in from the
// right, as the cents, and pushes the others left: 1, 5, 0, 0, 0 gives
// "150,00", and Backspace takes the last digit out
export function maskMoney({
  value,
  previous,
  inputType = '',
  pasted,
}: MoneyEdit) {
  // A paste replaces the amount, read the way people write it
  const digits =
    inputType === 'insertFromPaste' && pasted !== undefined
      ? pastedCents(pasted)
      : onlyDigits(value)

  if (digits === null) {
    return previous
  }

  const significant = digits.replace(/^0+/, '')

  // Past the limit, the edit is left out, so the amount stays as it was
  if (significant.length > MAX_DIGITS) {
    return previous
  }

  // A zero typed is an amount, R$ 0,00. Erasing down to zero empties the
  // field instead, so an optional amount can be left blank
  if (!significant) {
    return digits && !inputType.startsWith('delete') ? '0,00' : ''
  }

  return formatCents(significant)
}
