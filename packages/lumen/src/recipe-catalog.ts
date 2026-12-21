import { getLumenItemTargets, type LumenAddTarget } from './installer.js'
import { lumenRegistry } from './registry-data.js'
import type { LumenRegistry } from './registry-types.js'
import { terminalLine } from './terminal-output.js'

/** One recipe in `lumen list recipes`; `--json` prints an array of these. */
export interface LumenRecipeSummary {
  components: string[]
  description?: string
  name: string
  /** Targets with starter files, in astro, react, elements order. */
  targets: LumenAddTarget[]
}

/** Lists registry recipes, optionally only those with starter files for one target. */
export const listLumenRecipes = async (
  registry: LumenRegistry = lumenRegistry,
  target?: LumenAddTarget
): Promise<LumenRecipeSummary[]> => {
  const recipes = await Promise.all(
    registry.items
      .filter(item => item.type === 'recipe')
      .map(async item => {
        const description = item.description?.trim()

        return {
          components: [...(item.components ?? [])],
          ...(description ? { description } : {}),
          name: item.name,
          targets: await getLumenItemTargets(item)
        }
      })
  )

  return target ? recipes.filter(recipe => recipe.targets.includes(target)) : recipes
}

/** Formats recipe summaries as the text `lumen list recipes` prints. */
export const formatLumenRecipeList = (recipes: readonly LumenRecipeSummary[], target?: LumenAddTarget): string => {
  const targetFlag = target ? ` --target ${target}` : ' --target <astro|react|elements>'

  return [
    `${recipes.length} recipe${recipes.length === 1 ? '' : 's'}${target ? ` with ${target} starters` : ''}.`,
    `Install several at once: lumen add <recipe> [<recipe>...]${targetFlag}`,
    ...recipes.flatMap(recipe => {
      const targets = target ? '' : ` (${recipe.targets.join(', ') || 'no starters'})`
      const description = recipe.description ? `: ${recipe.description}` : ''

      return [
        '',
        `${recipe.name}${targets}${description}`,
        ...(recipe.components.length ? [`  components: ${recipe.components.join(', ')}`] : [])
      ]
    })
  ]
    .map(terminalLine)
    .join('\n')
}
