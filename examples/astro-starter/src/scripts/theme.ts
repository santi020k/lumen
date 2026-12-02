import { defaultStarterTheme, findStarterTheme, type StarterTheme } from './themes'

type Mode = 'dark' | 'light'

const themeSelect = document.querySelector<HTMLSelectElement>('#starter-theme')

const modeToggle = document.querySelector<HTMLButtonElement>('[data-starter-mode]')

const root = document.documentElement

const currentMode = (): Mode => (root.dataset.lumenScheme === 'dark' ? 'dark' : 'light')

const currentTheme = (): StarterTheme => findStarterTheme(root.dataset.starterFamily) ?? defaultStarterTheme

const syncModeToggle = () => {
  if (!modeToggle) return

  const { root: rootTheme } = currentTheme()
  const isDark = currentMode() === 'dark'

  modeToggle.dataset.darkTheme = `${rootTheme}-dark`

  modeToggle.dataset.lightTheme = `${rootTheme}-light`

  modeToggle.setAttribute('aria-pressed', String(isDark))

  modeToggle.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} mode`)
}

const applyTheme = (theme: StarterTheme, mode: Mode) => {
  root.dataset.starterFamily = theme.value

  root.dataset.lumenScheme = mode

  root.dataset.theme = `${theme.root}-${mode}`

  if (theme.preset) root.dataset.lumenPreset = theme.preset
  else delete root.dataset.lumenPreset

  root.classList.toggle('dark', mode === 'dark')

  syncModeToggle()

  try {
    localStorage.setItem('lumen-starter-family', theme.value)

    localStorage.setItem('lumen-starter-mode', mode)
  } catch {
    /* Applying a theme does not require persistent storage. */
  }
}

if (themeSelect) {
  themeSelect.value = currentTheme().value

  // The enhanced picker reads the native value when it hears `change`.
  themeSelect.dispatchEvent(new Event('change'))
}

syncModeToggle()

themeSelect?.addEventListener('change', () => {
  const theme = findStarterTheme(themeSelect.value)

  if (theme && theme.value !== root.dataset.starterFamily) applyTheme(theme, currentMode())
})

modeToggle?.addEventListener('click', () => {
  applyTheme(currentTheme(), currentMode() === 'dark' ? 'light' : 'dark')
})
