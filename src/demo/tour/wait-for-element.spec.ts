import { waitForElement } from './wait-for-element'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('waitForElement', () => {
  it('should find an element already on the page', async () => {
    document.body.innerHTML = '<button data-tour="save">Salvar</button>'

    expect(
      await waitForElement('[data-tour="save"]', { timeout: 50 }),
    ).toHaveTextContent('Salvar')
  })

  it('should wait for an element that shows up later', async () => {
    setTimeout(() => {
      document.body.innerHTML = '<div><p data-tour="list">Lista</p></div>'
    }, 20)

    expect(
      await waitForElement('[data-tour="list"]', { timeout: 1000 }),
    ).toHaveTextContent('Lista')
  })

  it('should give up after the timeout', async () => {
    expect(await waitForElement('[data-tour="never"]', { timeout: 30 })).toBe(
      null,
    )
  })

  it('should stop when the signal aborts', async () => {
    const controller = new AbortController()
    const waiting = waitForElement('[data-tour="never"]', {
      timeout: 10_000,
      signal: controller.signal,
    })

    controller.abort()

    expect(await waiting).toBeNull()
  })
})
