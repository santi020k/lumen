import { type Design, effects, type mixerIcons, type SavedMix, type Setting } from './button-mixer'

type Motion = Partial<Record<Setting['id'], [duration: number, color?: string, reversed?: boolean]>>

function createMix(
  name: string,
  label: string,
  icon: Exclude<(typeof mixerIcons)[number], 'none'>,
  shape: Design['shape'],
  [from, to, angle, ink = '#ffffff']: [string, string, number, string?],
  motion: Motion,
  size: Design['size'] = 'default'
): SavedMix {
  return {
    name,
    base: 0,
    design: { label, icon, shape, size, gradient: true, from, to, angle, ink },
    settings: effects.map(({ id, duration }) => {
      const options = motion[id]
      return {
        id,
        enabled: Boolean(options),
        duration: options?.[0] ?? duration,
        reversed: options?.[2] ?? false,
        ...(options?.[1] ? { color: options[1] } : {})
      }
    })
  }
}

export const galleryPageSize = 4
export const gallery = [
  createMix('Ultraviolet', 'Create', 'sparkles', 'pill', ['#4931ca', '#a119a8', 112], {
    orbit: [1700, '#ffbaff'],
    shine: [920],
    roll: [420, '#fff2bf'],
    launch: [600]
  }),
  createMix('Acid flash', 'Boost', 'zap', 'default', ['#eaff75', '#85ef48', 140, '#132508'], {
    shine: [480, '#ffffff', true],
    launch: [360, '#20610c']
  }),
  createMix('Polar night', 'Explore', 'arrow-up-right', 'default', ['#20304b', '#090b1c', 165], {
    orbit: [2100, '#43edff', true],
    roll: [540, '#91faff', true],
    launch: [780, '#61edff']
  }),
  createMix(
    'Peach fizz',
    'Like',
    'heart',
    'pill',
    ['#ffb883', '#ff7996', 105, '#480627'],
    { shine: [680], roll: [340, '#731743'], launch: [520, '#8b1239', true] },
    'lg'
  ),
  createMix('Sea glass', 'Send', 'send', 'pill', ['#adfff0', '#51d5e7', 145, '#053643'], {
    orbit: [1680, '#037381'],
    shine: [1100],
    launch: [580]
  }),
  createMix(
    'Redline',
    'Play',
    'play',
    'square',
    ['#d11837', '#8f0521', 90],
    { shine: [390], roll: [290, '#ffe292', true] },
    'lg'
  ),
  createMix('Moonstone', 'Get app', 'download', 'default', ['#ffffff', '#b5bfd6', 175, '#181c2e'], {
    orbit: [2400, '#65739f', true],
    launch: [800, '#3a4685', true]
  }),
  createMix('Amber dial', 'Unlock', 'star', 'pill', ['#3d2610', '#1a0d06', 130, '#ffe3a1'], {
    orbit: [1900, '#ffbf46'],
    shine: [1300, '#ffb423', true],
    roll: [620]
  }),
  createMix(
    'Blue hour',
    'Next',
    'arrow-right',
    'pill',
    ['#125bdf', '#3023a4', 130],
    { shine: [720, '#92f9ff'], launch: [460] },
    'lg'
  ),
  createMix('Matcha', 'Join', 'plus', 'default', ['#e2f7c9', '#8dd7a2', 125, '#133d2b'], {
    roll: [550, '#215038', true],
    launch: [600, '#215038', true]
  }),
  createMix(
    'Ink ribbon',
    'Read',
    'arrow-up-right',
    'square',
    ['#171420', '#42334e', 95],
    { orbit: [1350, '#ff8ed6'], roll: [400, '#ffcbed'], launch: [440] },
    'sm'
  ),
  createMix('Orchid mist', 'Save', 'check', 'pill', ['#eac3ff', '#a7b7ff', 110, '#281552'], {
    orbit: [2150, '#743ead', true],
    shine: [830],
    roll: [470, '#4d2a84', true]
  })
]

export function setupGallery(root: HTMLElement, apply: (item: SavedMix) => void) {
  const expand = root.querySelector<HTMLButtonElement>('[data-expand-gallery]')
  const pairs = Array.from(root.querySelectorAll<HTMLElement>('.pair'))
  expand?.addEventListener('click', () => {
    const open = expand.getAttribute('aria-expanded') !== 'true'
    expand.setAttribute('aria-expanded', String(open))
    expand.textContent = open ? 'Show fewer' : `Show all ${gallery.length}`
    for (const pair of pairs.slice(galleryPageSize)) pair.hidden = !open
  })
  for (const pair of pairs) {
    const previews = pair.querySelectorAll('.swatch button')
    const sync = () => {
      for (const preview of previews)
        preview.toggleAttribute('data-ui-button-preview', pair.matches(':hover,:focus-within'))
    }
    for (const event of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) pair.addEventListener(event, sync)
    for (const action of pair.querySelectorAll<HTMLButtonElement>('[data-gallery-apply]')) {
      action.addEventListener('click', () => {
        const item = gallery[Number(action.dataset.galleryApply)]
        if (!item) return
        apply(item)
        root.querySelector<HTMLButtonElement>('[data-sample]:not([hidden])')?.focus({ preventScroll: true })
        root.querySelector('.stages')?.scrollIntoView({ behavior: 'instant', block: 'start' })
      })
    }
  }
}
