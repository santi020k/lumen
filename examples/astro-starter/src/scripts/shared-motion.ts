import { isLumenDialogDismissLocked, isLumenMotionPaused } from '@santi020k/lumen-core'

import { flightKeyframes } from '../lib/motion'

/*
 * Same-document motion shared by the templates: a morph that carries an element, such as a thumbnail and
 * its title, into a Lumen dialog and back, and a small token that flies to a target.
 *
 * The dialogs and cart still work without the View Transition
 * API, with reduced motion, or while a `MotionToggle` pause is on. `shared-motion.css` styles the morph.
 */

const root = document.documentElement
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

/** The system preference or a `MotionToggle` pause on this page. */
export const isStarterMotionOff = (): boolean => reducedMotion.matches || isLumenMotionPaused(root)

/** One element that should travel to another across a DOM change. */
export interface MorphPair {
  from: Element | null | undefined
  /** `media` frames fill the morphing box; `text` keeps its line height while it moves. */
  kind: 'media' | 'text'
  name: string
  to: Element | null | undefined
}

const named = new Set<HTMLElement | SVGElement>()
let activeMorph: ViewTransition | undefined

const isStyled = (element: Element | null | undefined): element is HTMLElement | SVGElement =>
  element instanceof HTMLElement || element instanceof SVGElement

/** Rendered and at least partly inside the viewport; an off-screen part would fly in from outside the page. */
const isOnScreen = (element: Element): boolean => {
  const { bottom, height, left, right, top, width } = element.getBoundingClientRect()

  return width > 0 && height > 0 && bottom > 0 && top < window.innerHeight && right > 0 && left < window.innerWidth
}

const nameElement = (element: HTMLElement | SVGElement, pair: MorphPair): void => {
  element.style.setProperty('view-transition-name', pair.name)
  element.style.setProperty('view-transition-class', `starter-morph starter-morph-${pair.kind}`)
  named.add(element)
}

const unnameElement = (element: HTMLElement | SVGElement): void => {
  element.style.removeProperty('view-transition-name')
  element.style.removeProperty('view-transition-class')
  named.delete(element)
}

const clearMorphNames = (): void => {
  for (const element of [...named]) unnameElement(element)

  delete root.dataset.starterMorph
}

/** Whether a same-document morph can run now. A theme change keeps its own whole-page transition. */
const canMorph = (): boolean =>
  typeof document.startViewTransition === 'function' &&
  !isStarterMotionOff() &&
  root.dataset.starterThemeTransition === undefined &&
  !document.activeViewTransition

/**
 * Runs `update` and morphs each visible `from` element into its `to` counterpart. Without motion the
 * update runs at once. A newer morph finishes the previous one first.
 */
export const runStarterMorph = (pairs: readonly MorphPair[], update: () => void): void => {
  activeMorph?.skipTransition()

  if (!canMorph()) {
    update()

    return
  }

  clearMorphNames()

  const moving = pairs.filter(pair => isStyled(pair.from) && isOnScreen(pair.from))

  if (moving.length === 0) {
    update()

    return
  }

  for (const pair of moving) if (isStyled(pair.from)) nameElement(pair.from, pair)

  root.dataset.starterMorph = ''

  const transition = document.startViewTransition(() => {
    for (const pair of moving) if (isStyled(pair.from)) unnameElement(pair.from)

    update()

    // A newer morph has already taken over; only apply the change.
    if (activeMorph !== transition) return

    for (const pair of moving) {
      if (isStyled(pair.to) && pair.to.getClientRects().length > 0) nameElement(pair.to, pair)
    }
  })

  activeMorph = transition

  transition.finished
    .finally(() => {
      if (activeMorph !== transition) return

      activeMorph = undefined
      clearMorphNames()
    })
    .catch(() => undefined)
}

const respectReducedMotion = (): void => {
  if (isStarterMotionOff()) activeMorph?.skipTransition()
}

reducedMotion.addEventListener('change', respectReducedMotion)

/**
 * Opens and closes a Lumen dialog through a morph. Lumen's runtime still opens the dialog, traps focus
 * and returns it to the trigger: this only defers its click into the transition.
 *
 * - `pairs(trigger)` lists what travels from the trigger's context into the dialog.
 * - The close buttons and Escape run the same pairs in reverse. A close button marked
 *   `data-starter-morph-skip`, and a backdrop click, close without the morph.
 */
export const bindDialogMorph = (
  dialog: HTMLDialogElement,
  pairs: (trigger: HTMLElement) => readonly MorphPair[]
): void => {
  const triggerSelector = `[data-ui-dialog-trigger="${CSS.escape(dialog.id)}"]`
  let replaying = false
  let opener: HTMLElement | undefined

  const reverse = (): MorphPair[] =>
    opener ? pairs(opener).map(pair => ({ ...pair, from: pair.to, to: pair.from })) : []

  for (const trigger of document.querySelectorAll<HTMLElement>(triggerSelector)) {
    trigger.addEventListener(
      'click',
      event => {
        if (replaying || event.defaultPrevented || dialog.open) return

        opener = trigger

        // Wait for Lumen to enhance the trigger, so the replayed click still opens the dialog.
        if (trigger.dataset.uiBound !== 'true' || !canMorph()) return

        event.preventDefault()

        runStarterMorph(pairs(trigger), () => {
          replaying = true

          try {
            trigger.click()
          } finally {
            replaying = false
          }
        })
      },
      { capture: true }
    )
  }

  const closeWithMorph = (): void => {
    runStarterMorph(reverse(), () => {
      if (dialog.open) dialog.close()
    })
  }

  dialog.addEventListener(
    'click',
    event => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return

      const close = event.target.closest<HTMLElement>('[data-ui-dialog-close]')

      if (
        !close ||
        close.closest('dialog') !== dialog ||
        close.hasAttribute('data-starter-morph-skip') ||
        close.matches(':disabled, [aria-disabled="true"]') ||
        isLumenDialogDismissLocked(dialog) ||
        !canMorph()
      ) {
        return
      }

      event.preventDefault()
      closeWithMorph()
    },
    { capture: true }
  )

  // Escape becomes a close request unless its keydown is canceled; cancel it and close inside the morph.
  dialog.addEventListener('keydown', event => {
    if (
      event.key !== 'Escape' ||
      event.isComposing ||
      event.defaultPrevented ||
      !dialog.open ||
      isLumenDialogDismissLocked(dialog) ||
      !canMorph()
    ) {
      return
    }

    event.preventDefault()
    closeWithMorph()
  })
}

/** Fly a decorative copy of the product above the modal, without moving focus or delaying the cart. */
export const flyStarterToken = (art: Element, button: HTMLElement, target: Element): void => {
  if (isStarterMotionOff() || !isOnScreen(target) || typeof button.animate !== 'function') return

  const bounds = art.getBoundingClientRect()
  const start =
    bounds.top + bounds.height / 2 < 0 || bounds.top + bounds.height / 2 > window.innerHeight
      ? button.getBoundingClientRect()
      : bounds
  const frames = flightKeyframes(start, target.getBoundingClientRect())
  const token = art.cloneNode(true)

  if (!(token instanceof HTMLElement) || !frames.length) return

  const size = 64

  token.removeAttribute('data-quick-view-art')
  token.className = 'starter-product-art starter-flight-token'
  token.setAttribute('aria-hidden', 'true')
  token.style.setProperty('--starter-flight-size', `${size}px`)
  token.style.left = `${start.left + start.width / 2 - size / 2}px`
  token.style.top = `${start.top + start.height / 2 - size / 2}px`
  document.body.append(token)

  if (typeof token.showPopover === 'function') {
    token.popover = 'manual'
    token.showPopover()
  }

  const animation = token.animate(frames, {
    duration: 560,
    easing: 'cubic-bezier(0.32, 0, 0.25, 1)',
    fill: 'forwards'
  })

  animation.addEventListener('cancel', () => {
    token.remove()
  })

  animation.addEventListener('finish', () => {
    token.remove()
    if (!isStarterMotionOff() && isOnScreen(target)) {
      target.animate([{ scale: '1' }, { scale: '1.08', offset: 0.4 }, { scale: '1' }], {
        duration: 280,
        easing: 'ease-out'
      })
    }
  })
}
