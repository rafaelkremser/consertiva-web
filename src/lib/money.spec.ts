import {
  fitsItemTotal,
  formatCents,
  MAX_AMOUNT,
  maskMoney,
  pastedCents,
} from './money'

describe('formatCents', () => {
  it('should read the digits as cents', () => {
    expect(formatCents('5')).toEqual('0,05')
    expect(formatCents('15')).toEqual('0,15')
    expect(formatCents('150')).toEqual('1,50')
    expect(formatCents('15000')).toEqual('150,00')
  })

  it('should group the thousands', () => {
    expect(formatCents('123456')).toEqual('1.234,56')
    expect(formatCents('9999999999')).toEqual('99.999.999,99')
  })

  it('should leave out leading zeros', () => {
    expect(formatCents('0005')).toEqual('0,05')
    expect(formatCents('000')).toEqual('0,00')
  })
})

describe('pastedCents', () => {
  it('should read an amount as people write it', () => {
    expect(pastedCents('R$ 1.234,56')).toEqual('123456')
    expect(pastedCents('1234,5')).toEqual('123450')
    expect(pastedCents('1234.5')).toEqual('123450')
    expect(pastedCents('1,234.56')).toEqual('123456')
  })

  it('should read a number without cents as reais', () => {
    expect(pastedCents('150')).toEqual('15000')
    expect(pastedCents('1.500')).toEqual('150000')
  })

  it('should give nothing for a text without digits', () => {
    expect(pastedCents('valor')).toBeNull()
  })
})

describe('maskMoney', () => {
  it('should bring each digit typed in from the right', () => {
    expect(
      maskMoney({ value: '1', previous: '', inputType: 'insertText' }),
    ).toEqual('0,01')
    expect(
      maskMoney({ value: '0,015', previous: '0,01', inputType: 'insertText' }),
    ).toEqual('0,15')
    expect(
      maskMoney({ value: '1,500', previous: '1,50', inputType: 'insertText' }),
    ).toEqual('15,00')
    expect(
      maskMoney({
        value: '150,000',
        previous: '150,00',
        inputType: 'insertText',
      }),
    ).toEqual('1.500,00')
  })

  it('should take the last digit out on Backspace', () => {
    expect(
      maskMoney({
        value: '1.500,0',
        previous: '1.500,00',
        inputType: 'deleteContentBackward',
      }),
    ).toEqual('150,00')
  })

  it('should empty the field when the last digit is erased', () => {
    expect(
      maskMoney({
        value: '0,0',
        previous: '0,01',
        inputType: 'deleteContentBackward',
      }),
    ).toEqual('')
    expect(
      maskMoney({
        value: '0,0',
        previous: '0,00',
        inputType: 'deleteContentBackward',
      }),
    ).toEqual('')
  })

  it('should take a zero typed as an amount', () => {
    expect(
      maskMoney({ value: '0', previous: '', inputType: 'insertText' }),
    ).toEqual('0,00')
    expect(
      maskMoney({ value: '0,000', previous: '0,00', inputType: 'insertText' }),
    ).toEqual('0,00')
  })

  it('should ignore what is not a digit', () => {
    expect(
      maskMoney({ value: '1,50,', previous: '1,50', inputType: 'insertText' }),
    ).toEqual('1,50')
    expect(
      maskMoney({ value: 'a', previous: '', inputType: 'insertText' }),
    ).toEqual('')
  })

  it('should not take a digit past the limit', () => {
    expect(
      maskMoney({
        value: '99.999.999,991',
        previous: '99.999.999,99',
        inputType: 'insertText',
      }),
    ).toEqual('99.999.999,99')
  })

  it('should replace the amount with one pasted', () => {
    expect(
      maskMoney({
        value: '1,50R$ 1.234,5',
        previous: '1,50',
        inputType: 'insertFromPaste',
        pasted: 'R$ 1.234,5',
      }),
    ).toEqual('1.234,50')
  })

  it('should keep the amount when the text pasted has no digit', () => {
    expect(
      maskMoney({
        value: '1,50abc',
        previous: '1,50',
        inputType: 'insertFromPaste',
        pasted: 'abc',
      }),
    ).toEqual('1,50')
  })

  it('should keep the amount when the one pasted is past the limit', () => {
    expect(
      maskMoney({
        value: '1,50123456789,00',
        previous: '1,50',
        inputType: 'insertFromPaste',
        pasted: '123456789,00',
      }),
    ).toEqual('1,50')
  })
})

describe('fitsItemTotal', () => {
  it('should take an item whose total fits, down to the cent', () => {
    expect(fitsItemTotal(1, MAX_AMOUNT)).toBe(true)
    expect(fitsItemTotal(3, 33_333_333.33)).toBe(true)
    expect(fitsItemTotal(41, 2_439_024.39)).toBe(true)

    expect(fitsItemTotal(3, 33_333_333.34)).toBe(false)
    expect(fitsItemTotal(2, 50_000_000)).toBe(false)
  })
})
