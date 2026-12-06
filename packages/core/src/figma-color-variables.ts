import {
  createFigmaVariableName,
  hslTokenToFigmaColor,
  type LumenFigmaVariable,
  type LumenFigmaVariableCollection,
  type LumenFigmaVariableExportOptions
} from './figma.js'
import { lumenTokenDescriptions } from './figma-token-descriptions.js'
import { type LumenThemeTokens, lumenColorTokenNames } from './theme.js'

/**
 * Internal single-mode color collection used by the theme builder and theme pack exporters.
 * Not exposed from a package entry point; consumers use `exportLumenThemePackFigma`.
 */
export const createFigmaColorCollection = (
  tokens: LumenThemeTokens,
  options: LumenFigmaVariableExportOptions = {}
): LumenFigmaVariableCollection => {
  const collectionName = options.collectionName ?? 'Lumen theme'
  const modeName = options.modeName ?? 'Light'
  const variablePrefix = options.variablePrefix ?? 'color'
  const variables: LumenFigmaVariable[] = []

  for (const token of lumenColorTokenNames) {
    const value = tokens[token]

    if (!value) continue

    variables.push({
      cssValue: `hsl(${value})`,
      description: lumenTokenDescriptions[token],
      name: createFigmaVariableName(token, variablePrefix),
      type: 'COLOR' as const,
      value: hslTokenToFigmaColor(value)
    })
  }

  return {
    collectionName,
    modes: [{ name: modeName, variables }]
  }
}
