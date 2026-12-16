import {
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentProps,
  type FocusEvent,
  type SyntheticEvent,
} from 'react'

import { Input } from '@/components/ui/input'
import { maskMoney } from '@/lib/money'
import { cn } from '@/lib/utils'

type MoneyInputProps = Omit<ComponentProps<'input'>, 'type' | 'inputMode'>

// The cursor stays after the last digit, where the next one comes in. A
// selection is left alone, so typing over it still replaces it
function keepCaretAtEnd(input: HTMLInputElement) {
  const end = input.value.length

  if (
    input.selectionStart === input.selectionEnd &&
    input.selectionEnd !== end
  ) {
    input.setSelectionRange(end, end)
  }
}

// A money field filled like a bank app's: each digit comes in from the right,
// so typing 1, 5, 0, 0, 0 shows "150,00". It stays uncontrolled, so
// react-hook-form's register works as with an <Input>, and the form gets the
// formatted text ("1.234,56"), which parseMoney reads
export function MoneyInput({
  className,
  onChange,
  onFocus,
  onPaste,
  onSelect,
  ...props
}: MoneyInputProps) {
  // The text before each edit, to restore it when an edit is left out
  const previous = useRef('')
  // The clipboard's text, from the paste event to the change it causes
  const pasted = useRef<string>(undefined)

  function handleFocus(event: FocusEvent<HTMLInputElement>) {
    previous.current = event.currentTarget.value
    onFocus?.(event)
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    pasted.current = event.clipboardData.getData('text')
    onPaste?.(event)
  }

  function handleSelect(event: SyntheticEvent<HTMLInputElement>) {
    keepCaretAtEnd(event.currentTarget)
    onSelect?.(event)
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const { inputType } = event.nativeEvent as Partial<InputEvent>

    input.value = maskMoney({
      value: input.value,
      previous: previous.current,
      inputType,
      pasted: pasted.current,
    })
    pasted.current = undefined
    previous.current = input.value

    // Moving the cursor of a field that is not focused would focus it
    if (input.ownerDocument.activeElement === input) {
      input.setSelectionRange(input.value.length, input.value.length)
    }

    onChange?.(event)
  }

  return (
    <div className="relative">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-base text-muted-foreground md:text-sm"
      >
        R$
      </span>
      <Input
        {...props}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        className={cn('pl-9 tabular-nums', className)}
        onChange={handleChange}
        onFocus={handleFocus}
        onPaste={handlePaste}
        onSelect={handleSelect}
      />
    </div>
  )
}
