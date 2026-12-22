import { chooseStarterTheme, readStarterTheme, starterThemeChangeEvent, stepStarterTheme } from './theme'
import { findStarterTheme } from './themes'

const gallery = document.querySelector<HTMLFieldSetElement>('[data-starter-theme-gallery]')
const options = gallery?.querySelectorAll<HTMLInputElement>('input[type="radio"]')
const preview = document.querySelector<HTMLElement>('[data-starter-preview]')
const caption = preview?.querySelector<HTMLElement>('[data-starter-preview-caption]')

/** The header, gallery, artwork and command menu share one preference. */
const syncPreview = () => {
  const { family, mode } = readStarterTheme()
  const theme = findStarterTheme(family)

  for (const option of options ?? []) option.checked = option.value === family
  if (caption && theme) caption.textContent = `${theme.label} · ${mode === 'dark' ? 'Dark' : 'Light'}`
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
