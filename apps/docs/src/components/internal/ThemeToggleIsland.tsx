import { ThemeToggle, useThemeToggle } from '@santi020k/lumen-react'

/** A React toggle beside the Astro and Elements ones, so the shared theme contract can be checked. */
export const ThemeToggleIsland = () => {
  const { isDark, theme, toggleTheme } = useThemeToggle()

  return (
    <p>
      <ThemeToggle aria-label="React theme toggle" aria-pressed={isDark} id="react-toggle" onClick={toggleTheme} />
      <output data-react-theme>{theme}</output>
    </p>
  )
}
