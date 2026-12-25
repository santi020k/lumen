/**
 * The page-wide motion pause every MotionToggle shares. Pausing writes `data-ui-motion="reduce"` on
 * the document root, which Lumen treats like the system's reduced-motion preference, and remembers
 * the visitor's choice. The root is the source of truth, so toggles from different adapters agree.
 */

/** The localStorage key a toggle remembers a pause under unless it names its own. */
export const lumenMotionStorageKey = 'lumen-motion'

/** Dispatched from the toggle that changed the pause, or from the root; it bubbles to `window`. */
export const lumenMotionChangeEventName = 'ui:motion-change'

/** The only value the toggle stores; running motion stores nothing. */
export const lumenMotionPausedValue = 'paused'

export interface LumenMotionPauseOptions {
  /** localStorage key for the visitor's choice. Defaults to `lumen-motion`. */
  storageKey?: string | undefined
}

export interface LumenMotionChangeDetail {
  paused: boolean
  storageKey: string
}

export type LumenMotionChangeEvent = CustomEvent<LumenMotionChangeDetail>

const intensityAttribute = 'data-ui-motion'
const previousAttribute = 'data-ui-motion-previous'

const resolveStorageKey = (options: LumenMotionPauseOptions): string => options.storageKey || lumenMotionStorageKey

/** Whether the page's motion is paused by a toggle or by the page itself. */
export const isLumenMotionPaused = (root: HTMLElement): boolean => root.getAttribute(intensityAttribute) === 'reduce'

/** Pauses or resumes motion under the root and puts an earlier intensity such as `calm` back. */
export const applyLumenMotionPause = (root: HTMLElement, paused: boolean): void => {
  if (isLumenMotionPaused(root) === paused) return

  if (paused) {
    root.setAttribute(previousAttribute, root.getAttribute(intensityAttribute) ?? '')

    root.setAttribute(intensityAttribute, 'reduce')

    return
  }

  const previous = root.getAttribute(previousAttribute)

  if (previous) root.setAttribute(intensityAttribute, previous)
  else root.removeAttribute(intensityAttribute)

  root.removeAttribute(previousAttribute)
}

/** Puts a pause saved on an earlier page back. Returns whether motion is paused afterwards. */
export const restoreLumenMotionPause = (root: HTMLElement, options: LumenMotionPauseOptions = {}): boolean => {
  try {
    if (localStorage.getItem(resolveStorageKey(options)) === lumenMotionPausedValue) applyLumenMotionPause(root, true)
  } catch {
    // Storage is missing on the server and can be blocked in privacy modes; motion keeps its default.
  }

  return isLumenMotionPaused(root)
}

export interface CommitLumenMotionPauseOptions extends LumenMotionPauseOptions {
  /** Where `ui:motion-change` starts; it bubbles from there. Defaults to the root. */
  source?: EventTarget | undefined
}

/** Applies the visitor's choice, saves it and dispatches `ui:motion-change`. */
export const commitLumenMotionPause = (
  root: HTMLElement,
  paused: boolean,
  options: CommitLumenMotionPauseOptions = {}
): LumenMotionChangeDetail => {
  const storageKey = resolveStorageKey(options)
  const detail: LumenMotionChangeDetail = { paused, storageKey }

  applyLumenMotionPause(root, paused)

  try {
    if (paused) localStorage.setItem(storageKey, lumenMotionPausedValue)
    else localStorage.removeItem(storageKey)
  } catch {
    // Storage can be unavailable in privacy modes; the pause still applies to this page.
  }

  const source = options.source ?? root

  source.dispatchEvent(new CustomEvent(lumenMotionChangeEventName, { bubbles: true, composed: true, detail }))

  return detail
}

/** Calls `onChange` whenever the root's motion attribute changes. Returns a stop function. */
export const observeLumenMotionPause = (root: HTMLElement, onChange: () => void): (() => void) => {
  const observer = new MutationObserver(onChange)

  observer.observe(root, { attributeFilter: [intensityAttribute], attributes: true })

  return () => {
    observer.disconnect()
  }
}
