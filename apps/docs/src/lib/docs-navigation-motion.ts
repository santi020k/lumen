import { TransitionBeforePreparationEvent, TransitionBeforeSwapEvent } from 'astro:transitions/client'
import { bindLumenRouteMotion } from '@santi020k/lumen-astro/route-motion'
import { isLumenMotionPaused } from '@santi020k/lumen-core'

const catalog = '/docs/components'
const quietMotion = window.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
const motionOff = (): boolean => quietMotion.matches || isLumenMotionPaused(document.documentElement)
const pathOf = ({ pathname }: URL): string => (pathname.endsWith('/') ? pathname.slice(0, -1) : pathname)

// Name only the selected card. Naming every catalog item would snapshot hundreds of headings.
const prepareTitle = (event: TransitionBeforePreparationEvent): void => {
  const from = pathOf(event.from)
  const to = pathOf(event.to)
  const opening = from === catalog
  const returning = event.direction === 'back' && to === catalog
  const path = opening ? to : from

  if ((!opening && !returning) || !path.startsWith(`${catalog}/`) || motionOff()) return

  const card = `[data-component-card]:not([hidden]) h3:has(a[href="${CSS.escape(path)}"])`
  const heading = '.component-doc-hero h1'
  const outgoing = document.querySelector<HTMLElement>(opening ? card : heading)
  const incoming = event.newDocument.querySelector<HTMLElement>(opening ? heading : card)

  if (!outgoing || !incoming) return

  const { bottom, height, top, width } = outgoing.getBoundingClientRect()

  if (!width || !height || bottom <= 0 || top >= window.innerHeight) return

  outgoing.style.viewTransitionName = 'docs-component-title'
  incoming.style.viewTransitionName = 'docs-component-title'

  const clear = (): void => {
    outgoing.style.removeProperty('view-transition-name')
    incoming.style.removeProperty('view-transition-name')
    event.signal.removeEventListener('abort', clear)
  }

  event.signal.addEventListener('abort', clear, { once: true })
  document.addEventListener(
    'astro:before-swap',
    swap => {
      if (swap instanceof TransitionBeforeSwapEvent) void swap.viewTransition.finished.then(clear, clear)
    },
    { once: true, signal: event.signal }
  )
}

export const bindDocsNavigationMotion = (): void => {
  bindLumenRouteMotion()

  // Keep the shared helper's pan only between header sections. Other moves dissolve in dots.
  document.addEventListener('astro:before-swap', event => {
    if (!(event instanceof TransitionBeforeSwapEvent)) return

    const root = event.newDocument.documentElement
    if (root.hasAttribute('data-ui-route-glide') && !motionOff()) return

    delete root.dataset.uiRouteMotion
    root.removeAttribute('data-ui-route-glide')
  })

  // Both documents are available after loading, before the browser captures the outgoing page.
  document.addEventListener('astro:before-preparation', event => {
    if (!(event instanceof TransitionBeforePreparationEvent)) return

    document.addEventListener(
      'astro:after-preparation',
      () => {
        prepareTitle(event)
      },
      {
        once: true,
        signal: event.signal
      }
    )
  })
}
