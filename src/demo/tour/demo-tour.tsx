import { useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Popover } from 'radix-ui'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'

import { signIn } from '@/api/sign-in'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/hooks/use-current-user'
import { startSession } from '@/lib/session'

import {
  DEMO_PASSWORD,
  DEMO_TENANT_SLUG,
  type DemoRole,
  getDemoAccount,
  isDemoRole,
} from '../demo'
import { getScrollForBalloon, isTallTarget, VIEW_MARGIN } from './balloon-room'
import {
  isCustomerPage,
  isOrderPage,
  TARGET_TIMEOUT,
  TOURS,
  type TourStep,
} from './steps'
import {
  hasSeenTour,
  nextTourStep,
  startTour,
  stopTour,
  useTourProgress,
} from './tour-store'
import { waitForElement } from './wait-for-element'

// The guided tour of the demo store, one per role. Each step goes to its page,
// waits for its target and points at it with a balloon. The balloon does not
// block the page: the visitor clicks and fills in the real screens, and the
// tour moves on when they get there or save the change the step asks for

// Radix puts these over the page. While one is open the balloon steps aside,
// and comes back when it closes
const OVERLAY_SELECTOR =
  '[role="dialog"]:not([data-tour-balloon]), [role="alertdialog"], [role="menu"], [role="listbox"]'

// How long a step that waits for a change lets the screen finish what it does
// after saving, before the next step starts
const AFTER_SAVE_DELAY = 400

// A target that leaves the page (the visitor went elsewhere) for this long
// gives way to a balloon at the bottom, with the way to skip the step
const LOST_AFTER = 1000

// The last order and customer pages opened, for the steps that go on there
const visited = {
  lastOrderPath: null as string | null,
  lastCustomerPath: null as string | null,
}

function rememberPage(pathname: string) {
  if (isOrderPage(pathname)) {
    visited.lastOrderPath = pathname
  }

  if (isCustomerPage(pathname)) {
    visited.lastCustomerPath = pathname
  }
}

function targetSelector(target: string) {
  return `[data-tour="${target}"]`
}

function isOverlayOpen() {
  return document.querySelector(OVERLAY_SELECTOR) !== null
}

function useOverlayOpen() {
  const [isOpen, setIsOpen] = useState(isOverlayOpen)

  useEffect(() => {
    const observer = new MutationObserver(() => setIsOpen(isOverlayOpen()))
    observer.observe(document.body, { childList: true, subtree: true })

    return () => observer.disconnect()
  }, [])

  return isOpen
}

function scrollIntoViewIfNeeded(element: Element) {
  const rect = element.getBoundingClientRect()
  const behavior = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    .matches
    ? 'auto'
    : 'smooth'

  // Beside a short target, the balloon needs its room on one side; otherwise
  // its buttons can end up below the screen, out of reach
  if (!isTallTarget(rect.height, window.innerHeight)) {
    const top = getScrollForBalloon(rect, window.innerHeight)

    if (top !== 0) {
      window.scrollBy?.({ top, behavior })
    }

    return
  }

  if (
    rect.top >= VIEW_MARGIN &&
    rect.bottom <= window.innerHeight - VIEW_MARGIN
  ) {
    return
  }

  element.scrollIntoView?.({
    // A form taller than the screen shows from its top
    block:
      rect.height > window.innerHeight - 2 * VIEW_MARGIN ? 'start' : 'center',
    behavior,
  })
}

export function DemoTour() {
  const { data: user } = useCurrentUser()
  const progress = useTourProgress()
  const location = useLocation()
  const role = user && isDemoRole(user.role) ? user.role : null

  useEffect(() => {
    rememberPage(location.pathname)
  }, [location.pathname])

  // The first time each role signs in, its tour starts by itself. A tour of
  // another role, left in this tab, waits for that role to come back
  useEffect(() => {
    if (role && progress?.role !== role && !hasSeenTour(role)) {
      startTour(role)
    }
  }, [role, progress])

  const steps = role && progress?.role === role ? TOURS[role] : null
  const step = steps && progress ? steps[progress.index] : undefined

  useEffect(() => {
    if (steps && progress && !steps[progress.index]) {
      stopTour()
    }
  }, [steps, progress])

  if (!steps || !progress || !step) {
    return null
  }

  return (
    <TourStepRunner
      // A new runner for each step, with nothing left of the last one
      key={`${progress.role}:${progress.index}`}
      step={step}
      position={progress.index + 1}
      total={steps.length}
    />
  )
}

type TargetState = 'waiting' | 'found' | 'missing' | 'none'

interface TourStepRunnerProps {
  step: TourStep
  position: number
  total: number
}

function TourStepRunner({ step, position, total }: TourStepRunnerProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isOverlayOpen = useOverlayOpen()
  const [state, setState] = useState<TargetState>('waiting')

  // The step prepares once: these only tell it where the visitor is now, and
  // navigate is not the same function after each page in every router
  const locationRef = useRef(location)
  const navigateRef = useRef(navigate)
  useEffect(() => {
    locationRef.current = location
    navigateRef.current = navigate
  }, [location, navigate])

  // Goes to the step's page and waits for its target
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function prepare() {
      const { pathname, search } = locationRef.current
      rememberPage(pathname)

      let path: string | null | undefined

      try {
        path =
          typeof step.route === 'function'
            ? await step.route({
                here: pathname + search,
                pathname,
                ...visited,
              })
            : step.route
      } catch {
        path = null
      }

      if (signal.aborted) {
        return
      }

      if (path === null) {
        setState('missing')
        return
      }

      const here = locationRef.current.pathname + locationRef.current.search

      if (path && path !== here) {
        navigateRef.current(path)
      }

      if (!step.target) {
        setState('none')
        return
      }

      const element = await waitForElement(targetSelector(step.target), {
        timeout: TARGET_TIMEOUT,
        signal,
      })

      if (signal.aborted) {
        return
      }

      if (element) {
        scrollIntoViewIfNeeded(element)
      }

      setState(element ? 'found' : 'missing')
    }

    prepare()

    return () => controller.abort()
  }, [step])

  // Moves on when the visitor reaches the page the step asks for. Only pages
  // opened after the step is ready count, not the one it went to itself
  const readyLocationKey = useRef<string | null>(null)

  useEffect(() => {
    const { advance } = step

    if (state === 'waiting' || advance?.on !== 'route') {
      return
    }

    if (readyLocationKey.current === null) {
      readyLocationKey.current = location.key
      return
    }

    if (location.key !== readyLocationKey.current && advance.when(location)) {
      nextTourStep()
    }
  }, [step, state, location])

  // Moves on when the change the step asks for is saved. The screen that
  // saved it often opens another page right after (a new order opens its
  // own), and the next step goes on from there
  useEffect(() => {
    const { advance } = step

    if (advance?.on !== 'mutation') {
      return
    }

    let timer: ReturnType<typeof setTimeout> | undefined

    const unsubscribe = queryClient.getMutationCache().subscribe((event) => {
      if (timer) {
        return
      }

      if (event.type !== 'updated' || event.action.type !== 'success') {
        return
      }

      if (event.mutation.options.mutationKey?.[0] !== advance.key) {
        return
      }

      const variables = (event.mutation.state.variables ?? {}) as Record<
        string,
        unknown
      >

      if (!advance.when || advance.when(variables)) {
        timer = setTimeout(nextTourStep, AFTER_SAVE_DELAY)
      }
    })

    return () => {
      unsubscribe()
      clearTimeout(timer)
    }
  }, [step, queryClient])

  if (state === 'waiting' || isOverlayOpen) {
    return null
  }

  const content = (missing: boolean) => (
    <BalloonContent
      step={step}
      position={position}
      total={total}
      missing={missing}
    />
  )

  if (state === 'found' && step.target) {
    return (
      <TargetBalloon selector={targetSelector(step.target)} title={step.title}>
        {content}
      </TargetBalloon>
    )
  }

  return (
    <BottomBalloon title={step.title}>
      {content(state === 'missing')}
    </BottomBalloon>
  )
}

function sameRect(a: DOMRect | null, b: DOMRect | null) {
  return (
    a === b ||
    (!!a &&
      !!b &&
      a.top === b.top &&
      a.left === b.left &&
      a.width === b.width &&
      a.height === b.height)
  )
}

interface Tracked {
  element: Element | null
  rect: DOMRect | null
  isLost: boolean
}

// Follows the target on every frame: it moves when the page scrolls or its
// data loads, and React may put a new element in its place
function useTrackedElement(selector: string) {
  const [tracked, setTracked] = useState<Tracked>({
    element: null,
    rect: null,
    isLost: false,
  })

  useEffect(() => {
    let frame = 0
    let missingSince: number | null = null

    function update() {
      const element = document.querySelector(selector)
      const now = performance.now()

      if (element) {
        missingSince = null
      } else {
        missingSince ??= now
      }

      const isLost = missingSince !== null && now - missingSince > LOST_AFTER
      const rect = element?.getBoundingClientRect() ?? null

      setTracked((current) =>
        current.element === element &&
        current.isLost === isLost &&
        sameRect(current.rect, rect)
          ? current
          : { element, rect, isLost },
      )

      frame = requestAnimationFrame(update)
    }

    update()

    return () => cancelAnimationFrame(frame)
  }, [selector])

  return tracked
}

const BALLOON_CLASS =
  'z-50 w-80 max-w-[calc(100vw-2rem)] rounded-lg border bg-popover p-4 text-popover-foreground shadow-lg outline-none'

interface TargetBalloonProps {
  selector: string
  title: string
  children: (missing: boolean) => ReactNode
}

function TargetBalloon({ selector, title, children }: TargetBalloonProps) {
  const { element, rect, isLost } = useTrackedElement(selector)

  if (isLost) {
    return <BottomBalloon title={title}>{children(true)}</BottomBalloon>
  }

  if (!element || !rect) {
    return null
  }

  const isTall = isTallTarget(rect.height, window.innerHeight)

  return (
    <>
      {/* Dims the rest of the page around the target, without blocking it.
          The dark theme needs more to show */}
      <div
        aria-hidden
        className="pointer-events-none fixed z-40 rounded-md shadow-[0_0_0_9999px_rgb(0_0_0/0.45)] outline-2 outline-primary transition-[top,left,width,height] duration-200 dark:shadow-[0_0_0_9999px_rgb(0_0_0/0.7)]"
        style={{
          top: rect.top - 6,
          left: rect.left - 6,
          width: rect.width + 12,
          height: rect.height + 12,
        }}
      />

      {isTall ? (
        <BottomBalloon title={title}>{children(false)}</BottomBalloon>
      ) : (
        <PointingBalloon element={element} title={title}>
          {children(false)}
        </PointingBalloon>
      )}
    </>
  )
}

function PointingBalloon({
  element,
  title,
  children,
}: {
  element: Element
  title: string
  children: ReactNode
}) {
  const anchor = useMemo(() => ({ current: element }), [element])

  // Not modal: the page stays usable, and the focus stays where it is
  return (
    <Popover.Root open>
      <Popover.Anchor virtualRef={anchor as React.RefObject<Element>} />
      <Popover.Portal>
        <Popover.Content
          data-tour-balloon
          aria-label={title}
          side="bottom"
          sideOffset={14}
          collisionPadding={16}
          updatePositionStrategy="always"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => event.preventDefault()}
          className={BALLOON_CLASS}
        >
          {children}
          <Popover.Arrow className="fill-popover" width={14} height={7} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function BottomBalloon({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)

  // Room at the end of the page, so that its last buttons can scroll out
  // from under the balloon
  useEffect(() => {
    const previous = document.body.style.paddingBottom
    document.body.style.paddingBottom = `${(ref.current?.offsetHeight ?? 0) + 32}px`

    return () => {
      document.body.style.paddingBottom = previous
    }
  }, [])

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={title}
      data-tour-balloon
      // Across the bottom on phones, in the corner on wider screens
      className={`fixed inset-x-0 bottom-4 mx-auto sm:right-4 sm:left-auto ${BALLOON_CLASS}`}
    >
      {children}
    </div>
  )
}

interface BalloonContentProps {
  step: TourStep
  position: number
  total: number
  missing: boolean
}

function BalloonContent({
  step,
  position,
  total,
  missing,
}: BalloonContentProps) {
  const waitsForVisitor = !!step.advance && !missing

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <h2 className="leading-snug font-semibold">{step.title}</h2>
        <button
          type="button"
          onClick={stopTour}
          className="-mt-1 -mr-1 rounded-sm p-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <X className="size-4" />
          <span className="sr-only">Fechar o tour</span>
        </button>
      </div>

      <p className="text-sm text-muted-foreground">
        {missing && step.fallback ? step.fallback : step.text}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          {position} de {total}
        </span>

        {step.switchTo ? (
          <SwitchRoleActions role={step.switchTo} />
        ) : waitsForVisitor ? (
          <Button size="sm" variant="ghost" onClick={nextTourStep}>
            Pular
          </Button>
        ) : (
          <Button size="sm" onClick={nextTourStep}>
            Próximo
          </Button>
        )}
      </div>
    </div>
  )
}

function SwitchRoleActions({ role }: { role: DemoRole }) {
  const [isSwitching, setIsSwitching] = useState(false)
  const account = getDemoAccount(role)

  async function handleSwitch() {
    setIsSwitching(true)

    try {
      const tokens = await signIn({
        tenantSlug: DEMO_TENANT_SLUG,
        email: account.email,
        password: DEMO_PASSWORD,
      })

      // The next page starts this role's tour from the first step. It is a
      // whole new page, so nothing of the other person's data stays behind
      startTour(role)
      startSession(tokens)
      window.location.assign('/')
    } catch {
      toast.error('Não foi possível trocar de papel. Tente novamente.')
      setIsSwitching(false)
    }
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="ghost" onClick={stopTour}>
        Encerrar
      </Button>
      <Button size="sm" disabled={isSwitching} onClick={handleSwitch}>
        Entrar como {account.label.toLowerCase()}
      </Button>
    </div>
  )
}
