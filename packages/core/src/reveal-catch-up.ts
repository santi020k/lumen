/**
 * Fast-scroll catch-up for one-shot reveals.
 *
 * A fling, an abrupt jump or an anchor landing carries the reader past content faster than its
 * entrance can play, so reached entrances should show at once instead of fading in behind them.
 * One passive scroll listener per document measures the window's scroll speed from positions alone,
 * without reading layout, and lives only while a reveal controller holds a reference to it.
 */

/** Viewport sizes per second a scroll must reach to count as a fling. */
const FLING_SPEED = 2.5

/** Viewport sizes a single scroll step must cover to count as a jump. */
const JUMP_DISTANCE = 1.5

/** Shortest span a speed is measured over, so two closely spaced events can't read as a fling. */
const SAMPLE_MS = 50

/** How long catch-up lasts after the last fast step, while the scroll settles. */
const SETTLE_MS = 240

/** How long after an entrance starts a catch-up still finishes it, covering staggered groups. */
const RUNNING_MS = 2000

interface Hold {
  readonly finish: () => void
  readonly until: number
  readonly timer: number
}

interface CatchUpState {
  references: number
  activeUntil: number
  readonly holds: Set<Hold>
  readonly now: () => number
  readonly unreference: (count?: number) => void
}

const states = new WeakMap<Document, CatchUpState>()

/** Distance in viewport sizes along whichever axis moved further. */
const viewports = (view: Window, x: number, y: number): number =>
  Math.max(Math.abs(x) / Math.max(1, view.innerWidth), Math.abs(y) / Math.max(1, view.innerHeight))

const attach = (document: Document, view: Window): CatchUpState => {
  const now = (): number => view.performance.now()
  const start = now()
  const position = { x: view.scrollX, y: view.scrollY }
  const anchor = { x: position.x, y: position.y, time: start }
  const options: AddEventListenerOptions = { passive: true }

  const state: CatchUpState = {
    references: 0,
    // A page opened at an anchor has just landed there, so the first reports skip the entrance.
    activeUntil: view.location.hash.length > 1 ? start + SETTLE_MS : Number.NEGATIVE_INFINITY,
    holds: new Set(),
    now,
    unreference: (count = 1) => {
      state.references -= count

      if (state.references > 0) return

      view.removeEventListener('scroll', onScroll, options)

      view.removeEventListener('hashchange', onHashChange, options)

      state.holds.clear()

      states.delete(document)
    }
  }

  const catchUp = (time: number): void => {
    state.activeUntil = time + SETTLE_MS

    if (state.holds.size === 0) return

    const holds = [...state.holds]

    state.holds.clear()

    for (const hold of holds) {
      view.clearTimeout(hold.timer)
      if (hold.until >= time) hold.finish()
    }

    state.unreference(holds.length)
  }

  const prune = (time: number): void => {
    if (state.holds.size === 0) return

    let expired = 0

    for (const hold of state.holds)
      if (hold.until < time) {
        view.clearTimeout(hold.timer)
        state.holds.delete(hold)

        expired += 1
      }

    if (expired > 0) state.unreference(expired)
  }

  function onScroll(): void {
    const time = now()
    const x = view.scrollX
    const y = view.scrollY
    let fast = viewports(view, x - position.x, y - position.y) >= JUMP_DISTANCE

    position.x = x
    position.y = y

    const elapsed = time - anchor.time

    if (elapsed >= SAMPLE_MS) {
      fast ||= viewports(view, x - anchor.x, y - anchor.y) * 1000 >= FLING_SPEED * elapsed

      anchor.x = x
      anchor.y = y
      anchor.time = time
    }

    if (fast) catchUp(time)
    else prune(time)
  }

  function onHashChange(): void {
    catchUp(now())
  }

  view.addEventListener('scroll', onScroll, options)

  view.addEventListener('hashchange', onHashChange, options)

  states.set(document, state)

  return state
}

export interface LumenRevealCatchUp {
  /** Whether a fling, jump or anchor landing is under way or still settling. */
  readonly active: () => boolean
  /**
   * Finishes an entrance that just started if a catch-up begins while it may still be running.
   * Returns a cancel function; the hold keeps the shared listener alive only while it can fire.
   */
  readonly hold: (finish: () => void) => () => void
  /** Drops this reference; the listener is removed with the last one. */
  readonly release: () => void
}

/** Shares one passive scroll and hash listener per document among the reveals that reference it. */
export const acquireLumenRevealCatchUp = (document: Document): LumenRevealCatchUp | undefined => {
  const view = document.defaultView

  if (!view) return undefined

  const state = states.get(document) ?? attach(document, view)
  let released = false

  state.references += 1

  return {
    active: () => state.now() <= state.activeUntil,
    hold: finish => {
      const expire = () => {
        if (state.holds.delete(hold)) state.unreference()
      }
      const hold: Hold = { finish, until: state.now() + RUNNING_MS, timer: view.setTimeout(expire, RUNNING_MS) }

      state.references += 1

      state.holds.add(hold)

      return () => {
        view.clearTimeout(hold.timer)
        expire()
      }
    },
    release: () => {
      if (released) return

      released = true

      state.unreference()
    }
  }
}
