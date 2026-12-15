import {
  useRef,
  type ChangeEvent,
  type ComponentProps,
  type FocusEvent,
} from 'react'

import { Input } from '@/components/ui/input'
import { maskPhone } from '@/lib/phone'

type PhoneInputProps = Omit<ComponentProps<'input'>, 'type' | 'inputMode'>

// A phone field that formats the number as it is typed, as "(11) 98765-4321".
// It stays uncontrolled, so react-hook-form's register works as with an
// <Input>, and the form gets the formatted text
export function PhoneInput({ onChange, onFocus, ...props }: PhoneInputProps) {
  // The text before each edit, to tell when an edit only erased a separator
  const previous = useRef<string>(undefined)

  function handleFocus(event: FocusEvent<HTMLInputElement>) {
    previous.current = event.currentTarget.value
    onFocus?.(event)
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const { inputType, data } = event.nativeEvent as Partial<InputEvent>

    const masked = maskPhone({
      value: input.value,
      caret: input.selectionStart ?? input.value.length,
      previous: previous.current,
      inputType,
      data,
    })

    input.value = masked.value
    previous.current = masked.value

    // Moving the cursor of a field that is not focused would focus it
    if (input.ownerDocument.activeElement === input) {
      input.setSelectionRange(masked.caret, masked.caret)
    }

    onChange?.(event)
  }

  return (
    <Input
      {...props}
      type="tel"
      inputMode="tel"
      onChange={handleChange}
      onFocus={handleFocus}
    />
  )
}
