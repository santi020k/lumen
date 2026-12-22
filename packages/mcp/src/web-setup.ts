import type { LumenData, LumenFramework, LumenSetupCode } from './data.js'

export const themeSwitchNotes: Record<LumenFramework, string> = {
  astro: 'For a theme switch, render <ThemeToggle /> with UIPrimitives mounted.',
  elements: 'For a theme switch, render <lumen-theme-toggle> after registering ThemeToggle.',
  react:
    'Wire the switch with const { isDark, toggleTheme } = useThemeToggle(); <ThemeToggle aria-pressed={isDark} onClick={toggleTheme} />. ThemeToggle alone only renders the button.'
}

export const themeStartup: Record<LumenFramework, string> = {
  astro: 'Use ThemeScript from @santi020k/lumen-astro/theme-script in <head>.',
  elements: 'Inline the output of createLumenThemeScript() from @santi020k/lumen-core in a script in <head>.',
  react: 'In a server-rendered <head>, use ThemeScript from @santi020k/lumen-react/server.'
}

// The foundation sets fonts and colors on component roots only, so React and Elements apps paint the document.
export const pageBaseCss: LumenSetupCode = {
  code: 'body {\n  margin: 0;\n  background: hsl(var(--canvas));\n  color: hsl(var(--ink));\n  font-family: var(--ui-font);\n}',
  language: 'css'
}

/** Review details that were easy to miss even on screens that passed the interaction and axe checks. */
export const webPolish =
  'At phone and desktop widths in both themes, check the active navigation state, align numeric headings with their values and leave space between labels and meters. Check wrapped labels, warning contrast and the order of recent activity.'

/** Keep only the setup still needed after the batch has merged the imports, styles and examples. */
export const webBatchSetup = (framework: LumenFramework, names: ReadonlySet<string>, data: LumenData): string => {
  const { packages, peers, runtime } = data.setup.targets[framework]
  const adapters = packages.map(entry => `${entry.name}@${entry.version}`)
  const requirements = peers.map(peer => `${peer.name} ${peer.range}${peer.optional ? ' (optional)' : ''}`)
  const lines = [
    `This catalog covers ${adapters.join(', ')}. Install missing packages with the project package manager.`
  ]

  if (requirements.length > 0) lines.push(`Peer requirements include ${requirements.join(', ')}.`)

  if (framework === 'astro') {
    const interactive = data.components.some(
      component => names.has(component.name) && component.frameworkDetails.astro.behavior
    )

    if (interactive && runtime.code) lines.push(runtime.summary, '```astro', runtime.code.code, '```')
    else if (interactive) lines.push(runtime.summary)
    else lines.push('Static components need no runtime.')
  } else {
    lines.push('Add the page base once to global CSS if missing.', '```css', pageBaseCss.code, '```')
    if (framework === 'elements') {
      const list = [...names].map(name => JSON.stringify(name)).join(', ')
      lines.push(
        `Register once before rendering with defineLumenElements([${list}]). Include other tags used by your markup.`
      )
    } else {
      lines.push(runtime.summary)
    }
  }

  lines.push(
    'Keep the existing <html> defaults. Light is the default. Set data-theme="dark" for dark mode. Use data-ui-density="compact", "comfortable" or "spacious" for an explicit density. A named preset needs its stylesheet and data-lumen-preset.'
  )
  if (names.has('ThemeToggle')) lines.push(themeSwitchNotes[framework], themeStartup[framework])
  lines.push(webPolish)

  return lines.join('\n')
}
