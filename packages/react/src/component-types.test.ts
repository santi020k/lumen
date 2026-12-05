// Tests for scripts/component-types.mjs, which writes dist/types/<component>.d.ts after the build.
// They live in src because the react Vitest project only collects src tests.
import { componentCssName } from '@santi020k/lumen-core/component-delivery'
import { lumenComponentNames } from '@santi020k/lumen-core/components'
import {
  type CompilerOptions,
  createCompilerHost,
  createProgram,
  createSourceFile,
  formatDiagnostics,
  getPreEmitDiagnostics,
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  sys
} from 'typescript'
import { describe, expect, test as it } from 'vitest'

import {
  buildComponentTypes,
  groupExportNames,
  type InlinedPackageInput,
  toKebabCase
} from '../scripts/component-types.mjs'

type BuildInput = Parameters<typeof buildComponentTypes>[0]
type BuildResult = ReturnType<typeof buildComponentTypes>

const packageName = '@santi020k/lumen-react'
const componentNames = ['Button', 'Dialog', 'DialogClose', 'DropdownMenu', 'Stat', 'StatusDot', 'Tabs', 'Toast']

const declarations: ReadonlyMap<string, string> = new Map([
  [
    'index.d.ts',
    `export { type LumenTabsChangeDetail, lumenComponentNames } from '@santi020k/lumen-core';
export * from './components.js';
export * from './hooks.js';
export { Toast, toast, type ToastProps } from './toast.js';
`
  ],
  [
    'components.d.ts',
    `import { type ComponentPropsWithoutRef, type ReactNode } from 'react';
export { Button, type ButtonProps } from './editorial-controls.js';
export { Dialog, DialogClose, type DialogCloseProps, type DialogProps } from './dialog.js';
type MenuTone = 'danger' | 'default';
export interface DropdownMenuProps extends ComponentPropsWithoutRef<'menu'> {
    /** Content shown inside the menu. */
    children?: ReactNode;
}
export declare const DropdownMenu: ({ children, ...props }: DropdownMenuProps) => import("react").JSX.Element;
export interface DropdownMenuItemProps extends ComponentPropsWithoutRef<'button'> {
    tone?: MenuTone;
}
export declare const DropdownMenuItem: (props: DropdownMenuItemProps) => import("react").JSX.Element;
export type StatProps = ComponentPropsWithoutRef<'div'>;
export declare const Stat: (props: StatProps) => import("react").JSX.Element;
export type StatusDotProps = ComponentPropsWithoutRef<'span'>;
export declare const StatusDot: (props: StatusDotProps) => import("react").JSX.Element;
`
  ],
  [
    'editorial-controls.d.ts',
    `import { type ComponentPropsWithRef } from 'react';
type ButtonSize = 'default' | 'icon' | 'lg' | 'sm';
type ButtonVariant = 'default' | 'ghost';
export interface ButtonProps extends ComponentPropsWithRef<'button'> {
    /** Shows a spinner and blocks activation. */
    loading?: boolean;
    size?: ButtonSize;
    variant?: ButtonVariant;
}
export declare const Button: ({ loading, size, variant, ...props }: ButtonProps) => import("react").JSX.Element;
`
  ],
  [
    'dialog.d.ts',
    `import { type ComponentPropsWithoutRef } from 'react';
import { type ButtonProps } from './editorial-controls.js';
import { type DialogOptions } from './hooks.js';
export type DialogProps = ComponentPropsWithoutRef<'dialog'> & DialogOptions;
export declare const Dialog: (props: DialogProps) => import("react").JSX.Element;
export type DialogCloseProps = ButtonProps;
export declare const DialogClose: (props: DialogCloseProps) => import("react").JSX.Element;
`
  ],
  [
    'hooks.d.ts',
    `export interface DialogOptions {
    /** Opens the dialog on first render. */
    defaultOpen?: boolean;
}
export declare const useDialog: (options?: DialogOptions) => {
    open: boolean;
};
`
  ],
  [
    'toast.d.ts',
    `import { type ComponentPropsWithoutRef } from 'react';
export type ToastProps = ComponentPropsWithoutRef<'output'>;
export declare const Toast: (props: ToastProps) => import("react").JSX.Element;
export declare const toast: (message: string) => void;
`
  ],
  ['entries/button.d.ts', "export { Button, type ButtonProps } from '../editorial-controls.js';\n"],
  [
    'entries/dialog.d.ts',
    "export { Dialog, DialogClose, type DialogCloseProps, type DialogProps } from '../dialog.js';\n"
  ]
])

const packageExports: Readonly<Record<string, unknown>> = {
  '.': { import: './dist/index.js', types: './dist/index.d.ts' },
  './components/button': { import: './dist/entries/button.js', types: './dist/entries/button.d.ts' },
  './components/dialog': { import: './dist/entries/dialog.js', types: './dist/entries/dialog.d.ts' },
  './styles/components/*.css': './styles/components/*.css',
  './styles/foundation.css': './styles/foundation.css'
}

const build = (overrides: Partial<BuildInput> = {}): BuildResult =>
  buildComponentTypes({
    componentCss: new Set(['button', 'dialog', 'dropdown-menu', 'dropdown-menu-item']),
    componentNames,
    declarations,
    packageExports,
    packageName,
    ...overrides
  })

/** The fixture declarations with some files added or replaced. */
const withDeclarations = (files: Readonly<Record<string, string>>): ReadonlyMap<string, string> =>
  new Map([...declarations, ...Object.entries(files)])

const fixture = (file: string): string => declarations.get(file) ?? ''

const fileText = (result: BuildResult, file: string): string => {
  const text = result.files.get(file)

  if (text === undefined) {
    throw new Error(`Expected ${file} among ${[...result.files.keys()].join(', ')}`)
  }

  return text
}

/** Built `@santi020k/lumen-core` declarations, keyed by their path relative to its `dist`. */
const core: InlinedPackageInput = {
  declarations: new Map([
    [
      'index.d.ts',
      `export { getLumenStatToneClassName, type LumenStatTone, lumenStatTones } from './stat.js';
export * from './tabs.js';
export { type LumenThemePreset, type LumenThemeToggleOptions } from './theme.js';
export * from './phone.js';
`
    ],
    [
      'stat.d.ts',
      `export declare const lumenStatTones: readonly ["default", "success"];
export type LumenStatTone = (typeof lumenStatTones)[number];
export declare const getLumenStatToneClassName: (tone: string | undefined) => string | undefined;
`
    ],
    [
      'tabs.d.ts',
      `import { type LumenOrientation } from './shared.js';
export interface LumenTabsChangeDetail {
    /** The selected tab. */
    value: string;
    orientation: LumenOrientation;
}
export type LumenTabsChangeEvent = CustomEvent<LumenTabsChangeDetail>;
`
    ],
    [
      'shared.d.ts',
      `/** Helpers every module shares. */
/** Which way a list runs. */
export type LumenOrientation = 'horizontal' | 'vertical';
export type LumenUnusedShared = string;
`
    ],
    [
      'theme.d.ts',
      `declare const presets: {
    readonly default: { readonly radius: 1 };
    readonly "glass-card": { readonly radius: 2 };
};
export type LumenThemePreset = keyof typeof presets;
export interface LumenThemeToggleOptions {
    darkTheme?: string;
    preset?: LumenThemePreset;
}
`
    ],
    ['charts.d.ts', 'export interface LumenChartTick {\n    label: string;\n}\n'],
    [
      'chart-models.d.ts',
      'export interface LumenChartModel {\n    ticks: import("./charts.js").LumenChartTick[];\n}\n'
    ],
    [
      'phone.d.ts',
      `import { type CountryCode } from 'libphonenumber-js/max';
export interface LumenPhoneCountry {
    regionCode: CountryCode;
}
export interface LumenPhoneNumber {
    country: LumenPhoneCountry;
    e164: string | null;
}
export type LumenPhoneInputRegion = LumenPhoneCountry['regionCode'];
export interface LumenPhoneInputOptions {
    /** Locale for country names. */
    locale?: string;
}
`
    ]
  ]),
  packageExports: {
    '.': { import: './dist/index.js', types: './dist/index.d.ts' },
    './charts': { import: './dist/chart-models.js', types: './dist/chart-models.d.ts' },
    './package.json': './package.json'
  },
  packageName: '@santi020k/lumen-core'
}

/** The fixture plus components that use lumen-core types, built with lumen-core inlined. */
const inliningDeclarations = withDeclarations({
  'index.d.ts': `${fixture('index.d.ts')}export * from './segmented.js';\nexport * from './theme-toggle.js';\n`,
  'segmented.d.ts': `import { type LumenStatTone as Tone, type LumenTabsChangeDetail } from '@santi020k/lumen-core';
import { type LumenChartModel } from '@santi020k/lumen-core/charts';
type LumenOrientation = 'column' | 'row';
export interface SegmentedProps {
    direction?: LumenOrientation;
    tone?: Tone;
    chart?: LumenChartModel;
    onChange?: (detail: LumenTabsChangeDetail) => void;
}
export declare const Segmented: (props: SegmentedProps) => import("react").JSX.Element;
`,
  'theme-toggle.d.ts': `import { type ComponentPropsWithoutRef } from 'react';
import { type LumenStatTone, type LumenThemeToggleOptions } from '@santi020k/lumen-core';
export interface ThemeToggleOptions extends LumenThemeToggleOptions {
    /** Theme used before the root declares one. */
    defaultTheme?: string;
    tone?: LumenStatTone;
}
export type ThemeToggleProps = ComponentPropsWithoutRef<'button'>;
export declare const ThemeToggle: (props: ThemeToggleProps) => import("react").JSX.Element;
export declare const useThemeToggle: (options?: ThemeToggleOptions) => {
    theme: string;
};
`
})

const buildInlined = (overrides: Partial<BuildInput> = {}): BuildResult =>
  build({
    componentNames: [...componentNames, 'Segmented', 'ThemeToggle'],
    declarations: inliningDeclarations,
    inlinedPackages: [core],
    ...overrides
  })

/**
 * Type-checks the written files against the declarations they import, a stub `react` and a stub
 * lumen-core. The stub declares only what the fixture's own index needs, so a written file that still
 * refers to another lumen-core type fails.
 */
const typeCheck = (result: BuildResult, dist: ReadonlyMap<string, string>): string => {
  const root = '/virtual'
  const files = new Map<string, string>([
    ...[...dist].map(([file, text]) => [`${root}/dist/${file}`, text] as const),
    ...[...result.files].map(([file, text]) => [`${root}/dist/types/${file}`, text] as const),
    [
      `${root}/node_modules/react/index.d.ts`,
      `export type ComponentPropsWithRef<T> = { element?: T };
export type ComponentPropsWithoutRef<T> = { element?: T };
export type ReactNode = string | null;
export declare namespace JSX { interface Element { type: string } }
`
    ],
    [
      `${root}/node_modules/@santi020k/lumen-core/index.d.ts`,
      `export type LumenTabsChangeDetail = { value: string };
export declare const lumenComponentNames: readonly string[];
`
    ]
  ])
  const options: CompilerOptions = {
    lib: ['lib.es2022.d.ts'],
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    noEmit: true,
    skipDefaultLibCheck: true,
    skipLibCheck: false,
    strict: true,
    target: ScriptTarget.ES2022,
    types: []
  }
  const host = createCompilerHost(options, true)
  const readSourceFile = host.getSourceFile.bind(host)

  host.fileExists = fileName => files.has(fileName) || sys.fileExists(fileName)
  host.readFile = fileName => files.get(fileName) ?? sys.readFile(fileName)
  host.directoryExists = directory =>
    [...files.keys()].some(file => file.startsWith(`${directory}/`)) || sys.directoryExists(directory)
  host.getSourceFile = (fileName, languageVersion, onError) => {
    const text = files.get(fileName)

    return text === undefined
      ? readSourceFile(fileName, languageVersion, onError)
      : createSourceFile(fileName, text, languageVersion, true)
  }

  const program = createProgram(
    [...result.files.keys()].map(file => `${root}/dist/types/${file}`),
    options,
    host
  )

  return formatDiagnostics(
    getPreEmitDiagnostics(program).filter(
      ({ file }) => file === undefined || file.fileName.startsWith(`${root}/dist/types/`)
    ),
    host
  )
}

describe('toKebabCase', () => {
  it('matches the component stylesheet name of every canonical component', () => {
    for (const name of [...lumenComponentNames, 'DataTableView', 'InputOTPField', 'A1B']) {
      expect(toKebabCase(name)).toBe(componentCssName(name))
    }
  })
})

describe('groupExportNames', () => {
  it('assigns a part to the longest component name it starts with', () => {
    const { groups, unassigned } = groupExportNames(
      ['DropdownMenuItem', 'DropdownMenuItemProps', 'DropdownToggle', 'DropdownMenu'],
      ['Drop', 'Dropdown', 'DropdownMenu']
    )

    expect(groups.get('DropdownMenu')).toEqual(['DropdownMenuItem', 'DropdownMenuItemProps', 'DropdownMenu'])
    expect(groups.get('Dropdown')).toEqual(['DropdownToggle'])
    expect(groups.has('Drop')).toBe(false)
    expect(unassigned).toEqual([])
  })

  it('only matches a component name that ends on a PascalCase word boundary', () => {
    const { groups, unassigned } = groupExportNames(['StatusDot', 'StatValue', 'Stat2', 'Statistic'], ['Stat'])

    expect(groups.get('Stat')).toEqual(['StatValue', 'Stat2'])
    expect(unassigned).toEqual(['StatusDot', 'Statistic'])
  })

  it('groups hooks, lowercase helpers and re-exported Lumen types with their component', () => {
    const { groups, unassigned } = groupExportNames(
      ['useDialog', 'useLumenDialogState', 'toast', 'LumenTabsChangeDetail', 'lumenComponentNames', 'user', 'use'],
      ['Dialog', 'Tabs', 'Toast']
    )

    expect(groups.get('Dialog')).toEqual(['useDialog', 'useLumenDialogState'])
    expect(groups.get('Toast')).toEqual(['toast'])
    expect(groups.get('Tabs')).toEqual(['LumenTabsChangeDetail'])
    expect(unassigned).toEqual(['lumenComponentNames', 'user', 'use'])
  })
})

describe('buildComponentTypes', () => {
  it('writes one file per component that has exports', () => {
    const result = build()

    expect(result.problems).toEqual([])
    expect([...result.files.keys()]).toEqual([
      'button.d.ts',
      'dialog.d.ts',
      'dialog-close.d.ts',
      'dropdown-menu.d.ts',
      'stat.d.ts',
      'status-dot.d.ts',
      'tabs.d.ts',
      'toast.d.ts'
    ])
    expect(Object.fromEntries(result.unassigned)).toEqual({ lumenComponentNames: '@santi020k/lumen-core' })
  })

  it('copies local helper types without exporting them and keeps props unexpanded', () => {
    const button = fileText(build(), 'button.d.ts')

    expect(button).toContain("\ntype ButtonSize = 'default' | 'icon' | 'lg' | 'sm';\n")
    expect(button).toContain("\ntype ButtonVariant = 'default' | 'ghost';\n")
    expect(button).toContain("export interface ButtonProps extends ComponentPropsWithRef<'button'> {")
    expect(button).toContain('/** Shows a spinner and blocks activation. */')
    expect(button).toContain("import type { ComponentPropsWithRef } from 'react';")
    expect(button).not.toContain('export type ButtonSize')
  })

  it('keeps parts and their helpers with the component and imports types other components own', () => {
    const result = build()
    const menu = fileText(result, 'dropdown-menu.d.ts')
    const close = fileText(result, 'dialog-close.d.ts')

    expect(result.files.has('dropdown-menu-item.d.ts')).toBe(false)
    expect(menu).toContain('export declare const DropdownMenuItem:')
    expect(menu).toContain("\ntype MenuTone = 'danger' | 'default';\n")
    expect(menu).toContain('/** Content shown inside the menu. */')
    expect(menu).toContain("import type { ComponentPropsWithoutRef, ReactNode } from 'react';")
    expect(close).toContain("import type { ButtonProps } from '../index.js';")
    expect(close).not.toContain('interface ButtonProps')
    expect(fileText(result, 'stat.d.ts')).not.toContain('StatusDot')
  })

  it('imports from a granular entry that exports the component, and from the package root otherwise', () => {
    const result = build()
    const dialog = fileText(result, 'dialog.d.ts')

    expect(fileText(result, 'button.d.ts')).toContain(
      "import { Button, type ButtonProps } from '@santi020k/lumen-react/components/button'"
    )
    expect(fileText(result, 'dialog-close.d.ts')).toContain(
      "import { DialogClose, type DialogCloseProps } from '@santi020k/lumen-react/components/dialog'"
    )
    expect(fileText(result, 'dropdown-menu.d.ts')).toContain(
      'import { DropdownMenu, DropdownMenuItem, type DropdownMenuItemProps, type DropdownMenuProps } ' +
        "from '@santi020k/lumen-react'"
    )
    expect(dialog).toContain("import { Dialog, type DialogProps } from '@santi020k/lumen-react/components/dialog'")
    expect(dialog).toContain("import { useDialog } from '@santi020k/lumen-react'")
    expect(dialog).toContain('export interface DialogOptions {')
    expect(dialog).toContain('Related: dialog-close.d.ts')
    expect(result.components.get('Dialog')).toEqual({
      css: ['@santi020k/lumen-react/styles/components/dialog.css'],
      entry: '@santi020k/lumen-react/components/dialog',
      exports: ['Dialog', 'DialogOptions', 'DialogProps', 'useDialog'],
      file: 'dialog.d.ts',
      rootExports: ['DialogOptions', 'useDialog']
    })
  })

  it('lists the foundation and only the component stylesheets that exist', () => {
    const menu = fileText(build(), 'dropdown-menu.d.ts')
    const stat = fileText(build(), 'stat.d.ts')
    const withoutFoundation = build({
      packageExports: Object.fromEntries(
        Object.entries(packageExports).filter(([key]) => key !== './styles/foundation.css')
      )
    })

    expect(menu).toContain("import '@santi020k/lumen-react/styles/foundation.css'")
    expect(menu).toContain("import '@santi020k/lumen-react/styles/components/dropdown-menu.css'")
    expect(menu).toContain("import '@santi020k/lumen-react/styles/components/dropdown-menu-item.css'")
    expect(stat).toContain("import '@santi020k/lumen-react/styles/foundation.css'")
    expect(stat).not.toContain('styles/components/')
    expect(fileText(withoutFoundation, 'stat.d.ts')).not.toContain('foundation.css')
  })

  it('re-exports external types and lists every component in index.json', () => {
    const result = build()
    const index: unknown = JSON.parse(result.indexJson)

    expect(fileText(result, 'tabs.d.ts')).toContain("export { LumenTabsChangeDetail } from '@santi020k/lumen-core';")
    expect(fileText(result, 'toast.d.ts')).toContain('export declare const toast:')
    expect(index).toMatchObject({
      components: {
        Button: {
          css: ['@santi020k/lumen-react/styles/components/button.css'],
          entry: '@santi020k/lumen-react/components/button',
          exports: ['Button', 'ButtonProps'],
          file: 'button.d.ts'
        },
        DropdownMenu: { entry: packageName, file: 'dropdown-menu.d.ts' }
      },
      foundationCss: '@santi020k/lumen-react/styles/foundation.css',
      otherExports: { lumenComponentNames: '@santi020k/lumen-core' },
      package: packageName
    })
  })

  it('gives a React-only component its own file', () => {
    const result = build({
      declarations: withDeclarations({
        'error-boundary.d.ts': `export interface ErrorBoundaryProps {
    fallback?: string;
}
export declare class ErrorBoundary {
    props: ErrorBoundaryProps;
}
`,
        'index.d.ts': `${fixture('index.d.ts')}export * from './error-boundary.js';\n`
      })
    })

    expect(result.components.get('ErrorBoundary')).toMatchObject({
      entry: packageName,
      exports: ['ErrorBoundary', 'ErrorBoundaryProps']
    })
  })

  it('replaces an oversized inferred return type with a reference to the original declaration', () => {
    const attributes = Array.from({ length: 40 }, (_, index) => `    attribute${index}?: CSSProperties | undefined;`)
    const result = build({
      componentNames: [...componentNames, 'Stack'],
      declarations: withDeclarations({
        'components.d.ts': `${fixture('components.d.ts')}import { type CSSProperties } from 'react';
export declare const Stack: () => import("react").DetailedReactHTMLElement<{
${attributes.join('\n')}
}, HTMLElement>;
export declare const useStack: () => {
${attributes.join('\n')}
};
`
      })
    })
    const stack = fileText(result, 'stack.d.ts')

    expect(stack).toContain('export declare const Stack: () => ReturnType<typeof import("../components.js").Stack>;')
    expect(stack).toContain('export declare const useStack: () => {\n    attribute0?: CSSProperties | undefined;')
    expect(stack).toContain("import type { CSSProperties } from 'react';")
  })

  it('reports declarations it cannot copy faithfully', () => {
    const result = build({
      componentNames: [...componentNames, 'QRCode', 'QrCode'],
      declarations: withDeclarations({
        'entries/button.d.ts': "export { Button } from '../missing.js';\n",
        'index.d.ts': `${fixture('index.d.ts')}export { ToastAction } from './toast-action.js';
export { QRCode, QrCode } from './qr-code.js';
`,
        'qr-code.d.ts': 'export declare const QRCode: () => void;\nexport declare const QrCode: () => void;\n',
        'toast-action.d.ts': `type ComponentPropsWithoutRef = string;
export interface ToastAction {
    label: ComponentPropsWithoutRef;
}
`,
        'toast.d.ts': `import { type ComponentPropsWithoutRef } from 'react';
import { type Tone as ToastTone } from './tone.js';
export type ToastProps = ComponentPropsWithoutRef<'output'> & { tone?: ToastTone };
export declare const Toast: (props: ToastProps) => import("react").JSX.Element;
export declare const toast: (message: string) => void;
`,
        'tone.d.ts': "export type Tone = 'danger' | 'info';\n"
      })
    })

    expect(result.problems).toEqual(
      expect.arrayContaining([
        'Missing declaration file missing.d.ts.',
        expect.stringContaining('Toast: "ComponentPropsWithoutRef" refers to both'),
        'Toast: toast.d.ts refers to Tone as ToastTone.',
        'QrCode and another component both map to qr-code.d.ts.'
      ])
    )
  })

  it('writes declarations that type-check against the files they import', () => {
    expect(typeCheck(build(), declarations)).toBe('')
  }, 20_000)

  it('copies the lumen-core types a file uses, and the types they use, instead of importing them', () => {
    const result = buildInlined()
    const toggle = fileText(result, 'theme-toggle.d.ts')
    const tabs = fileText(result, 'tabs.d.ts')

    expect(result.problems).toEqual([])
    expect(toggle).toContain('export interface ThemeToggleOptions extends LumenThemeToggleOptions {')
    expect(toggle).toContain(`export declare const useThemeToggle: (options?: ThemeToggleOptions) => {
    theme: string;
};
// From @santi020k/lumen-core
type LumenThemePreset = "default" | "glass-card";
interface LumenThemeToggleOptions {
    darkTheme?: string;
    preset?: LumenThemePreset;
}
type LumenStatTone = "default" | "success";
`)
    expect(toggle).toContain("import type { ComponentPropsWithoutRef } from 'react';")
    expect(tabs).toContain(`// From @santi020k/lumen-core
export interface LumenTabsChangeDetail {
    /** The selected tab. */
    value: string;
    orientation: LumenOrientation;
}
/** Which way a list runs. */
type LumenOrientation = 'horizontal' | 'vertical';
`)

    for (const text of [toggle, tabs]) {
      expect(text).not.toContain('Helpers every module shares.')
      expect(text).not.toContain('getLumenStatToneClassName')
      expect(text).not.toContain('lumenStatTones')
      expect(text).not.toContain('presets')
      expect(text).not.toContain('LumenUnusedShared')
      expect(text).not.toContain('LumenTabsChangeEvent')
    }

    expect(
      [...result.files].filter(([, text]) => text.includes("from '@santi020k/lumen-core")).map(([file]) => file)
    ).toEqual([])

    expect(fileText(buildInlined({ inlinedPackages: [] }), 'theme-toggle.d.ts')).toContain(
      "import type { LumenStatTone, LumenThemeToggleOptions } from '@santi020k/lumen-core';"
    )
  })

  it('renames a copied type the file already uses and follows aliases, subpaths and import types', () => {
    const segmented = fileText(buildInlined(), 'segmented.d.ts')

    expect(segmented).toContain(`type LumenOrientation = 'column' | 'row';
export interface SegmentedProps {
    direction?: LumenOrientation;
    tone?: LumenStatTone;
    chart?: LumenChartModel;
    onChange?: (detail: LumenTabsChangeDetail) => void;
}`)
    expect(segmented).toContain(`// From @santi020k/lumen-core
type LumenStatTone = "default" | "success";
interface LumenChartModel {
    ticks: LumenChartTick[];
}
interface LumenTabsChangeDetail {
    /** The selected tab. */
    value: string;
    orientation: LumenOrientation2;
}
interface LumenChartTick {
    label: string;
}
/** Which way a list runs. */
type LumenOrientation2 = 'horizontal' | 'vertical';
`)
    expect(segmented).not.toContain(': Tone')
    expect(segmented).not.toContain('import("./charts.js")')
    expect(segmented).not.toContain('import type')
  })

  it('imports a lumen-core type instead of copying it when it needs a type from another package', () => {
    const result = buildInlined({
      componentNames: [...componentNames, 'PhoneInput'],
      declarations: withDeclarations({
        'index.d.ts': `${fixture('index.d.ts')}export * from './phone-input.js';
export { type LumenPhoneInputOptions, type LumenPhoneInputRegion } from '@santi020k/lumen-core';
`,
        'phone-input.d.ts': `import { type LumenPhoneInputOptions, type LumenPhoneNumber } from '@santi020k/lumen-core';
export interface PhoneInputProps {
    options?: LumenPhoneInputOptions;
    onValue?: (value: LumenPhoneNumber) => void;
}
export declare const PhoneInput: (props: PhoneInputProps) => import("react").JSX.Element;
`
      })
    })
    const phone = fileText(result, 'phone-input.d.ts')

    expect(result.problems).toEqual([])
    // LumenPhoneNumber and the re-exported LumenPhoneInputRegion reach CountryCode only through
    // LumenPhoneCountry, so they stay lumen-core imports; the options type needs nothing else and is copied.
    expect(phone).toContain("import type { LumenPhoneNumber } from '@santi020k/lumen-core';")
    expect(phone).toContain(`// From @santi020k/lumen-core
export interface LumenPhoneInputOptions {
    /** Locale for country names. */
    locale?: string;
}
export { LumenPhoneInputRegion } from '@santi020k/lumen-core';
`)
    expect(phone).not.toContain('libphonenumber-js')
    expect(phone).not.toContain('CountryCode')
    expect(phone).not.toContain('interface LumenPhoneCountry')
    expect(phone).not.toContain('interface LumenPhoneNumber')
  })

  it('reports lumen-core names it cannot find', () => {
    const result = buildInlined({
      componentNames: [...componentNames, 'PhoneInput'],
      declarations: withDeclarations({
        'index.d.ts': `${fixture('index.d.ts')}export * from './phone-input.js';\n`,
        'phone-input.d.ts': `import { type LumenMissing } from '@santi020k/lumen-core';
import { type LumenTone } from '@santi020k/lumen-core/tokens';
export interface PhoneInputProps {
    missing?: LumenMissing;
    tone?: LumenTone;
}
export declare const PhoneInput: (props: PhoneInputProps) => import("react").JSX.Element;
`
      })
    })

    expect(result.problems).toEqual([
      "Can't find the declaration of LumenMissing, exported by @santi020k/lumen-core.",
      '@santi020k/lumen-core/tokens has no types entry in the @santi020k/lumen-core exports map.'
    ])
  })

  it('writes copied lumen-core declarations that type-check without lumen-core declaring them', () => {
    expect(typeCheck(buildInlined(), inliningDeclarations)).toBe('')
  }, 20_000)

  it('handles adversarial-length names and declarations in linear time', () => {
    const word = 'Ab'
    const longName = word.repeat(100_000)
    const started = performance.now()

    expect(toKebabCase(longName)).toHaveLength(longName.length * 1.5 - 1)

    const { groups } = groupExportNames(
      [longName, `${longName}Props`],
      [word, word.repeat(50_000), word.repeat(99_999)]
    )

    expect([...groups.keys()]).toEqual([word.repeat(99_999)])
    expect(groups.get(word.repeat(99_999))).toEqual([longName, `${longName}Props`])

    const members = Array.from({ length: 20_000 }, (_, index) => `'value-${index}'`).join(' | ')
    const references = Array.from({ length: 5_000 }, () => 'import("./hooks.js").DialogOptions').join(' | ')
    const result = build({
      componentNames: [...componentNames, longName],
      declarations: withDeclarations({
        'components.d.ts': `${fixture('components.d.ts')}export type ${longName}Props = {
    tone: ${members};
    options: ${references};
};
export declare const ${longName}: (props: ${longName}Props) => import("react").JSX.Element;
`
      })
    })

    expect(result.problems).toEqual([])
    expect(fileText(result, `${toKebabCase(longName)}.d.ts`)).toContain('import("../hooks.js").DialogOptions')
    expect(performance.now() - started).toBeLessThan(5_000)
  })
})
