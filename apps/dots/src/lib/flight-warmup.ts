/** One unit of preparation. Keep each one well under a phone frame. */
export type WarmJob = () => void
/** Returns the most urgent job, or nothing while no preparation is needed. */
export type WarmSource = () => WarmJob | undefined
/** Calls `run` once at the next quiet moment, with the milliseconds left in it. Returns a cancel function. */
export type WarmSchedule = (run: (remaining: () => number) => void) => () => void

/** Milliseconds a preparation slot may use after a frame has been rendered. */
const slice = 6
/** A job that does not change what its source asks for can't spin through a whole slot. */
const maxJobs = 12

/**
 * Prefer idle callbacks. Safari has none, so queue a task from an animation frame: it runs once that
 * frame has been rendered and leaves the rest of the frame budget to the work.
 */
export const quietMoment: WarmSchedule = run => {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(
      deadline => {
        // An idle deadline can be 50 ms. Yield between expensive scene preparations
        // so scrolling and input do not have to wait for the entire queue.
        const start = performance.now()
        run(() => Math.min(deadline.timeRemaining(), slice - (performance.now() - start)))
      },
      { timeout: 400 }
    )
    return () => {
      window.cancelIdleCallback(id)
    }
  }
  let task = 0
  const frame = requestAnimationFrame(() => {
    task = window.setTimeout(() => {
      task = 0
      const start = performance.now()
      run(() => slice - (performance.now() - start))
    }, 0)
  })
  return () => {
    cancelAnimationFrame(frame)
    clearTimeout(task)
  }
}

/**
 * Pulls jobs from its sources in order, one quiet moment at a time. Sources decide from current state
 * what is still missing, so invalidating something only needs a `wake()`, never a rebuilt queue.
 */
export const createWarmup = (schedule: WarmSchedule = quietMoment) => {
  const sources = new Set<WarmSource>()
  const abort = new AbortController()
  let cancel: (() => void) | undefined
  const next = (): WarmJob | undefined => {
    for (const source of sources) {
      const job = source()
      if (job) return job
    }
    return undefined
  }
  const wake = () => {
    if (cancel || abort.signal.aborted || document.hidden || !next()) return
    cancel = schedule(run)
  }
  const run = (remaining: () => number) => {
    cancel = undefined
    if (abort.signal.aborted || document.hidden) return
    let count = 0
    for (let job = next(); job; job = next()) {
      job()
      count++
      if (count >= maxJobs || remaining() <= 1) break
    }
    wake()
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      wake()
    },
    { signal: abort.signal }
  )
  return {
    add: (source: WarmSource) => {
      sources.add(source)
      return () => {
        sources.delete(source)
      }
    },
    wake,
    dispose: () => {
      abort.abort()
      cancel?.()
      cancel = undefined
      sources.clear()
    }
  }
}

export type Warmup = ReturnType<typeof createWarmup>
