/**
 * Whether the latest input in a document was a pointer press rather than a key.
 *
 * A press moves focus before the pointer is released. An entrance that settles on that focus would
 * move the pressed target between the press and the release, and the click would land elsewhere.
 * Keyboard focus, and focus a script moves after a key, can settle at once instead.
 */
interface LumenPointerInputState {
  pointer: boolean
}

const states = new WeakMap<Document, LumenPointerInputState>()

const listen = (document: Document): LumenPointerInputState => {
  const state: LumenPointerInputState = { pointer: false }
  const options: AddEventListenerOptions = { capture: true, passive: true }

  document.addEventListener(
    'pointerdown',
    () => {
      state.pointer = true
    },
    options
  )

  document.addEventListener(
    'keydown',
    () => {
      state.pointer = false
    },
    options
  )

  states.set(document, state)

  return state
}

/**
 * Starts tracking a document's latest input, once per document, and returns a reader for it. The
 * passive capture listeners live as long as the document, so controllers never remove them.
 */
export const trackLumenPointerInput = (document: Document): (() => boolean) => {
  const state = states.get(document) ?? listen(document)

  return () => state.pointer
}
