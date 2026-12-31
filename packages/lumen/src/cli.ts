import { readdir, readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'

import { auditLumenTheme } from '@santi020k/lumen-core'

import { addLumenRegistryItems, formatLumenAddReport } from './add-report.js'
import { formatLumenInspectReport, inspectLumenComponent } from './cli-inspect.js'
import { type ParsedCliOptions, parseCliOptions, resolveAuditRenderedCwd } from './cli-options.js'
import { detectLumenFramework, resolveLumenAddNames, suggestLumenRegistryNames } from './cli-workflows.js'
import { consumerRolloutSucceeded, formatConsumerRollout, runConsumerRollout } from './consumer-rollout.js'
import { formatLumenConsumerUpgradeAudit, inspectLumenConsumerUpgrade } from './consumer-upgrade-audit.js'
import { createLumenConfig } from './create.js'
import { createLumenProject, readLumenCreateConfig } from './create-project.js'
import { createLumenSetup, formatLumenDiagnostics, inspectLumenIntegration } from './integration-diagnostics.js'
import { formatNativeAdoptionAudit, inspectNativeAdoption } from './native-audit.js'
import { formatLumenRecipeList, listLumenRecipes } from './recipe-catalog.js'
import {
  getLumenRegistryEntries,
  getLumenRegistryItem,
  type LumenAddTarget,
  type LumenRegistry,
  type LumenRegistryComponentContract,
  type LumenRegistryEntry,
  loadLumenRegistry,
  lumenRegistry
} from './registry.js'
import { describeRetiredLumenMigration } from './retired-migrations.js'
import { printableReport, terminalLine } from './terminal-output.js'
import { auditLumenTokenCss, type LumenTokenAuditFinding } from './token-audit.js'
import { setTypeScriptProject } from './typescript-runtime.js'

const args = process.argv.slice(2)
const command = args[0] ?? 'help'

const getAddTarget = (value: string | undefined, provided = false): LumenAddTarget => {
  if (provided && !value) {
    throw new Error('Missing Lumen add target. Use astro, react, or elements.')
  }

  if (!value || value === 'astro') return 'astro'

  if (value === 'react' || value === 'elements') return value

  throw new Error(`Unknown Lumen add target: ${value}. Use astro, react, or elements.`)
}

const getFramework = (value: string | undefined): LumenAddTarget => {
  if (value === 'astro' || value === 'elements' || value === 'react') return value

  throw new Error('Missing or invalid framework. Use --framework astro, react, or elements.')
}

const formatList = (registry: LumenRegistry = lumenRegistry) =>
  getLumenRegistryEntries(registry)
    .map(item => terminalLine(`${item.name} (${item.type})`))
    .join('\n')

const getRegistryFilePath = (file: NonNullable<LumenRegistryEntry['files']>[number]): string =>
  typeof file === 'string' ? file : file.path

const getRegistryItemFiles = (item: LumenRegistryEntry): string | undefined => {
  if (!item.files?.length) return undefined

  return item.files.map(getRegistryFilePath).join(', ')
}

const getRegistryItemDescription = (item: LumenRegistryEntry): string | undefined =>
  'description' in item ? item.description : undefined
const getRegistryItemCategory = (item: LumenRegistryEntry): string | undefined =>
  'category' in item ? `category: ${item.category}` : undefined

const getRegistryItemComponents = (item: LumenRegistryEntry): string | undefined =>
  'components' in item && Array.isArray(item.components) && item.components.length > 0
    ? `components: ${item.components.join(', ')}`
    : undefined

const getRegistryItemDependencies = (item: LumenRegistryEntry): string | undefined =>
  'dependencies' in item && item.dependencies.length > 0 ? `dependencies: ${item.dependencies.join(', ')}` : undefined

const formatContractProp = (prop: NonNullable<LumenRegistryComponentContract['props']>[number]): string =>
  `${prop.name}: ${prop.type}${prop.required ? ' (required)' : ''}${prop.default ? ` = ${prop.default}` : ''}`

const formatContractList = (
  label: string,
  values: readonly string[] | undefined,
  separator: string
): string | undefined => (values?.length ? `${label}: ${values.join(separator)}` : undefined)

const getRegistryItemContract = (item: LumenRegistryEntry): string[] => {
  if (item.type !== 'component') return []

  const contract = item.contract

  if (!contract) return []

  const optionalLines = [
    formatContractList('props', contract.props?.map(formatContractProp), '; '),
    formatContractList('composition', contract.composition, ' '),
    formatContractList('events', contract.events, ', '),
    formatContractList('slots', contract.slots, ', '),
    contract.runtime ? `runtime: ${contract.runtime}` : undefined,
    formatContractList('styling parts', contract.stylingParts, ', '),
    formatContractList('tokens', contract.tokens, ', ')
  ].filter((line): line is string => Boolean(line))

  return [
    ...Object.entries(contract.imports).map(([framework, value]) => `import (${framework}): ${value}`),
    ...Object.entries(contract.usage).map(([framework, value]) => `usage (${framework}): ${value}`),
    ...optionalLines
  ]
}

const formatItem = (itemName: string, registry: LumenRegistry = lumenRegistry) => {
  const item: LumenRegistryEntry | undefined = getLumenRegistryItem(itemName, registry)

  if (!item) {
    process.exitCode = 1

    return `Unknown Lumen registry item: ${terminalLine(itemName)}`
  }

  const lines = [
    `${item.name} (${item.type})`,
    getRegistryItemDescription(item),
    getRegistryItemCategory(item),
    getRegistryItemComponents(item),
    getRegistryItemDependencies(item),
    ...getRegistryItemContract(item)
  ]

  const files = getRegistryItemFiles(item)

  if (files) {
    lines.push(`files: ${files}`)
  }

  return lines
    .filter((line): line is string => Boolean(line))
    .map(terminalLine)
    .join('\n')
}

const formatAddResult = async (registry: LumenRegistry, options: ParsedCliOptions) => {
  const report = await addLumenRegistryItems(resolveLumenAddNames(options.names, registry), {
    ...(options.cwd ? { cwd: options.cwd } : {}),
    conflict: options.conflict,
    dryRun: options.dryRun,
    force: options.force,
    registry,
    target: getAddTarget(options.targetValue, options.targetProvided)
  })

  if (report.items.some(item => item.conflicts.length > 0)) process.exitCode = 1

  return options.json ? JSON.stringify(report, undefined, 2) : formatLumenAddReport(report)
}

const formatListResult = async (registry: LumenRegistry, options: ParsedCliOptions) => {
  if (options.name !== undefined && options.name !== 'recipes') {
    throw new Error(`Unknown list filter: ${options.name}. Use lumen list or lumen list recipes.`)
  }

  if (options.name === undefined) {
    const entries = getLumenRegistryEntries(registry).map(({ name, type }) => ({ name, type }))

    return options.json ? JSON.stringify(entries, undefined, 2) : formatList(registry)
  }

  const target = options.targetProvided ? getAddTarget(options.targetValue, true) : undefined
  const recipes = await listLumenRecipes(registry, target)

  return options.json ? JSON.stringify(recipes, undefined, 2) : formatLumenRecipeList(recipes, target)
}

const getCssFiles = async (path: string): Promise<string[]> => {
  const details = await stat(path)

  if (details.isFile()) return path.endsWith('.css') ? [path] : []

  const entries = await readdir(path, { withFileTypes: true })

  const nested = await Promise.all(
    entries
      .filter(entry => entry.name !== 'node_modules' && !entry.name.startsWith('.'))
      .map(entry => getCssFiles(resolve(path, entry.name)))
  )

  return nested.flat()
}

const formatTokenAudit = async (inputPath: string): Promise<string> => {
  const target = resolve(inputPath)
  const files = await getCssFiles(target)
  const findings: LumenTokenAuditFinding[] = []

  for (const file of files) {
    findings.push(...auditLumenTokenCss(await readFile(file, 'utf8'), file))
  }

  if (!findings.length) return `No incompatible Lumen semantic token declarations found in ${target}.`

  process.exitCode = 1

  return [
    `Found ${findings.length} incompatible Lumen semantic token declaration${findings.length === 1 ? '' : 's'}:`,
    ...findings.map(
      finding => `${finding.file}:${finding.line}:${finding.column} --${finding.token}: ${finding.value}`
    ),
    '',
    'Lumen semantic colors must be HSL channels such as "220 13% 96%", not complete colors such as "#fff" or "hsl(...)".',
    'Rename legacy variables during incremental migration or convert their values to channels before importing Lumen.'
  ].join('\n')
}

const formatInspectResult = (registry: LumenRegistry, options: ParsedCliOptions): string => {
  const name = options.name

  if (!name) throw new Error('Usage: lumen inspect <component> [--json]')

  const report = inspectLumenComponent(name, registry)

  if (!report) {
    const suggestions = suggestLumenRegistryNames(name, registry)

    throw new Error(
      `Unknown Lumen registry item: ${name}${suggestions.length ? `. Did you mean ${suggestions.join(', ')}?` : ''}`
    )
  }

  return options.json ? JSON.stringify(report, undefined, 2) : formatLumenInspectReport(report)
}

const formatInitResult = async (options: ParsedCliOptions): Promise<string> => {
  const directory = options.cwd ?? process.cwd()
  const detected = options.frameworkValue ? undefined : await detectLumenFramework(directory)

  if (!options.frameworkValue && !detected) {
    throw new Error(
      'Could not detect a framework from package.json. Use --framework astro, react, or elements, or start a new app with lumen create.'
    )
  }

  const framework = getFramework(options.frameworkValue ?? detected)
  const setup = createLumenSetup(framework, options.tailwind)

  if (options.json) {
    return JSON.stringify(
      { detected: detected !== undefined, framework, setup, tailwind: options.tailwind, writesFiles: false },
      undefined,
      2
    )
  }

  return detected ? `Detected ${framework} from package.json. Pass --framework to override.\n\n${setup}` : setup
}

const formatDoctorResult = async (options: ParsedCliOptions): Promise<string> => {
  const report = await inspectLumenIntegration(options.cwd ?? process.cwd())

  if (!options.fix) {
    if (!report.healthy) process.exitCode = 1

    return printableReport(report, options.json, formatLumenDiagnostics)
  }

  const { fixLumenDiagnostics, formatLumenDoctorFixes } = await import('./doctor-fix.js')
  const fixes = await fixLumenDiagnostics(report, { dryRun: options.dryRun })

  // A preview changes nothing, so the doctor's status stands. After applying, only what is left can block.
  const blocked = options.dryRun
    ? !report.healthy
    : [...fixes.manual, ...fixes.fixes.filter(fix => fix.status === 'skipped')].some(item => item.severity === 'error')

  if (blocked) process.exitCode = 1

  return options.json ? JSON.stringify(fixes, undefined, 2) : formatLumenDoctorFixes(fixes)
}

const formatThemeResult = async (options: ParsedCliOptions): Promise<string> => {
  const [action, file] = options.names

  if (action !== 'import' || !file || options.names.length > 2) {
    throw new Error('Usage: lumen theme import <brand.json> [--out <file>] [--dry-run] [--force] [--json]')
  }

  const { formatLumenThemeImport, importLumenBrandTheme } = await import('./theme-import.js')

  const report = await importLumenBrandTheme(file, {
    ...(options.cwd ? { cwd: options.cwd } : {}),
    dryRun: options.dryRun,
    force: options.force,
    ...(options.outPath ? { out: options.outPath } : {})
  })

  if (report.status === 'exists' || !report.healthy) process.exitCode = 1

  return options.json ? JSON.stringify(report, undefined, 2) : formatLumenThemeImport(report)
}

const help = [
  'Lumen registry helper',
  '',
  'Commands:',
  '  lumen list             List registry items',
  '  lumen list recipes     List recipes with a description and components; filter with --target',
  '  lumen show <name>      Show components and files for an item',
  '  lumen inspect <name>   Show framework imports, styles, API and examples for a component',
  '  lumen add <name...>    Install recipes or components, then print packages, imports and setup',
  '                         Short names work too: lumen add dashboard installs dashboard-shell',
  '  lumen install          Print install commands',
  '  lumen audit-unused     Find unused wrappers and packages, local copies of Lumen components and,',
  '                         with a build report, the assets each component adds',
  '  lumen audit-tokens     Report incompatible semantic color custom properties',
  '  lumen audit-theme <json>  Check named semantic palettes and text contrast',
  '  lumen audit-rendered <url>  Audit a local route with the project Playwright tool: overflow, errors,',
  '                         mid-word breaks, text contrast and consistency in light and dark themes',
  '  lumen audit-consumer   Review versions, patches, CSS coverage and moved imports',
  '                         Includes v6 behavior reviews when upgrading from earlier adapters',
  '  lumen context [path]   Summarize an app before adding a page or sibling app (needs @santi020k/lumen-mcp)',
  '  lumen doctor           Inspect styles, adapters, runtime mounts, and selector usage',
  '  lumen doctor --fix     Apply safe fixes for doctor findings; add --dry-run to preview them',
  '  lumen doctor-native    Inspect native versions, package pins, and theme placement',
  '  lumen init             Print canonical framework setup without changing files',
  '                         Detects the framework from package.json when --framework is omitted',
  '  lumen create           Create a web app, Expo app, Swift package, or Compose screen',
  '  lumen theme import <brand.json>  Write a palette stylesheet from brand colors, checked for contrast',
  '  lumen upgrade --preview  Show the dependency diff and source changes for an upgrade, without writing',
  '                         Add --before, --after and --out to also write a screenshot comparison report',
  '  lumen rollout [version] [repositories...]  Inventory or upgrade pnpm consumers',
  '  lumen codemod react-native-icons  Preview static name to icon prop changes for Lumen 7',
  '  lumen migrate          Retired in Lumen 7. Run lumen doctor and audit-consumer --version 7.0.0',
  '',
  'Options:',
  '  --cwd <path>           Target directory for lumen add, codemod, context and the audits',
  '  --dry-run              Print files and setup steps without writing files',
  '  --fail-on-conflict     Exit if a target recipe file already exists',
  '  --force                Overwrite existing recipe files, or an existing theme import stylesheet',
  '  --merge                Preserve edited files and show local-to-incoming diffs',
  '  --registry <source>    Load list/show data from a local or remote registry JSON file',
  '  --registry-token <key> Use a bearer token for private remote registries',
  '  --target <framework>   Generate wrappers or recipe starters for astro, react, or elements',
  '  --framework <name>     Select astro, react, or elements; create also supports react-native, swiftui, compose',
  '  --theme <name>         Create: default, glass, paper, santi020k, or custom (web); audit-rendered: light or dark',
  '  --skip <checks>        audit-rendered: turn off words, contrast or consistency (comma-separated)',
  '  --template <name>      Create: blank, analytics-dashboard, saas-admin, or auth-onboarding (web)',
  '                         saas, finance, productivity, commerce, ai, desktop (React), settings (native)',
  '  --scheme <name>        Create: light or dark; --hue and --accent-hue customize web colors',
  '  --config <file>        Create: read a downloaded lumen-create.json configuration',
  '  --tailwind             Include the verified Tailwind cascade setup in lumen init',
  '  --json                 Print JSON for add, list, show, inspect, init, create, codemod, context, doctor,',
  '                         theme, upgrade and audits',
  '  --fix                  doctor: apply safe fixes; with --dry-run, print them without writing',
  '  --preview              upgrade: print the migration diff (writes only an explicit --out report)',
  '  --before <file>        upgrade --preview: your local screenshot before the upgrade (PNG, JPEG, GIF',
  '                         or WebP, up to 8 MiB and 16384 px per side; relative to the current directory)',
  '  --after <file>         upgrade --preview: your local screenshot after the upgrade (same limits)',
  '  --out <file>           theme import: stylesheet to write (default src/styles/lumen-<name>.css);',
  '                         upgrade --preview: new self-contained .html comparison (never overwrites)',
  '  --build-report <file>  audit-unused: Lumen build report (default .cache/lumen/build-report.json)',
  '  --build-dir <path>     audit-unused: build output that holds the report assets (default dist)',
  '  --version <semver>     Explicit target for audit-consumer and upgrade (default bundled release)',
  '  --manifest <path>      Use a specific cross-platform release manifest',
  '  --apply                Apply a rollout or codemod',
  '  --allow-dirty          Allow rollout after recording an uncommitted baseline',
  '  --exclude <path>       Exclude a repository (repeatable)',
  '  --no-verify            Skip downstream check, typecheck, build, and browser scripts',
  '  --report <path>        Write the machine-readable rollout report as JSON',
  ''
].join('\n')

const run = async () => {
  if (command === 'audit-rendered') {
    const renderedCwd = resolveAuditRenderedCwd(args)
    const { runRenderedAuditCommand } = await import('./rendered-audit.js')
    const result = await runRenderedAuditCommand(args.slice(1), renderedCwd ?? process.cwd())

    process.exitCode = result.exitCode

    process.stdout.write(`${result.output}\n`)

    return
  }

  const options = parseCliOptions(args)

  const {
    allowDirty,
    apply,
    cwd,
    dryRun,
    excludeValues,
    json,
    manifestPath,
    name,
    noVerify,
    registrySource,
    registryToken,
    reportPath,
    rollout,
    versionValue
  } = options

  setTypeScriptProject(cwd ?? process.cwd())

  let output = help

  const registry = registrySource
    ? await loadLumenRegistry(registrySource, registryToken ? { token: registryToken } : {})
    : lumenRegistry

  switch (command) {
    case 'audit-consumer': {
      const repository = cwd ?? name ?? process.cwd()

      setTypeScriptProject(repository)

      const report = await inspectLumenConsumerUpgrade(repository, versionValue, manifestPath)

      output = printableReport(report, json, formatLumenConsumerUpgradeAudit)

      break
    }

    case 'audit-theme': {
      if (!name) throw new Error('Provide a JSON file mapping scope names to resolved semantic palettes.')

      const value: unknown = JSON.parse(await readFile(resolve(cwd ?? process.cwd(), name), 'utf8'))

      if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length === 0)
        throw new Error('Theme audit requires a nonempty scope-to-palette object.')

      const palettes: [string, unknown][] = Object.entries(value)

      const scopes = palettes.map(([scope, palette]) => {
        if (!palette || typeof palette !== 'object' || Array.isArray(palette))
          throw new Error(`Invalid palette for ${scope}.`)

        const entries: [string, unknown][] = Object.entries(palette)

        if (entries.some(([, channel]) => typeof channel !== 'string')) {
          throw new Error(`Palette ${scope} must contain string HSL channels.`)
        }

        const tokens = Object.fromEntries(entries.map(([token, channel]) => [token, String(channel)]))

        return { scope, ...auditLumenTheme(tokens) }
      })

      output = json
        ? JSON.stringify(scopes, undefined, 2)
        : scopes
            .map(
              scope =>
                `${scope.scope}: ${scope.healthy ? 'passed' : 'needs review'}\n${scope.findings.map(item => `  [${item.rule}] ${item.message}`).join('\n')}`
            )
            .join('\n')

      if (scopes.some(scope => !scope.healthy)) process.exitCode = 1

      break
    }

    case 'audit-tokens': {
      output = await formatTokenAudit(name ?? cwd ?? process.cwd())

      break
    }

    case 'add': {
      if (options.names.length > 0) output = await formatAddResult(registry, options)

      break
    }

    case 'context': {
      const { resolveContextDirectory, runLumenContext } = await import('./project-context.js')
      const result = await runLumenContext({ directory: resolveContextDirectory(name, cwd, process.cwd()), json })

      output = result.output

      if (result.exitCode !== 0) process.exitCode = result.exitCode

      break
    }

    case 'audit-unused': {
      const { auditLumenUnused, formatLumenUnusedAudit } = await import('./cli-unused.js')

      const report = await auditLumenUnused(cwd ?? name ?? process.cwd(), {
        ...(options.buildReportPath ? { buildReport: options.buildReportPath } : {}),
        ...(options.buildDir ? { buildDir: options.buildDir } : {})
      })

      output = printableReport(report, json, formatLumenUnusedAudit)

      break
    }

    case 'doctor': {
      output = await formatDoctorResult(options)

      break
    }

    case 'inspect': {
      output = formatInspectResult(registry, options)

      break
    }

    case 'theme': {
      output = await formatThemeResult(options)

      break
    }

    case 'upgrade': {
      if (!options.preview) {
        throw new Error(
          'Usage: lumen upgrade --preview [--version <semver>] [--cwd <path>] [--json] [--before <png> --after <png> --out <report.html>]. Apply with lumen rollout <version> --apply.'
        )
      }

      const repository = cwd ?? name ?? process.cwd()

      setTypeScriptProject(repository)

      const { beforePath, afterPath, outPath } = options
      const comparisonModule =
        beforePath && afterPath && outPath ? await import('./upgrade-preview-comparison.js') : undefined

      // Check the screenshots and the output path before the slower preview, and write nothing yet.
      const prepared =
        comparisonModule && beforePath && afterPath && outPath
          ? await comparisonModule.prepareLumenUpgradeComparison({
              after: afterPath,
              base: process.cwd(),
              before: beforePath,
              out: outPath
            })
          : undefined

      const { formatLumenUpgradePreview, previewLumenUpgrade } = await import('./upgrade-preview.js')
      const preview = await previewLumenUpgrade(repository, versionValue, manifestPath)

      const comparison =
        comparisonModule && prepared ? await comparisonModule.writeLumenUpgradeComparison(prepared, preview) : undefined

      if (json) {
        output = JSON.stringify(comparison ? { ...preview, visualComparison: comparison } : preview, undefined, 2)
      } else {
        const text = formatLumenUpgradePreview(preview)

        output =
          comparisonModule && comparison
            ? `${text}\n\n${comparisonModule.formatLumenUpgradeComparison(comparison)}`
            : text
      }

      if (preview.source.some(step => step.blocking)) process.exitCode = 1

      break
    }

    case 'doctor-native': {
      const report = await inspectNativeAdoption(cwd ?? process.cwd(), manifestPath)

      output = json ? JSON.stringify(report, undefined, 2) : formatNativeAdoptionAudit(report)

      if (!report.healthy) process.exitCode = 1

      break
    }

    case 'init': {
      output = await formatInitResult(options)

      break
    }

    case 'create': {
      if (options.force || options.conflict === 'merge')
        throw new Error('Lumen Create never overwrites files. Choose a new directory.')

      const { configPath, choices } = options.create
      const fromFile = configPath ? await readLumenCreateConfig(configPath) : {}
      const config = createLumenConfig({ ...fromFile, ...choices })
      const result = await createLumenProject({ config, ...(cwd ? { cwd } : {}), dryRun })
      const summary = { ...result, plan: { ...result.plan, files: result.plan.files.map(file => file.path) } }

      output = json
        ? JSON.stringify(summary, null, 2)
        : [
            `${dryRun ? 'Preview' : 'Created'}: ${result.plan.kind} for ${config.framework}.`,
            ...result.files.map(file => `${dryRun ? 'Would create' : 'Created'} ${file}`),
            '',
            ...result.plan.instructions
          ].join('\n')

      break
    }

    case 'install': {
      output = 'pnpm add @santi020k/lumen-astro\nnpm install @santi020k/lumen-astro\nyarn add @santi020k/lumen-astro'

      break
    }

    case 'list': {
      output = await formatListResult(registry, options)

      break
    }

    case 'codemod': {
      const { formatIconCodemod, runIconCodemod } = await import('./react-native-icon-codemod.js')
      const report = await runIconCodemod(cwd ?? process.cwd(), apply)

      output = json ? JSON.stringify(report, undefined, 2) : formatIconCodemod(report)

      break
    }

    case 'migrate': {
      throw new Error(describeRetiredLumenMigration(name))
    }

    case 'rollout': {
      const report = await runConsumerRollout({
        allowDirty,
        apply,
        exclude: excludeValues,
        ...(manifestPath ? { manifestPath } : {}),
        ...(reportPath ? { report: reportPath } : {}),
        repositories: rollout.repositories,
        ...(rollout.targetVersion ? { targetVersion: rollout.targetVersion } : {}),
        verify: !noVerify
      })

      output = formatConsumerRollout(report)

      if (!consumerRolloutSucceeded(report)) process.exitCode = 1

      break
    }

    case 'show': {
      if (name) {
        const item = getLumenRegistryItem(name, registry)

        // Keep stdout free of text that a JSON consumer cannot parse.
        if (json && !item) throw new Error(`Unknown Lumen registry item: ${name}`)

        output = json ? JSON.stringify(item, undefined, 2) : formatItem(name, registry)
      }

      break
    }
  }

  process.stdout.write(`${output}\n`)
}

run().catch((error: unknown) => {
  process.exitCode = 1

  process.stderr.write(`${terminalLine(error instanceof Error ? error.message : String(error))}\n`)
})
