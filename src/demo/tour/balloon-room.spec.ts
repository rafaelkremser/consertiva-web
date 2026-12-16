import { BALLOON_ROOM, getScrollForBalloon, isTallTarget } from './balloon-room'

const SCREEN = 720

function target(top: number, height: number) {
  return { top, bottom: top + height, height }
}

describe('getScrollForBalloon', () => {
  it('should not scroll when the target has room below for the balloon', () => {
    expect(getScrollForBalloon(target(120, 200), SCREEN)).toBe(0)
  })

  it('should not scroll when the target has room above for the balloon', () => {
    expect(getScrollForBalloon(target(BALLOON_ROOM + 10, 200), SCREEN)).toBe(0)
  })

  it('should center a short target that is off the screen', () => {
    // From 900 down to the middle, (720 - 100) / 2 = 310
    expect(getScrollForBalloon(target(900, 100), SCREEN)).toBe(590)
  })

  it('should raise a target in view that leaves no room on either side', () => {
    // The revenue cards and chart of the dashboard on a 720 px screen: 181
    // above and 181 below, where the balloon needs 260. Raised to 102, it
    // leaves 720 - 102 - 358 = 260 below
    const scroll = getScrollForBalloon(target(181, 358), SCREEN)

    expect(scroll).toBe(79)
    expect(SCREEN - (181 - scroll + 358)).toBe(BALLOON_ROOM)
  })

  it('should bring down a target above the screen', () => {
    expect(getScrollForBalloon(target(-300, 100), SCREEN)).toBe(-610)
  })
})

describe('isTallTarget', () => {
  it('should tell a target with no room for the balloon on the screen', () => {
    expect(isTallTarget(SCREEN - BALLOON_ROOM, SCREEN)).toBe(false)
    expect(isTallTarget(SCREEN - BALLOON_ROOM + 1, SCREEN)).toBe(true)
  })
})
