import { formatPartialPhone, isCompletePhone, maskPhone } from './phone'

// Where the cursor is, marked with "|": "(11) 98|7" -> { value, caret }
function at(marked: string) {
  return { value: marked.replace('|', ''), caret: marked.indexOf('|') }
}

function type(marked: string, key: string) {
  const { value, caret } = at(marked)

  return maskPhone({
    value: value.slice(0, caret) + key + value.slice(caret),
    caret: caret + key.length,
    previous: value,
    inputType: 'insertText',
    data: key,
  })
}

function paste(marked: string, text: string) {
  const { value, caret } = at(marked)

  return maskPhone({
    value: value.slice(0, caret) + text + value.slice(caret),
    caret: caret + text.length,
    previous: value,
    inputType: 'insertFromPaste',
    data: null,
  })
}

// Backspace: the browser erases the character before the cursor
function erase(marked: string) {
  const { value, caret } = at(marked)

  return maskPhone({
    value: value.slice(0, caret - 1) + value.slice(caret),
    caret: caret - 1,
    previous: value,
    inputType: 'deleteContentBackward',
  })
}

// Delete: the browser erases the character after the cursor
function eraseForward(marked: string) {
  const { value, caret } = at(marked)

  return maskPhone({
    value: value.slice(0, caret) + value.slice(caret + 1),
    caret,
    previous: value,
    inputType: 'deleteContentForward',
  })
}

function marked({ value, caret }: { value: string; caret: number }) {
  return `${value.slice(0, caret)}|${value.slice(caret)}`
}

describe('formatPartialPhone', () => {
  it.each([
    ['', ''],
    ['1', '(1'],
    ['11', '(11'],
    ['119', '(11) 9'],
    ['1198765', '(11) 98765'],
    ['11987654', '(11) 98765-4'],
    ['11987654321', '(11) 98765-4321'],
    ['113', '(11) 3'],
    ['113456', '(11) 3456'],
    ['1134567', '(11) 3456-7'],
    ['1134567890', '(11) 3456-7890'],
  ])('should show %s as "%s"', (digits, expected) => {
    expect(formatPartialPhone(digits)).toBe(expected)
  })

  it('should show 11 digits as a mobile, whatever they start with', () => {
    expect(formatPartialPhone('11876543210')).toBe('(11) 87654-3210')
  })
})

describe('isCompletePhone', () => {
  it.each([
    ['11987654321', true],
    ['1134567890', true],
    ['00900000001', true],
    ['1198765432', false],
    ['113456789', false],
    ['987654321', false],
    ['', false],
  ])('should take %s as %s', (digits, expected) => {
    expect(isCompletePhone(digits)).toBe(expected)
  })
})

describe('maskPhone', () => {
  it('should format each digit as it is typed', () => {
    let field = '|'

    for (const key of '11987654321') {
      field = marked(type(field, key))
    }

    expect(field).toBe('(11) 98765-4321|')
  })

  it('should keep the hyphen of a mobile in place from the first digit', () => {
    expect(marked(type('(11) 9876|', '5'))).toBe('(11) 98765|')
    expect(marked(type('(11) 98765|', '4'))).toBe('(11) 98765-4|')
  })

  it('should keep the cursor after the digit typed in the middle', () => {
    expect(marked(type('(11) 9|765-4321', '8'))).toBe('(11) 98|765-4321')
  })

  it('should leave a full number as it is', () => {
    expect(marked(type('(11) 98765-4321|', '0'))).toBe('(11) 98765-4321|')
    expect(marked(type('(11) 987|65-4321', '0'))).toBe('(11) 987|65-4321')
  })

  it('should leave out the digits a paste brings past the limit', () => {
    expect(marked(paste('|', '11 98765-4321 ramal 22'))).toBe(
      '(11) 98765-4321|',
    )
  })

  it.each(['+55 11 98765-4321', '5511987654321', '+55 (11) 98765-4321'])(
    'should drop the country code from "%s"',
    (text) => {
      expect(marked(paste('|', text))).toBe('(11) 98765-4321|')
    },
  )

  it('should drop the country code from a landline', () => {
    expect(marked(paste('|', '+55 11 3456-7890'))).toBe('(11) 3456-7890|')
  })

  it('should keep the area code 55 when its number is typed', () => {
    let field = '|'

    for (const key of '559912345678') {
      field = marked(type(field, key))
    }

    expect(field).toBe('(55) 99123-4567|')
  })

  it('should keep the made-up numbers of the demo store, with area code 00', () => {
    expect(marked(paste('|', '(00) 90000-0001'))).toBe('(00) 90000-0001|')
  })

  it('should erase the digit before a separator, not just the separator', () => {
    expect(marked(erase('(11) 98765-|4321'))).toBe('(11) 9876|4-321')
    expect(marked(erase('(11) |98765'))).toBe('(1|9) 8765')
  })

  it('should erase the digit after a separator with Delete', () => {
    expect(marked(eraseForward('(11|) 98765-4321'))).toBe('(11|) 8765-4321')
    expect(marked(eraseForward('(11) 98765|-4321'))).toBe('(11) 98765|-321')
  })

  it('should erase digits one by one down to an empty field', () => {
    let field = '(11) 98765-4321|'

    for (let index = 0; index < 11; index++) {
      field = marked(erase(field))
    }

    expect(field).toBe('|')
  })

  it('should not erase a digit when it cannot tell what was there before', () => {
    const masked = maskPhone({
      value: '(11) 987654321',
      caret: 10,
      inputType: 'deleteContentBackward',
    })

    expect(marked(masked)).toBe('(11) 98765|-4321')
  })
})
