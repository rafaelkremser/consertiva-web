import { onlyDigits } from '@/lib/format'

// A phone in Brazil: the two-digit area code, then 8 digits for a landline
// or 9 for a mobile, which always starts with 9
const MAX_DIGITS = 11

// Known from the first digit after the area code, so the hyphen is in its
// place from the start and does not jump when the last digit comes in
function isMobile(digits: string) {
  return digits.length === MAX_DIGITS || digits[2] === '9'
}

// The area code and the number, with nothing missing
export function isCompletePhone(digits: string) {
  return digits.length === (isMobile(digits) ? 11 : 10)
}

// "11987" -> "(11) 987". A number still being typed: each separator only
// shows up with the digit after it, so erasing never stops on one
export function formatPartialPhone(digits: string) {
  if (!digits) {
    return ''
  }

  if (digits.length <= 2) {
    return `(${digits}`
  }

  const prefixEnd = isMobile(digits) ? 7 : 6
  const prefix = digits.slice(2, prefixEnd)
  const suffix = digits.slice(prefixEnd)

  return `(${digits.slice(0, 2)}) ${prefix}${suffix && `-${suffix}`}`
}

// Where the cursor goes to sit right after the first `count` digits
function caretAfterDigits(text: string, count: number) {
  if (count === 0) {
    const firstDigit = text.search(/\d/)

    return firstDigit === -1 ? text.length : firstDigit
  }

  let seen = 0

  for (let index = 0; index < text.length; index++) {
    if (/\d/.test(text[index]) && ++seen === count) {
      return index + 1
    }
  }

  return text.length
}

interface PhoneEdit {
  // The field's text after the edit, and where the edit left the cursor
  value: string
  caret: number
  // The text before the edit, unknown if the field was never focused
  previous?: string
  // From the input event: "insertText" for a key, "insertFromPaste"...
  inputType?: string
  // What the edit inserted, if it inserted anything
  data?: string | null
}

// What a phone field shows after an edit, and where its cursor goes. The
// cursor keeps the same digits before it, wherever the separators move
export function maskPhone(edit: PhoneEdit) {
  let before = onlyDigits(edit.value.slice(0, edit.caret))
  let after = onlyDigits(edit.value.slice(edit.caret))
  const inputType = edit.inputType ?? ''

  // Erasing a separator alone takes the digit next to it too. Otherwise
  // the separator would come back and the cursor would be stuck behind it
  const onlySeparatorErased =
    edit.previous !== undefined &&
    onlyDigits(edit.previous).length === before.length + after.length

  if (onlySeparatorErased && /^delete.*Backward$/.test(inputType)) {
    before = before.slice(0, -1)
  } else if (onlySeparatorErased && /^delete.*Forward$/.test(inputType)) {
    after = after.slice(1)
  }

  // A number pasted or filled in by the browser may bring the country code
  const isKeystroke = inputType === 'insertText' && edit.data?.length === 1

  if (
    !isKeystroke &&
    before.length + after.length > MAX_DIGITS &&
    before.startsWith('55')
  ) {
    before = before.slice(2)
  }

  // Past the limit, what was just typed or pasted, right before the cursor,
  // is left out, so a full number stays as it was
  const excess = before.length + after.length - MAX_DIGITS

  if (excess > 0) {
    before = before.slice(0, Math.max(before.length - excess, 0))
  }

  const digits = (before + after).slice(0, MAX_DIGITS)
  const value = formatPartialPhone(digits)

  return {
    value,
    caret: caretAfterDigits(value, Math.min(before.length, digits.length)),
  }
}
