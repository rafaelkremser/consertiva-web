import { render } from '@testing-library/react'

import { ThemeProvider } from './theme-provider'

const STORAGE_KEY = 'consertiva-theme'

function prefersDark(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches, media: query })),
  )
}

afterEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove('light', 'dark')
  vi.unstubAllGlobals()
})

describe('ThemeProvider', () => {
  it('should start light even when the system prefers dark', () => {
    prefersDark(true)

    render(<ThemeProvider storageKey={STORAGE_KEY}>painel</ThemeProvider>)

    expect(document.documentElement).toHaveClass('light')
    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('should keep the theme the person picked', () => {
    prefersDark(false)
    localStorage.setItem(STORAGE_KEY, 'dark')

    render(<ThemeProvider storageKey={STORAGE_KEY}>painel</ThemeProvider>)

    expect(document.documentElement).toHaveClass('dark')
  })

  it('should follow the system when the person picked it', () => {
    prefersDark(true)
    localStorage.setItem(STORAGE_KEY, 'system')

    render(<ThemeProvider storageKey={STORAGE_KEY}>painel</ThemeProvider>)

    expect(document.documentElement).toHaveClass('dark')
  })
})
