import {
  auditLumenPalette,
  createLumenPalette,
  exportLumenPaletteCss,
  exportLumenThemePackNative,
  hslTokenToHexColor,
  type LumenPalette,
  type LumenPaletteSeeds,
  type LumenThemePackNativeTarget,
  lumenPaletteStarters,
  lumenPaletteToThemePack,
  parseLumenPaletteSeeds,
  serializeLumenThemePack
} from '@santi020k/lumen-core'

export const paletteStyles = [
  'default',
  'paper',
  'luminous',
  'voltage',
  'studio',
  'mono',
  'aura',
  'dots',
  'signal',
  'classic'
] as const

export type PaletteStyle = (typeof paletteStyles)[number]

export interface PaletteGeneratorInput {
  name: string
  seeds: unknown
  nativeTarget: LumenThemePackNativeTarget
}

export type PaletteGeneratorResult =
  | {
      ok: true
      palette: LumenPalette
      css: string
      pack: string
      native: string
      findings: number
    }
  | { ok: false; field: 'name' | 'seeds'; message: string }

const namePattern = /^[a-z][a-z\d-]{0,47}$/u
const nativeTargets: readonly LumenThemePackNativeTarget[] = ['react-native', 'swiftui', 'compose']

export const isNativeTarget = (value: string): value is LumenThemePackNativeTarget =>
  nativeTargets.some(target => target === value)

export const isPaletteStyle = (value: string): value is PaletteStyle => paletteStyles.some(style => style === value)

/** Pure output builder shared by the page script and its tests. */
export const buildPaletteOutputs = ({ name, seeds, nativeTarget }: PaletteGeneratorInput): PaletteGeneratorResult => {
  if (!namePattern.test(name))
    return {
      ok: false,
      field: 'name',
      message: 'Use lowercase letters, digits and hyphens, starting with a letter.'
    }

  let parsed: LumenPaletteSeeds

  try {
    parsed = parseLumenPaletteSeeds(seeds)
  } catch (error) {
    return { ok: false, field: 'seeds', message: error instanceof Error ? error.message : 'Invalid palette seeds.' }
  }

  const palette = createLumenPalette(parsed)
  const pack = lumenPaletteToThemePack(name, palette)
  const audit = auditLumenPalette(palette)

  return {
    ok: true,
    palette,
    css: exportLumenPaletteCss(name, palette),
    pack: serializeLumenThemePack(pack),
    native: exportLumenThemePackNative(pack, nativeTarget).source,
    findings: audit.light.findings.length + audit.dark.findings.length
  }
}

export const starterHex = (channels: string): string => hslTokenToHexColor(channels).toLowerCase()

export const statusMessage = (findings: number, gradient: boolean): string => {
  if (findings > 0) return `${findings} contrast findings. Pick a deeper brand color or lower the contrast target.`

  return gradient
    ? 'Every text and action pair, and the button label across the whole gradient, meets the contrast target in both schemes.'
    : 'Every text and action pair meets the contrast target in both schemes.'
}

const input = (root: HTMLElement, id: string): HTMLInputElement | null => {
  const element = root.querySelector(`#${id}`)

  return element instanceof HTMLInputElement ? element : null
}

const select = (root: HTMLElement, id: string): HTMLSelectElement | null => {
  const element = root.querySelector(`#${id}`)

  return element instanceof HTMLSelectElement ? element : null
}

const output = (root: HTMLElement, id: string): HTMLTextAreaElement | null => {
  const element = root.querySelector(`#${id}`)

  return element instanceof HTMLTextAreaElement ? element : null
}

/** Default end and middle colors for the gradient controls, chosen to read well with the Clay starter. */
export const gradientDefaults = { to: '#be185d', via: '#9333ea', angle: 135 } as const

const readGradient = (root: HTMLElement): Record<string, unknown> | null => {
  if (!(input(root, 'palette-gradient')?.checked ?? false)) return null

  const withMiddle = input(root, 'palette-gradient-via-enabled')?.checked ?? false

  return {
    to: input(root, 'palette-gradient-to')?.value,
    ...(withMiddle ? { via: input(root, 'palette-gradient-via')?.value } : {}),
    angle: Number(input(root, 'palette-gradient-angle')?.value ?? String(gradientDefaults.angle))
  }
}

const readSeeds = (root: HTMLElement): Record<string, unknown> => {
  const followBrand = input(root, 'palette-neutral-follow')?.checked ?? true
  const deriveAccent = input(root, 'palette-accent-derive')?.checked ?? true
  const gradient = readGradient(root)

  return {
    brand: input(root, 'palette-brand')?.value,
    ...(deriveAccent ? {} : { accent: input(root, 'palette-accent')?.value }),
    ...(followBrand ? {} : { neutralHue: Number(input(root, 'palette-neutral-hue')?.value) }),
    neutralTint: Number(input(root, 'palette-neutral-tint')?.value ?? '30') / 100,
    actions: select(root, 'palette-actions')?.value,
    contrast: select(root, 'palette-contrast')?.value,
    ...(gradient ? { brandGradient: gradient } : {})
  }
}

const setStarterState = (root: HTMLElement, active: string): void => {
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-palette-starter]'))
    button.setAttribute('aria-pressed', String(button.dataset.paletteStarter === active))
}

const applyStarter = (root: HTMLElement, name: string): void => {
  const starter = Object.entries(lumenPaletteStarters).find(([key]) => key === name)?.[1]

  if (!starter) return

  const { seeds } = starter
  const brand = input(root, 'palette-brand')
  const accent = input(root, 'palette-accent')
  const accentDerive = input(root, 'palette-accent-derive')
  const neutralFollow = input(root, 'palette-neutral-follow')
  const neutralHue = input(root, 'palette-neutral-hue')
  const neutralTint = input(root, 'palette-neutral-tint')
  const actions = select(root, 'palette-actions')
  const gradient = input(root, 'palette-gradient')

  if (brand) brand.value = starterHex(seeds.brand)

  // Starters carry no gradient, and the Studio starter's ink actions can't take one.
  if (gradient) gradient.checked = false

  if (accentDerive) accentDerive.checked = !('accent' in seeds)

  if (accent && 'accent' in seeds) accent.value = starterHex(seeds.accent)

  if (neutralFollow) neutralFollow.checked = !('neutralHue' in seeds)

  if (neutralHue && 'neutralHue' in seeds) neutralHue.value = String(seeds.neutralHue)

  if (neutralTint) neutralTint.value = String(Math.round(seeds.neutralTint * 100))

  if (actions) actions.value = 'actions' in seeds ? seeds.actions : 'brand'

  // Native selects stay the source of truth; enhanced triggers listen for change.
  actions?.dispatchEvent(new Event('change', { bubbles: true }))
}

const stylesheet = (): HTMLStyleElement => {
  const existing = document.head.querySelector('style[data-palette-generator]')

  if (existing instanceof HTMLStyleElement) return existing

  const created = document.createElement('style')

  created.dataset.paletteGenerator = ''

  document.head.append(created)

  return created
}

const render = (root: HTMLElement): void => {
  const nameInput = input(root, 'palette-name')
  const nativeValue = select(root, 'palette-native-target')?.value ?? 'swiftui'
  const status = root.querySelector<HTMLElement>('[data-palette-status]')
  const preview = root.querySelector<HTMLElement>('[data-palette-preview]')
  const name = nameInput?.value.trim() ?? ''

  const result = buildPaletteOutputs({
    name,
    seeds: readSeeds(root),
    nativeTarget: isNativeTarget(nativeValue) ? nativeValue : 'swiftui'
  })

  nameInput?.setAttribute('aria-invalid', String(!result.ok && result.field === 'name'))

  if (!result.ok) {
    if (status) status.textContent = result.message

    return
  }

  stylesheet().textContent = result.css

  if (preview) {
    const style = select(root, 'palette-style')?.value ?? 'default'
    const scheme = select(root, 'palette-scheme')?.value === 'dark' ? 'dark' : 'light'

    preview.dataset.lumenPalette = name
    preview.dataset.lumenPreset = isPaletteStyle(style) ? style : 'default'
    preview.dataset.lumenScheme = scheme
  }

  const css = output(root, 'palette-css')
  const pack = output(root, 'palette-pack')
  const native = output(root, 'palette-native')

  if (css) css.value = result.css

  if (pack) pack.value = result.pack

  if (native) native.value = result.native

  if (status) status.textContent = statusMessage(result.findings, result.palette.gradient !== undefined)
}

export const initializePaletteGenerator = (): void => {
  const root = document.querySelector<HTMLElement>('[data-palette-generator]')

  if (!root || root.dataset.paletteGeneratorReady === 'true') return

  root.dataset.paletteGeneratorReady = 'true'

  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('[data-palette-starter]') : null

    if (!(button instanceof HTMLButtonElement)) return

    const name = button.dataset.paletteStarter ?? ''

    // Applying a starter fires a change event that clears the pressed starter, so mark it afterwards.
    applyStarter(root, name)

    setStarterState(root, name)

    render(root)
  })

  const refresh = (event: Event): void => {
    if (event.target instanceof Element && event.target.closest('[data-palette-seed]')) setStarterState(root, '')

    render(root)
  }

  root.addEventListener('input', refresh)

  root.addEventListener('change', refresh)

  render(root)
}
