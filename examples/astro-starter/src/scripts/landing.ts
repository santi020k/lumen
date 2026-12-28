import { chooseStarterTheme, readStarterTheme, starterThemeChangeEvent, stepStarterTheme } from './theme'
import { collapsedThemeGalleryValues, findStarterTheme, starterThemeGalleryPreviewCount } from './themes'

const gallery = document.querySelector<HTMLFieldSetElement>('[data-starter-theme-gallery]')
const options = Array.from(gallery?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [])
const preview = document.querySelector<HTMLElement>('[data-starter-preview]')
const compare = preview?.querySelector<HTMLButtonElement>('[data-starter-compare]')
const caption = preview?.querySelector<HTMLElement>('[data-starter-preview-caption]')
const more = document.querySelector<HTMLButtonElement>('[data-starter-theme-more]')
const moreText = more?.querySelector<HTMLElement>('[data-starter-theme-more-text]')
const previewCount = Number(gallery?.dataset.starterThemePreviewCount) || starterThemeGalleryPreviewCount
let expanded = false

const canCollapse = more !== null && options.length > previewCount

/** Collapsed, the gallery keeps the first families and the chosen one. Hidden cards leave the tab order too. */
const syncGallery = (family: string) => {
  if (!more || !canCollapse) return

  const shown = new Set(
    collapsedThemeGalleryValues(
      options.map(option => option.value),
      family,
      previewCount
    )
  )

  for (const option of options) {
    const card = option.closest<HTMLElement>('.starter-landing-theme-card')

    if (card) card.hidden = !expanded && !shown.has(option.value)
  }

  gallery?.toggleAttribute('data-starter-collapsed', !expanded)
  more.setAttribute('aria-expanded', String(expanded))
  more.dataset.state = expanded ? 'open' : 'closed'
  moreText?.replaceChildren((expanded ? more.dataset.starterThemeLessLabel : more.dataset.starterThemeMoreLabel) ?? '')
}

/** The header, gallery, artwork and command menu share one preference. */
const syncPreview = () => {
  const { family, mode } = readStarterTheme()
  const theme = findStarterTheme(family)

  for (const option of options) option.checked = option.value === family
  if (compare) compare.textContent = family === 'dots' ? 'Try Harbor' : 'Try Dots'
  if (caption && theme) caption.textContent = `${theme.label} · ${mode === 'dark' ? 'Dark' : 'Light'}`
  syncGallery(family)
}

// Focus stays on the button; its expanded state tells assistive technology that more families appeared.
if (more && canCollapse) {
  more.addEventListener('click', () => {
    expanded = !expanded
    syncGallery(readStarterTheme().family)
  })
  more.hidden = false
}

if (compare) {
  compare.addEventListener('click', () => {
    chooseStarterTheme(readStarterTheme().family === 'dots' ? 'harbor' : 'dots')
  })
  compare.hidden = false
}

syncPreview()
document.addEventListener(starterThemeChangeEvent, syncPreview)

for (const button of preview?.querySelectorAll<HTMLButtonElement>('[data-starter-step]') ?? []) {
  button.addEventListener('click', () => {
    stepStarterTheme(button.dataset.starterStep === 'previous' ? -1 : 1)
  })
  button.hidden = false
}

if (gallery) {
  gallery.addEventListener('change', event => {
    const { target } = event

    if (target instanceof HTMLInputElement && target.checked) chooseStarterTheme(target.value)
  })

  // Swatches show each family's typeface. Wait until the gallery is close, so the page loads no unseen fonts.
  const fontObserver = new IntersectionObserver(
    entries => {
      if (!entries.some(entry => entry.isIntersecting)) return

      gallery.dataset.starterFonts = 'ready'
      fontObserver.disconnect()
    },
    { rootMargin: '50% 0px' }
  )

  fontObserver.observe(gallery)
}
