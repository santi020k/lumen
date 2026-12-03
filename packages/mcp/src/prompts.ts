import { completable, type GetPromptResult, type McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod'

import { type LumenSetupTarget, lumenSetupTargets } from './data.js'
import { lumenMigrationTargets } from './migration.js'

/** Web frameworks, Dioxus, and native platforms a workflow prompt can target; the same set as lumen_get_setup. */
export const lumenPromptTargets = lumenSetupTargets

export type LumenPromptTarget = LumenSetupTarget

/** Upper bound for free-text prompt arguments, so one request cannot inflate every message. */
export const maxPromptArgumentLength = 4000

const webTargets: readonly LumenPromptTarget[] = ['astro', 'react', 'elements']

// Completion receives the partial text the user has typed, which need not be a valid value yet.
const completeFrom =
  <Value extends string>(values: readonly Value[]) =>
  (value: string | undefined): Value[] => {
    const prefix = (value ?? '').trim().toLowerCase()

    return values.filter(candidate => candidate.startsWith(prefix))
  }

// The SDK unwraps an optional argument before it looks for a completer, so the completer marks the
// inner enum rather than the optional wrapper.
const targetArgument = completable(z.enum(lumenPromptTargets), completeFrom(lumenPromptTargets))
  .optional()
  .meta({
    description: `Target framework or platform: ${lumenPromptTargets.join(', ')}. Omit to detect it from the project.`
  })

const textArgument = (description: string) =>
  z.string().trim().min(1).max(maxPromptArgumentLength).meta({ description })

const targetLine = (target: LumenPromptTarget | undefined): string =>
  target
    ? `Target: ${target}.`
    : 'Target: detect the framework or native platform from the project before choosing an adapter.'

const isWebTarget = (target: LumenPromptTarget | undefined): boolean =>
  target === undefined || webTargets.includes(target)

const isNativeTarget = (target: LumenPromptTarget | undefined): boolean =>
  target === 'react-native' || target === 'swiftui' || target === 'compose'

const contractStep = (target: LumenPromptTarget | undefined): string => {
  if (isNativeTarget(target))
    return 'Read each selected contract with lumen_get_native_component at detail "usage" for that platform.'

  if (target === 'dioxus')
    return 'Read each selected contract with lumen_get_component, framework "dioxus", at detail "usage"; request "source" only for a specific missing detail.'

  return 'Read each selected contract with lumen_get_component at detail "usage" for the target framework; request "source" only for a specific missing detail.'
}

const reviewContractStep = (target: LumenPromptTarget | undefined): string => {
  if (isWebTarget(target))
    return '2. Run lumen_validate on each reviewed Astro, React, or Elements file as a first pass, then confirm every reported issue in context before listing it.'

  if (target === 'dioxus')
    return '2. Compare usage with lumen_get_component and framework "dioxus"; lumen_validate checks web files only, so check Rust against the installed crate.'

  return '2. Compare usage with lumen_get_native_component for the platform; lumen_validate checks web files only.'
}

const userMessage = (text: string): GetPromptResult => ({
  messages: [{ content: { text, type: 'text' }, role: 'user' }]
})

const quoted = (label: string, value: string): string => `${label}:\n<<<\n${value}\n>>>`

export const buildPromptText = (args: { request: string; target?: LumenPromptTarget | undefined }): string =>
  [
    'Build the interface below with Lumen UI, following its real component contracts.',
    targetLine(args.target),
    quoted('Request', args.request),
    'Workflow:',
    '1. Inspect the project: framework, package manager, global style entry, theme overrides, and the resolved installed Lumen versions from the lockfile.',
    '2. Call lumen_check_compatibility with the exact installed versions. On a mismatch, rely on the installed public types and README instead of this catalog, and do not upgrade the app.',
    '3. If Lumen is not set up yet, call lumen_get_setup for the target, the package manager, and any requested theme.',
    '4. Plan the screen as product structure and states, then call lumen_search with the target and limit 5 (kind "component", "native-component", or "recipe"). Widen only when results do not cover the need.',
    `5. ${contractStep(args.target)} Inspect a related recipe with lumen_get_recipe when several primitives compose one flow.`,
    '6. Use lumen_get_tokens before custom styling, and lumen_search_icons for every icon name.',
    isWebTarget(args.target)
      ? '7. Run lumen_validate on each generated Astro, React, or Elements file and fix reported errors; treat warnings as review prompts.'
      : '7. Verify the generated code against the installed adapter types; lumen_validate checks Astro, React, and Elements only.',
    '8. Verify keyboard, focus, accessible names, and loading, empty, error, and disabled states, then run the project checks for the edited surface.',
    'Rules: never invent a component, prop, variant, event, icon, or import path. Prefer Lumen primitives over hand-built replacements. Default to Select for option lists and Combobox for searchable choices on the web. Use only semantic tokens, not a second palette. Keep state in the host application.'
  ].join('\n\n')

export const reviewPromptText = (args: { scope: string; target?: LumenPromptTarget | undefined }): string =>
  [
    'Review the Lumen interface below. Report evidence-backed findings only; do not edit files or upgrade dependencies.',
    targetLine(args.target),
    quoted('Scope', args.scope),
    'Workflow:',
    '1. Resolve the installed Lumen versions and call lumen_check_compatibility. When versions differ, review against the installed public types instead of this catalog.',
    reviewContractStep(args.target),
    '3. Check setup once per app: the Astro UIPrimitives runtime, React behavior hooks, Elements registration, Dioxus LumenStyles and LumenTheme, or the native provider and theme.',
    '4. Look for duplicate primitive implementations, incorrect compound children, raw palettes, removed Lumen 6 APIs, and unknown icon names (lumen_search_icons).',
    '5. Review interactions and states: keyboard and focus paths, dismissal, accessible names, validation, loading, empty, and error feedback, touch targets, reduced motion, and phone and desktop layout.',
    'Report findings in priority order with file locations, observable consequences, and suggested fixes. List the checks performed and any behavior you could not verify. Do not claim WCAG certification from an automated scan.'
  ].join('\n\n')

export const migratePromptText = (args: {
  target?: LumenPromptTarget | undefined
  targetVersion: (typeof lumenMigrationTargets)[number]
}): string =>
  [
    `Plan and implement the requested Lumen upgrade to ${args.targetVersion}. Do not pick a newer major than requested.`,
    targetLine(args.target),
    'Workflow:',
    '1. Resolve the installed Lumen versions from package metadata and lock files, and preserve existing user changes.',
    `2. Call lumen_get_migration with targetVersion "${args.targetVersion}". Treat compatibility-review changes as required checks and adoption opportunities as optional.`,
    args.targetVersion === '5.0.0'
      ? '3. Preview the codemod with lumen migrate v5 --dry-run --json in the consumer before applying it. Projects older than Lumen 4 upgrade step by step.'
      : '3. Upgrade from Lumen 5 first, then run lumen doctor --json in the consumer to find removed compatibility surfaces. Projects older than Lumen 5 first run the Lumen 5 CLI migrations from their version in order (npx @santi020k/lumen@5 migrate v2, then v3, v4, and v5, each with --dry-run before --apply).',
    args.targetVersion === '5.0.0'
      ? '4. Update every Lumen package in the family to the versions the release manifest requires; Lumen 5 companion packages may keep their own versions.'
      : '4. Update every Lumen package in the family to the versions the release manifest requires; from Lumen 6 every published package, companions included, shares the Lumen major.',
    '5. Re-run lumen_check_compatibility, run lumen_validate on changed web files, and replace removed icon names using lumen_search_icons.',
    '6. Run the consumer typecheck, tests, lint, and build, and verify the affected rendered or native screens.',
    'Report the changes made, the checks run, and anything left for manual review.'
  ].join('\n\n')

/** Registers the build, review, and migrate workflow prompts that mirror the Lumen agent skills. */
export const registerLumenPrompts = (server: McpServer): void => {
  server.registerPrompt(
    'lumen-build',
    {
      argsSchema: z.strictObject({
        request: textArgument('The interface or change to build with Lumen.'),
        target: targetArgument
      }),
      description:
        'Build or restyle an interface from Lumen component contracts, with setup, search, tokens, icons, and validation steps.',
      title: 'Build with Lumen'
    },
    args => userMessage(buildPromptText(args))
  )

  server.registerPrompt(
    'lumen-review',
    {
      argsSchema: z.strictObject({
        scope: textArgument('The files, screen, or change to review.'),
        target: targetArgument
      }),
      description: 'Review a Lumen interface for contracts, setup, tokens, accessibility, and Lumen 6 removals.',
      title: 'Review a Lumen interface'
    },
    args => userMessage(reviewPromptText(args))
  )

  server.registerPrompt(
    'lumen-migrate',
    {
      argsSchema: z.strictObject({
        target: targetArgument,
        targetVersion: completable(
          z
            .enum(lumenMigrationTargets)
            .default('6.0.0')
            .meta({ description: `Lumen version to migrate to: ${lumenMigrationTargets.join(' or ')}.` }),
          completeFrom(lumenMigrationTargets)
        )
      }),
      description: 'Plan and verify an explicitly requested Lumen upgrade with the version migration contract.',
      title: 'Migrate to a Lumen version'
    },
    args => userMessage(migratePromptText(args))
  )
}
