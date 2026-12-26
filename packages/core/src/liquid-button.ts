import { hasReducedMotionScope } from './motion-scope.js'

const percentage = (position: number, size: number): string =>
  size > 0 ? `${Math.min(100, Math.max(0, (100 * position) / size))}%` : '50%'

/** Paint a single wave under the press. The button retains all activation and focus behavior. */
export const bindLumenLiquidButton = (button: HTMLElement): (() => void) => {
  const clear = () => {
    delete button.dataset.uiLiquidPress
    button.style.removeProperty('--ui-liquid-x')
    button.style.removeProperty('--ui-liquid-y')
  }

  const press = (pointer?: PointerEvent) => {
    clear()
    if (
      button.matches(':disabled, [aria-disabled="true"], [aria-busy="true"]') ||
      hasReducedMotionScope(button) ||
      button.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    )
      return

    // Measuring after clearing also restarts a wave interrupted by another press.
    const bounds = button.getBoundingClientRect()
    if (pointer) {
      button.style.setProperty('--ui-liquid-x', percentage(pointer.clientX - bounds.left, bounds.width))
      button.style.setProperty('--ui-liquid-y', percentage(pointer.clientY - bounds.top, bounds.height))
    }
    button.dataset.uiLiquidPress = ''
  }

  const pointerDown = (event: PointerEvent) => {
    if (event.button === 0 && event.isPrimary) press(event)
  }
  const keyDown = (event: KeyboardEvent) => {
    if (!event.repeat && (event.key === ' ' || event.key === 'Enter')) press()
  }
  const finish = (event: AnimationEvent) => {
    if (event.target === button && event.animationName === 'ui-liquid-press') clear()
  }

  button.addEventListener('pointerdown', pointerDown)
  button.addEventListener('keydown', keyDown)
  button.addEventListener('animationend', finish)

  return () => {
    button.removeEventListener('pointerdown', pointerDown)
    button.removeEventListener('keydown', keyDown)
    button.removeEventListener('animationend', finish)
    clear()
  }
}
