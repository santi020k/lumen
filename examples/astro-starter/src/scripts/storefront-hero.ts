/**
 * Dots storefront extras: a hero light that follows the pointer, fewer hero dots on touch screens, and a
 * dotted bag count that pops when it changes. Other themes, reduced motion and offscreen heroes stay still.
 */
const root = document.documentElement
const stage = document.querySelector<HTMLElement>('[data-store-stage]')
const morph = stage?.querySelector<HTMLElement>('[data-store-morph]')
const badge = document.querySelector<HTMLElement>('[data-cart-count]')
const bagLink = document.querySelector<HTMLElement>('[data-store-bag]')
const bagWord = document.querySelector<HTMLElement>('[data-store-bag-dots] > [data-dot-word]')
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

const animates = () =>
  root.dataset.lumenPreset === 'dots' && root.dataset.uiMotion !== 'reduce' && !reducedMotion.matches

// Touch screens draw the lamp with fewer dots; the runtime lays them out again when the count changes.
if (morph && window.matchMedia('(pointer: coarse)').matches) morph.dataset.count = '420'

if (stage) {
  let frame = 0
  let x = 0.5
  let y = 0.38

  const paint = () => {
    frame = 0

    stage.style.setProperty('--starter-light-x', `${(x * 100).toFixed(1)}%`)

    stage.style.setProperty('--starter-light-y', `${(y * 100).toFixed(1)}%`)
  }

  const rest = () => {
    cancelAnimationFrame(frame)

    frame = 0

    delete stage.dataset.lit

    stage.style.removeProperty('--starter-light-x')

    stage.style.removeProperty('--starter-light-y')
  }

  // The ambient drift runs only while the hero is on screen.
  new IntersectionObserver(entries => {
    const visible = entries.some(entry => entry.isIntersecting)

    stage.toggleAttribute('data-visible', visible)

    if (!visible) rest()
  }).observe(stage)

  stage.addEventListener(
    'pointermove',
    event => {
      if (event.pointerType === 'touch' || !stage.hasAttribute('data-visible') || !animates()) return

      const box = stage.getBoundingClientRect()

      if (box.width === 0 || box.height === 0) return

      x = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1)

      y = Math.min(Math.max((event.clientY - box.top) / box.height, 0), 1)

      stage.dataset.lit = ''

      if (frame === 0) frame = requestAnimationFrame(paint)
    },
    { passive: true }
  )

  stage.addEventListener('pointerleave', rest)
}

if (badge && bagWord) {
  let shown = badge.textContent.trim()

  bagWord.replaceChildren(shown)

  new MutationObserver(() => {
    const count = badge.textContent.trim()

    if (count === shown) return

    shown = count

    // DotCounter watches its label and gathers the dots into the new number.
    bagWord.replaceChildren(count)

    if (!animates()) return

    bagLink?.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.06)' },
        { transform: 'scale(0.98)' },
        { transform: 'scale(1)' }
      ],
      { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    )
  }).observe(badge, { characterData: true, childList: true, subtree: true })
}
