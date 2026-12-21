import { completable, type GetPromptResult, type McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod'

import { type LumenSetupTarget, lumenNativeSetupPlatforms, lumenSetupTargets } from './data.js'
import { lumenIconFrameworks } from './icons.js'
import { lumen7DoctorGuidance, lumenMigrationTargets, reactNativeIconMigration } from './migration.js'
import { webPolish } from './web-setup.js'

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
  target !== undefined && webTargets.includes(target)

const isNativeTarget = (target: LumenPromptTarget | undefined): target is keyof typeof lumenNativeSetupPlatforms =>
  target !== undefined && target in lumenNativeSetupPlatforms

const webDesignContext =
  'Read any existing design brief (such as docs/design-brief.md). Inspect representative screens, project tokens and supplied references for recurring typography, spacing and imagery.'

const webLayoutCheck =
  'Try realistic titles and item counts in place of placeholders. Do repeated cards, badges or a three-column grid help comparison or hide priority? Does a template hero, oversized header or repeated decorative animation delay the main task?'

const webBuildGuidance = [
  webDesignContext,
  'For additions, preserve the existing design system. For new pages and redesigns, identify the audience, primary task and mobile reading order.',
  'When the brief leaves the layout open, compare two layouts with different focal points and content grouping before choosing a theme or palette.',
  webLayoutCheck,
  'Swiss, Editorial, Cinematic, Industrial, Boutique, Playful and Utility are optional art directions (https://lumen.santi020k.com/guides/design-playground). Never use these labels as preset names.',
  'Build the layout that best serves the task. For decisions worth reusing across pages, update the project brief or start a short Markdown brief if none exists.'
].join(' ')

const webReviewGuidance = [
  webDesignContext,
  webPolish,
  'At phone and desktop widths, check whether the audience can find the primary content or action. Trace the mobile reading order and keyboard focus as columns stack.',
  webLayoutCheck,
  'Judge changes against the request and the existing design system. Respect intentional departures, treat the brief as optional and report how each issue affects the task.'
].join(' ')

const targetGuidance = (target: LumenPromptTarget | undefined): string => {
  if (target === 'gpui')
    return 'Check Cargo.toml first. Use lumen-gpui with gpui-kit 1.0 for desktop controls and AI widgets. GPUI Community Edition uses lumen-gpui-ce for the theme picker and AI widgets. The zero-dependency lumen-gpui-theme crate provides tokens, ThemeSets, custom palettes and optional fonts and icons.'

  if (target === 'harmonyos')
    return 'ArkUI is a pilot on ohpm without a stability guarantee. Match the installed version to its exports. Use a pinned source checkout for unpublished APIs. Use platform "harmonyos" for native tools; React Native on HarmonyOS instead uses target and platform "react-native". Use LumenIcon with LumenIconName for shared icons. LumenTheme registers bundled fonts with LumenFontFamily.Inter by default; other families and System are explicit choices. Only the default semantic palette is supported, without named presets. Compile the consuming app with DevEco Studio and verify it on a device; catalog coverage is not device qualification.'

  if (target === 'react-native')
    return 'React Native on HarmonyOS is a separate pinned RNOH preview, not the ArkUI pilot. Keep target and platform "react-native". Before applying generic React Native install commands, Expo setup, or theme font loading to HarmonyOS, read https://github.com/santi020k/lumen/blob/main/docs/harmonyos.md and https://github.com/santi020k/lumen/blob/main/apps/playground-harmony/README.md. Preserve the documented React Native/RNOH/CLI and SVG, Safe Area Context, and date-picker port versions as one tuple, along with Metro aliases, native font registration, and the matching SDK. Do not substitute newer stable packages or assume Expo integrations work unchanged. Verify the native build and device behavior independently; bundle coverage does not establish runtime support.'

  if (target === 'widgetkit')
    return 'Use platform "swiftui" for native discovery and contracts, then select only LumenWidgetUI components. Check supportedPlatforms before implementation. Link LumenWidgetUI to the widget extension; keep timelines, App Intents, families, and backgrounds application-owned. Use SF Symbols with LumenWidgetIcon(systemName:), not canonical Lucide names. Rendering-mode styling is automatic; do not add an application LumenTheme or named preset.'

  if (target === 'wearos')
    return 'Use platform "compose" for native discovery and contracts, then select only com.santi020k:lumen-compose-wear components. Use LumenWearTheme inside the application-owned Wear Material theme. Select named themes only when lumen_get_setup lists them for this catalog; explicit values override a named theme palette. Keep navigation, rotary input, haptics, tiles, and lifecycle application-owned. Compile and verify the consuming app on a Wear OS target.'

  return 'Check supportedPlatforms on native contracts before choosing OS-specific components; an adapter key does not guarantee every component works on every operating system.'
}

// lumen_search_icons returns one snippet per match for targets with a canonical icon usage.
const iconSearchCall = (target: LumenPromptTarget | undefined): string => {
  const framework = lumenIconFrameworks.find(candidate => candidate === target)

  return framework ? `lumen_search_icons with framework "${framework}"` : 'lumen_search_icons'
}

const discoveryStep = (target: LumenPromptTarget | undefined): string => {
  if (target === 'gpui')
    return 'Call lumen_get_setup with target "gpui". Pass components such as Button or Tree for the gpui-kit desktop adapter. Omit components for theme setup and Community Edition guidance.'

  if (isNativeTarget(target))
    return `Call lumen_search with platform "${lumenNativeSetupPlatforms[target]}", kind "native-component", and limit 5.`

  if (isWebTarget(target))
    return `Skip discovery for known names. For unfamiliar components or recipes, use lumen_search with framework "${target}" and limit 5.`

  return target
    ? `Call lumen_search with framework "${target}", limit 5, and kind "component"${target === 'dioxus' ? '.' : ' or "recipe".'}`
    : 'Call lumen_search with the detected framework or native platform, limit 5, and the appropriate kind.'
}

const controlSourceRule = (target: LumenPromptTarget | undefined): string =>
  target === 'gpui'
    ? 'Reuse a project component or an installed Lumen control. Use a themed kit widget for any remaining gap in a gpui-kit app.'
    : 'For visible controls, reuse a project component built on Lumen or the target adapter’s public primitive.'

const contractStep = (target: LumenPromptTarget | undefined): string => {
  if (target === 'gpui')
    return 'Check imports and methods against the installed Rust crate. With gpui-kit 1.0, await the open_window task or use TaskExt to call .detach_and_log_err(cx). In Community Edition, use lumen_gpui_ce::{Badge, Button, Spinner} and keep gpui-kit imports out of the build.'

  if (isNativeTarget(target))
    return `Read every selected contract in one lumen_get_native_components call, platform "${lumenNativeSetupPlatforms[target]}", at detail "usage". Check packageName and supportedPlatforms for the intended application target.`

  if (target === 'dioxus')
    return 'Read each selected contract with lumen_get_component, framework "dioxus", at detail "usage"; request "source" only for a specific missing detail.'

  return `Read the selected contracts in one lumen_get_components call with includeSetup: true and framework "${target}". Reuse its icon snippets and search only for missing icons. Write the screen before requesting more details. Request deferred names in a later batch without setup. Use lumen_get_component for unresolved details.`
}

const reviewContractStep = (target: LumenPromptTarget | undefined): string => {
  if (isWebTarget(target))
    return '2. Run lumen_validate on each reviewed Astro, React, or Elements file as a first pass, then confirm every reported issue in context before listing it.'

  if (target === 'dioxus')
    return '2. Compare usage with lumen_get_component and framework "dioxus"; lumen_validate checks web files only, so check Rust against the installed crate.'

  if (target === 'gpui')
    return '2. Compare controls, theme, fonts and icons with lumen_get_setup (target: "gpui") and the installed Rust crate. Pass components only for lumen-gpui desktop controls. lumen_validate checks web files only.'

  return `2. Compare usage with one lumen_get_native_components call for every reviewed component, platform "${isNativeTarget(target) ? lumenNativeSetupPlatforms[target] : target}"; lumen_validate checks web files only.`
}

const userMessage = (text: string): GetPromptResult => ({
  messages: [{ content: { text, type: 'text' }, role: 'user' }]
})

const quoted = (label: string, value: string): string => `${label}:\n<<<\n${value}\n>>>`

const detectTargetPrompt = (workflow: string, request: string): string =>
  [
    targetLine(undefined),
    request,
    'Inspect the project manifests, lock files, source imports, and intended app or extension target before selecting Lumen tools. Do not infer a web framework from an omitted target.',
    `Supported targets: ${lumenPromptTargets.join(', ')}. SwiftUI app targets use swiftui; WidgetKit extensions use widgetkit; Wear OS apps use wearos; ArkUI uses harmonyos; React Native on HarmonyOS uses react-native. Rust uses dioxus (full component catalog) or gpui (desktop controls, themes, fonts and icons).`,
    `Once identified, request the ${workflow} prompt again with the explicit target and the same request arguments, then follow that target-specific workflow. If the project contains several targets, review each affected target separately. Ask for the intended target only when project evidence cannot resolve it.`,
    'Do not choose web component tools, web recipe starters, a validator, or a migration codemod until the target is known.'
  ].join('\n\n')

export const buildPromptText = (args: { request: string; target?: LumenPromptTarget | undefined }): string =>
  args.target === undefined
    ? detectTargetPrompt('lumen-build', quoted('Request', args.request))
    : [
        'Build the interface below with Lumen UI, following its real component contracts.',
        targetLine(args.target),
        isWebTarget(args.target) ? webBuildGuidance : targetGuidance(args.target),
        quoted('Request', args.request),
        'Workflow:',
        '1. Inspect the project: framework, package manager, global style entry, theme overrides, and the resolved installed Lumen versions from the lockfile.',
        '2. Call lumen_check_compatibility with the exact installed versions. On a mismatch, rely on the installed public types and README instead of this catalog, and do not upgrade the app.',
        isWebTarget(args.target)
          ? '3. Get web setup with the component batch below. Call lumen_get_setup separately only for a specific theme, recipe or package manager command.'
          : '3. If Lumen is not set up yet, call lumen_get_setup for the target, the package manager, and any requested theme.',
        `4. Plan the screen as product structure and states. ${discoveryStep(args.target)} Widen only when results do not cover the need.`,
        `5. ${contractStep(args.target)} ${isWebTarget(args.target) ? 'Use lumen_get_recipe for a matching starter when it saves application code.' : 'Editable web recipes do not support this target; compose its documented primitives.'}`,
        `6. Use lumen_get_tokens before custom styling (pass theme only when applying one). Group remaining icon needs into a single ${iconSearchCall(args.target)} call where the adapter supports that catalog. Respect platform-specific icon boundaries.`,
        isWebTarget(args.target)
          ? '7. Run lumen_validate on each generated Astro, React, or Elements file and fix reported errors; treat warnings as review prompts.'
          : '7. Verify the generated code against the installed adapter types; lumen_validate checks Astro, React, and Elements only.',
        '8. Verify keyboard, focus, accessible names, and loading, empty, error, and disabled states, then run the project checks for the edited surface.',
        `Rules: never invent a component, prop, variant, event, icon, or import path. ${controlSourceRule(args.target)} Keep native controls for required platform behavior, compound children, and progressive fallbacks. Default to Select for option lists and Combobox for searchable choices on the web. Use only semantic tokens, not a second palette. Keep state in the host application.`
      ].join('\n\n')

export const reviewPromptText = (args: { scope: string; target?: LumenPromptTarget | undefined }): string =>
  args.target === undefined
    ? detectTargetPrompt('lumen-review', quoted('Review scope', args.scope))
    : [
        'Review the Lumen interface below. Report evidence-backed findings only; do not edit files or upgrade dependencies.',
        targetLine(args.target),
        isWebTarget(args.target) ? webReviewGuidance : targetGuidance(args.target),
        quoted('Scope', args.scope),
        'Workflow:',
        '1. Resolve the installed Lumen versions and call lumen_check_compatibility. When versions differ, review against the installed public types instead of this catalog.',
        reviewContractStep(args.target),
        '3. Read lumen_get_setup for the selected target and check its package, provider, runtime, and theme requirements; focused WidgetKit and Wear packages have distinct boundaries.',
        `4. Look for duplicate primitive implementations, incorrect compound children, raw palettes, APIs removed in Lumen 6 or 7, and unknown canonical icon names where ${iconSearchCall(args.target)} supports the adapter.`,
        '5. Review interactions and states: keyboard and focus paths, dismissal, accessible names, validation, loading, empty, and error feedback, touch targets, reduced motion, and phone and desktop layout.',
        'Report findings in priority order with file locations, observable consequences, and suggested fixes. List the checks performed and any behavior you could not verify. Do not claim WCAG certification from an automated scan.'
      ].join('\n\n')

const migrationPreviewStep = (
  target: LumenPromptTarget,
  targetVersion: (typeof lumenMigrationTargets)[number]
): string => {
  if (target === 'react-native' && targetVersion === '7.0.0')
    return `3. Compare the installed adapter contracts with lumen_get_migration. ${reactNativeIconMigration} Verify the result with the native toolchain.`

  if (!isWebTarget(target))
    return '3. Compare the installed adapter contracts and platform release notes with lumen_get_migration. Web migration tools and lumen doctor do not validate native or Rust source; compile with the target toolchain and preserve platform-specific package boundaries.'

  if (targetVersion === '6.0.0')
    return '3. Lumen 6 has no source migration. Bring projects older than Lumen 5 to Lumen 5 first, in order from their version: run v2, v3 and v4 with the Lumen 5 CLI (npx @santi020k/lumen@5 migrate v2, then v3 and v4), then v5 with the Lumen 6 CLI (npx @santi020k/lumen@6 migrate v5), each with --dry-run before --apply. Then upgrade every Lumen package together and run lumen doctor --json and lumen audit-consumer . --version 6.0.0 --json in the consumer: the doctor reports removed surfaces and the audit flags behavior to review.'

  return `3. Bring projects older than Lumen 6 to Lumen 6 first by calling lumen_get_migration with targetVersion "6.0.0" and following its steps. Then upgrade every Lumen package together and run lumen doctor --json and lumen audit-consumer . --version 7.0.0 --json in the consumer. ${lumen7DoctorGuidance} The audit flags behavior to review.`
}

export const migratePromptText = (args: {
  target?: LumenPromptTarget | undefined
  targetVersion: (typeof lumenMigrationTargets)[number]
}): string =>
  args.target === undefined
    ? detectTargetPrompt(
        'lumen-migrate',
        `Requested migration targetVersion "${args.targetVersion}". Preserve this version when requesting the target-specific prompt.`
      )
    : [
        `Plan and implement the requested Lumen upgrade to ${args.targetVersion}. Do not pick a newer major than requested.`,
        targetLine(args.target),
        targetGuidance(args.target),
        'Workflow:',
        '1. Resolve the installed Lumen versions from package metadata and lock files, and preserve existing user changes.',
        `2. Call lumen_get_migration with targetVersion "${args.targetVersion}". Treat compatibility-review changes as required checks and adoption opportunities as optional.`,
        migrationPreviewStep(args.target, args.targetVersion),
        '4. Update every Lumen package in the family to the versions the release manifest requires; from Lumen 6 every published package, companions included, shares the Lumen major.',
        '5. Re-run lumen_check_compatibility. Run lumen_validate only on changed Astro, React, or Elements files, and consult lumen_search_icons only for adapters that support its catalog.',
        '6. Run the checks supported by the consumer toolchain and verify the affected rendered or native screens; use the native compiler or Rust compiler for non-web targets.',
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
      description: 'Review a Lumen interface for contracts, setup, tokens, accessibility, and Lumen 6 and 7 removals.',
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
            .default('7.0.0')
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
