// Room the balloon needs beside its target: about its height, the gap to the
// target and the space kept from the edge of the screen
export const BALLOON_ROOM = 260

// How close to the edges of the screen a target may sit and still count as
// in view
export const VIEW_MARGIN = 96

interface TargetRect {
  top: number
  bottom: number
  height: number
}

// A balloon beside a target taller than this (a whole form) would end up off
// the screen, so it waits in the corner instead
export function isTallTarget(height: number, viewportHeight: number) {
  return height > viewportHeight - BALLOON_ROOM
}

// How far to scroll so that a target the balloon points at shows with room
// for the balloon below or above it. Zero when it already has that room
export function getScrollForBalloon(rect: TargetRect, viewportHeight: number) {
  const isInView =
    rect.top >= VIEW_MARGIN && rect.bottom <= viewportHeight - VIEW_MARGIN
  const hasRoom =
    rect.bottom <= viewportHeight - BALLOON_ROOM || rect.top >= BALLOON_ROOM

  if (isInView && hasRoom) {
    return 0
  }

  // Centered, or higher up when the middle leaves no room below it
  const top = Math.min(
    (viewportHeight - rect.height) / 2,
    viewportHeight - BALLOON_ROOM - rect.height,
  )

  return rect.top - Math.max(top, 0)
}
