import type { LumenData, LumenThemeSnapshot } from './data.js'
import { normalize } from './normalize.js'

/** What `lumen_get_tokens` lists for each theme without a `theme` argument: enough to pick and apply it on the web. */
export type LumenThemeSummary = Pick<
  LumenThemeSnapshot,
  'description' | 'id' | 'kind' | 'label' | 'presetAttribute' | 'stylesheet' | 'themeAttribute'
>

// Case, separators and camel-case boundaries are not significant in theme ids and labels.
const compactName = (value: string): string => normalize(value).replaceAll('-', '')

/** A theme by id or label, such as `paper`, `Paper` or `santi020k-mono`. */
export const resolveTheme = (name: string, data: LumenData): LumenThemeSnapshot | undefined => {
  const target = compactName(name)

  return data.tokens.themes.find(theme => compactName(theme.id) === target || compactName(theme.label) === target)
}

export const themeSummary = (theme: LumenThemeSnapshot): LumenThemeSummary => ({
  description: theme.description,
  id: theme.id,
  kind: theme.kind,
  label: theme.label,
  presetAttribute: theme.presetAttribute,
  stylesheet: theme.stylesheet,
  themeAttribute: theme.themeAttribute
})
