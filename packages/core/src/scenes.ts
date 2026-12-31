import { lumenMotionChangeEventName } from './motion-pause.js'
import { getReducedMotionPreference, hasReducedMotionScope, observeMotionPath } from './motion-scope.js'

export const lumenSceneTags = {
  ScrollScene: 'lumen-scroll-scene',
  HorizontalScroll: 'lumen-horizontal-scroll',
  HoverPreview: 'lumen-hover-preview',
  ScrollShrink: 'lumen-scroll-shrink',
  ImageMosaic: 'lumen-image-mosaic',
  ScrollTimeline: 'lumen-scroll-timeline',
  IntroLoader: 'lumen-intro-loader',
  CurvedSection: 'lumen-curved-section',
  MediaTransition: 'lumen-media-transition',
  Guidelines: 'lumen-guidelines'
} as const

export type LumenSceneName = keyof typeof lumenSceneTags
export interface LumenSceneOptions {
  duration?: string | undefined
  sticky?: boolean | undefined
  from?: number | undefined
  to?: number | undefined
  snap?: boolean | undefined
  progress?: boolean | undefined
  velocity?: boolean | undefined
  storageKey?: string | undefined
  delay?: number | undefined
}

export interface LumenMosaicImage {
  src: string
  alt?: string | undefined
}

export const lumenMosaicColumns = (images: readonly LumenMosaicImage[]) =>
  Array.from({ length: Math.min(4, images.length) }, (_, index) =>
    images.filter((_, position) => position % 4 === index)
  )

const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))

export const lumenSceneProgress = (top: number, distance: number) => (distance > 0 ? clamp(-top / distance) : 0)

// A centered scale changes the visual rectangle but keeps its midpoint fixed.
export const lumenSceneViewProgress = (box: Pick<DOMRect, 'top' | 'height'>, height: number, viewport: number) =>
  lumenSceneProgress(box.top + (box.height - height) / 2 - viewport, viewport + height)

export const lumenSceneDuration = (value: string | null) =>
  value && value.length <= 10 && /^\d{1,4}vh$/u.test(value) ? clamp(Number(value.slice(0, -2)), 10, 1000) : 100

export const lumenSceneAttributes = ({
  duration,
  sticky,
  from,
  to,
  snap,
  progress,
  velocity,
  storageKey,
  delay
}: LumenSceneOptions) => ({
  'data-duration': duration,
  'data-sticky': sticky ? '' : undefined,
  'data-from': from,
  'data-to': to,
  'data-snap': snap ? '' : undefined,
  'data-progress': progress ? '' : undefined,
  'data-velocity': velocity ? '' : undefined,
  'data-storage-key': storageKey,
  'data-delay': delay
})

const numberOption = (value: string | undefined, fallback: number, min: number, max: number) =>
  value && Number.isFinite(Number(value)) ? clamp(Number(value), min, max) : fallback

const setProgress = (root: HTMLElement, value: number) => {
  root.style.setProperty('--ui-scene-progress', String(value))
}

const bindScroll = (root: HTMLElement, signal: AbortSignal) => {
  const rail = root.matches('lumen-horizontal-scroll')
  const track = root.firstElementChild
  const timeline = root.matches('lumen-scroll-timeline')
  const shrink = root.matches('lumen-scroll-shrink')
  const contained = root.parentElement?.closest('lumen-scroll-scene')
  if (shrink) {
    root.style.setProperty('--ui-scene-from', String(numberOption(root.dataset.from, 1, 0.1, 2)))
    root.style.setProperty('--ui-scene-to', String(numberOption(root.dataset.to, 0.65, 0.1, 2)))
  }
  if (contained && (shrink || root.matches('lumen-curved-section'))) return
  if (!contained && root.matches('lumen-curved-section') && CSS.supports('animation-timeline: view()')) return
  const desktop = matchMedia('(min-width: 64rem) and (pointer: fine)')
  let frame = 0
  let distance = 0
  let pinned = false
  const update = () => {
    frame = 0
    const scene = timeline && contained ? contained : root
    const box = scene.getBoundingClientRect()
    const progress = scene.hasAttribute('data-pinned')
      ? lumenSceneProgress(box.top, Number.parseFloat(getComputedStyle(scene).getPropertyValue('--ui-scene-distance')))
      : lumenSceneViewProgress(box, shrink ? root.offsetHeight : box.height, window.innerHeight)
    setProgress(root, progress)
    if (rail && track && pinned && !root.hasAttribute('data-native')) {
      const count = track.childElementCount
      const fraction =
        root.hasAttribute('data-snap') && count > 1 ? Math.round(progress * (count - 1)) / (count - 1) : progress
      track.scrollLeft = (getComputedStyle(track).direction === 'rtl' ? -1 : 1) * distance * fraction
    }
    if (timeline) {
      const count = root.childElementCount
      Array.from(root.children).forEach((item, index) => {
        if (item instanceof HTMLElement) {
          item.toggleAttribute('data-current', index === Math.min(count - 1, Math.floor(progress * count)))
          item.style.setProperty('--ui-step-progress', String(clamp(progress * count - index)))
        }
      })
    }
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update)
  }
  const measure = () => {
    distance =
      rail && track
        ? Math.max(0, track.scrollWidth - track.clientWidth)
        : (window.innerHeight * lumenSceneDuration(root.getAttribute('data-duration'))) / 100
    pinned =
      desktop.matches &&
      distance > 0 &&
      (rail || root.hasAttribute('data-sticky')) &&
      Boolean(track && track.scrollHeight <= window.innerHeight)
    root.toggleAttribute('data-pinned', pinned)
    if (pinned && track instanceof HTMLElement) root.style.setProperty('--ui-scene-height', `${track.offsetHeight}px`)
    root.style.setProperty('--ui-scene-distance', pinned ? `${distance}px` : '0px')
    schedule()
  }
  if (rail && track instanceof HTMLElement) {
    const release = () => {
      if (track.matches(':focus-visible') || track.querySelector(':focus-visible')) {
        root.setAttribute('data-native', '')
        measure()
      }
    }
    track.addEventListener('focusin', release, { signal })
    track.addEventListener(
      'focusout',
      event => {
        if (event.relatedTarget instanceof Node && track.contains(event.relatedTarget)) return
        root.removeAttribute('data-native')
        measure()
      },
      { signal }
    )
  }
  const observer = new ResizeObserver(measure)
  if (contained) observer.observe(contained)
  observer.observe(root)
  if (track) observer.observe(track)
  desktop.addEventListener('change', measure, { signal })
  window.addEventListener('resize', measure, { signal })
  window.addEventListener('scroll', schedule, { signal, passive: true })
  signal.addEventListener('abort', () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    root.removeAttribute('data-pinned')
    root.style.removeProperty('--ui-scene-progress')
    if (!timeline) return
    for (const child of root.children) {
      child.removeAttribute('data-current')
      if (child instanceof HTMLElement) child.style.removeProperty('--ui-step-progress')
    }
  })
  measure()
}

const bindPreview = (root: HTMLElement, signal: AbortSignal) => {
  const preview = root.lastElementChild
  if (!(preview instanceof HTMLElement) || preview === root.firstElementChild) return
  const hide = () => {
    root.removeAttribute('data-previewing')
  }
  const show = (x: number) => {
    const box = root.getBoundingClientRect()
    root.setAttribute('data-previewing', '')
    const above = box.top > preview.offsetHeight + 12 || box.top > window.innerHeight - box.bottom
    preview.style.left = `${clamp(x - preview.offsetWidth / 2, 8, window.innerWidth - preview.offsetWidth - 8) - box.left}px`
    preview.style.top = `${above ? -preview.offsetHeight - 8 : box.height + 8}px`
  }
  root.addEventListener(
    'pointerenter',
    event => {
      if (event.pointerType === 'mouse') show(event.clientX)
    },
    { signal }
  )
  root.addEventListener(
    'pointermove',
    event => {
      if (root.hasAttribute('data-previewing')) show(event.clientX)
    },
    { signal }
  )
  root.addEventListener(
    'focusin',
    () => {
      show(root.getBoundingClientRect().left + root.clientWidth / 2)
    },
    { signal }
  )
  root.addEventListener('focusout', hide, { signal })
  root.addEventListener('pointerleave', hide, { signal })
  window.addEventListener(
    'keydown',
    event => {
      if (event.key === 'Escape') hide()
    },
    { signal }
  )
  signal.addEventListener('abort', hide)
}

const bindIntro = (root: HTMLElement, signal: AbortSignal) => {
  // Hydration or a motion preference change may happen after the visitor starts reading.
  if (
    ('userActivation' in navigator && navigator.userActivation.hasBeenActive) ||
    window.scrollY > 0 ||
    document.hidden
  )
    return
  const key = root.dataset.storageKey || 'lumen-intro'
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, 'seen')
  } catch {
    // Storage may be disabled. Keep the page immediately available.
    return
  }
  const hide = () => {
    root.removeAttribute('data-playing')
  }
  root.setAttribute('data-playing', '')
  const delay = numberOption(root.dataset.delay, 1200, 300, 4000)
  root.style.setProperty('--ui-intro-duration', `${delay}ms`)
  const words = Array.from(root.children)
  const step = (delay * 0.7) / Math.max(1, words.length)
  words.forEach((word, index) => {
    if (word instanceof HTMLElement) {
      word.style.animationDuration = `${step}ms`
      word.style.animationDelay = `${index * step}ms`
      word.toggleAttribute('data-final', index === words.length - 1)
    }
  })
  const timer = window.setTimeout(hide, delay)
  for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'focusin']) {
    window.addEventListener(event, hide, { signal, once: true, passive: true })
  }
  signal.addEventListener('abort', () => {
    clearTimeout(timer)
    hide()
  })
}

const bindMedia = (root: HTMLElement, signal: AbortSignal, isReduced: () => boolean) => {
  const trigger = root.querySelector(':scope > button, :scope > a')
  const dialog = root.querySelector('dialog')
  if (!trigger || !dialog) return
  let flight: Animation | undefined
  signal.addEventListener('abort', () => flight?.cancel())
  trigger.addEventListener(
    'click',
    event => {
      if (
        event.defaultPrevented ||
        (event instanceof MouseEvent &&
          (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey))
      )
        return
      event.preventDefault()
      const start = trigger.getBoundingClientRect()
      dialog.showModal()
      // Read the scope at click time: a parent may have switched to reduced motion since activation.
      if (isReduced() || !dialog.animate) return
      const end = dialog.getBoundingClientRect()
      const x = start.left + start.width / 2 - end.left - end.width / 2
      const y = start.top + start.height / 2 - end.top - end.height / 2
      flight = dialog.animate(
        [
          { transform: `translate(${x}px,${y}px) scale(${start.width / end.width},${start.height / end.height})` },
          { transform: 'none' }
        ],
        { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' }
      )
    },
    { signal }
  )
  dialog.addEventListener(
    'close',
    () => {
      flight?.cancel()
      for (const media of dialog.querySelectorAll('video,audio')) {
        if (media instanceof HTMLMediaElement) media.pause()
      }
    },
    { signal }
  )
}

const bindMosaic = (root: HTMLElement, signal: AbortSignal) => {
  if (!root.hasAttribute('data-velocity')) return
  let last = window.scrollY
  let timer = 0
  const speed = (rate: number) => {
    for (const animation of root.getAnimations({ subtree: true })) {
      if (animation instanceof CSSAnimation && animation.animationName === 'ui-mosaic-drift')
        animation.updatePlaybackRate(rate)
    }
  }
  window.addEventListener(
    'scroll',
    () => {
      speed(1 + clamp(Math.abs(window.scrollY - last) / 30, 0, 4))
      last = window.scrollY
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        speed(1)
      }, 150)
    },
    { signal, passive: true }
  )
  signal.addEventListener('abort', () => {
    clearTimeout(timer)
  })
}

const activate = (root: HTMLElement, signal: AbortSignal, reduced: boolean, isReduced: () => boolean) => {
  if (root.matches('lumen-horizontal-scroll') && root.firstElementChild instanceof HTMLElement) {
    root.firstElementChild.tabIndex = 0
  }
  if (root.matches('lumen-media-transition')) {
    bindMedia(root, signal, isReduced)
    return
  }
  if (root.matches('lumen-hover-preview')) {
    bindPreview(root, signal)
    return
  }
  if (reduced) return
  root.setAttribute('data-moving', '')
  signal.addEventListener('abort', () => {
    root.removeAttribute('data-moving')
  })
  if (root.matches('lumen-intro-loader')) {
    bindIntro(root, signal)
    return
  }
  if (root.matches('lumen-image-mosaic')) {
    bindMosaic(root, signal)
    return
  }
  if (root.matches('lumen-guidelines')) {
    window.addEventListener(
      'pointermove',
      event => {
        if (event.pointerType === 'mouse')
          root.style.setProperty('--ui-guide-offset', `${(event.clientX / window.innerWidth - 0.5) * 40}px`)
      },
      { signal }
    )
    return
  }
  bindScroll(root, signal)
}

/** Register only the requested scene tags. Safe during SSR and repeated hydration. */
export const defineLumenScenes = (names: readonly LumenSceneName[] = []) => {
  if (typeof customElements === 'undefined') return
  for (const tag of names.length ? names.map(name => lumenSceneTags[name]) : Object.values(lumenSceneTags)) {
    if (customElements.get(tag)) continue
    customElements.define(
      tag,
      class extends HTMLElement {
        private lifecycle?: AbortController
        connectedCallback() {
          this.lifecycle?.abort()
          const lifecycle = new AbortController()
          this.lifecycle = lifecycle
          const { signal } = lifecycle
          const preference = getReducedMotionPreference(window)
          // The scene, any ancestor through slots and shadow hosts, or the page can pause motion.
          const isReduced = () => Boolean(preference?.matches) || hasReducedMotionScope(this)
          let active: AbortController | undefined
          let reduced: boolean | undefined
          const refresh = () => {
            active?.abort()
            active = new AbortController()
            reduced = isReduced()
            activate(this, active.signal, reduced, isReduced)
          }
          // Restart only when the reduced state flips; aborting the old run stops in-flight motion.
          const refreshMotion = () => {
            if (reduced !== undefined && isReduced() !== reduced) refresh()
          }
          const observer = new MutationObserver(refresh)
          observer.observe(this, {
            childList: true,
            attributes: true,
            attributeFilter: ['data-duration', 'data-from', 'data-to', 'data-sticky', 'data-velocity', 'data-snap']
          })
          const scopeObserver = new MutationObserver(() => {
            observeMotionPath(scopeObserver, this)
            refreshMotion()
          })
          observeMotionPath(scopeObserver, this)
          if (typeof preference?.addEventListener === 'function') {
            preference.addEventListener('change', refreshMotion, { signal })
          }
          window.addEventListener(lumenMotionChangeEventName, refreshMotion, { signal })
          signal.addEventListener('abort', () => {
            observer.disconnect()
            scopeObserver.disconnect()
            active?.abort()
          })
          queueMicrotask(() => {
            if (!signal.aborted) refresh()
          })
        }
        disconnectedCallback() {
          this.lifecycle?.abort()
        }
      }
    )
  }
}
