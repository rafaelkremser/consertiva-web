import {
  getTourProgress,
  hasSeenTour,
  nextTourStep,
  startTour,
  stopTour,
} from './tour-store'

afterEach(() => {
  stopTour()
  localStorage.clear()
  sessionStorage.clear()
})

describe('Tour store', () => {
  it('should start a role from the first step and remember it was seen', () => {
    expect(hasSeenTour('TECHNICIAN')).toBe(false)

    startTour('TECHNICIAN')

    expect(getTourProgress()).toEqual({ role: 'TECHNICIAN', index: 0 })
    expect(hasSeenTour('TECHNICIAN')).toBe(true)
    expect(hasSeenTour('OWNER')).toBe(false)
  })

  it('should go step by step until it stops', () => {
    startTour('OWNER')
    nextTourStep()
    nextTourStep()

    expect(getTourProgress()).toEqual({ role: 'OWNER', index: 2 })

    stopTour()
    nextTourStep()

    expect(getTourProgress()).toBeNull()
    // Seen even if stopped halfway, so it does not start again by itself
    expect(hasSeenTour('OWNER')).toBe(true)
  })

  it('should keep the step in the tab, for a reload to go on from it', async () => {
    startTour('RECEPTIONIST')
    nextTourStep()

    vi.resetModules()
    const reloaded = await import('./tour-store')

    expect(reloaded.getTourProgress()).toEqual({
      role: 'RECEPTIONIST',
      index: 1,
    })
  })

  it('should ignore what it cannot read', async () => {
    sessionStorage.setItem('consertiva-demo-tour', '{"role":"ADMIN","index":0}')
    localStorage.setItem('consertiva-demo-tour-seen', 'not json')

    vi.resetModules()
    const reloaded = await import('./tour-store')

    expect(reloaded.getTourProgress()).toBeNull()
    expect(reloaded.hasSeenTour('OWNER')).toBe(false)
  })
})
