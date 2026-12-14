import { useSyncExternalStore } from 'react'

import { DEMO_ACCOUNTS, type DemoRole } from '../demo'

// Where the tour is: per tab, so a reload goes on from the same step
const PROGRESS_KEY = 'consertiva-demo-tour'
// The roles whose tour already started once in this browser, which then does
// not start again by itself
const SEEN_KEY = 'consertiva-demo-tour-seen'

export interface TourProgress {
  role: DemoRole
  index: number
}

function isRole(value: unknown): value is DemoRole {
  return DEMO_ACCOUNTS.some((account) => account.role === value)
}

function readProgress(): TourProgress | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(PROGRESS_KEY) ?? 'null')

    return isRole(value?.role) && Number.isInteger(value?.index)
      ? { role: value.role, index: value.index }
      : null
  } catch {
    return null
  }
}

function readSeen(): DemoRole[] {
  try {
    const value = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]')

    return Array.isArray(value) ? value.filter(isRole) : []
  } catch {
    return []
  }
}

let progress = readProgress()
const listeners = new Set<() => void>()

function setProgress(next: TourProgress | null) {
  progress = next

  if (next) {
    sessionStorage.setItem(PROGRESS_KEY, JSON.stringify(next))
  } else {
    sessionStorage.removeItem(PROGRESS_KEY)
  }

  listeners.forEach((listener) => listener())
}

export function getTourProgress() {
  return progress
}

export function hasSeenTour(role: DemoRole) {
  return readSeen().includes(role)
}

export function startTour(role: DemoRole) {
  if (!hasSeenTour(role)) {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...readSeen(), role]))
  }

  setProgress({ role, index: 0 })
}

export function nextTourStep() {
  if (progress) {
    setProgress({ ...progress, index: progress.index + 1 })
  }
}

export function stopTour() {
  setProgress(null)
}

function subscribe(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export function useTourProgress() {
  return useSyncExternalStore(subscribe, getTourProgress)
}
