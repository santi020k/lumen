// Types for component-types.mjs, which the package build runs and src/component-types.test.ts imports.

/** Converts a component name to its file name, matching `componentCssName` in `@santi020k/lumen-core`. */
export declare const toKebabCase: (name: string) => string

export interface ExportGrouping {
  /** Exported names by the component they belong to. */
  readonly groups: ReadonlyMap<string, readonly string[]>
  /** Exported names that start with no component name. */
  readonly unassigned: readonly string[]
}

/** Assigns each exported name to the longest component name it starts with on a word boundary. */
export declare const groupExportNames: (names: readonly string[], components: readonly string[]) => ExportGrouping

export interface InlinedPackageInput {
  /** Declaration text keyed by its path relative to the package's `dist`, such as `stat.d.ts`. */
  readonly declarations: ReadonlyMap<string, string>
  /** The package manifest's `exports` map; each entry's `types` path under `./dist/` locates its module. */
  readonly packageExports: Readonly<Record<string, unknown>>
  readonly packageName: string
}

export interface ComponentTypesInput {
  /** File names, without `.css`, in the package's `styles/components` directory. */
  readonly componentCss: ReadonlySet<string>
  /** Canonical public component names, such as `lumenComponentNames` from `@santi020k/lumen-core`. */
  readonly componentNames: readonly string[]
  /** Emitted declaration text keyed by its path relative to `dist`, such as `index.d.ts`. */
  readonly declarations: ReadonlyMap<string, string>
  /**
   * Packages, such as `@santi020k/lumen-core`, whose types each file copies with the types they use
   * instead of importing them. A type that needs one from another package, directly or through the
   * types it uses, stays an import from its inlined package.
   */
  readonly inlinedPackages?: readonly InlinedPackageInput[]
  /** The package manifest's `exports` map. */
  readonly packageExports: Readonly<Record<string, unknown>>
  readonly packageName: string
  /** Root declaration file relative to `dist`. Defaults to `index.d.ts`. */
  readonly rootFile?: string
}

export interface ComponentTypeEntry {
  /** Declaration file name inside `dist/types`. */
  readonly file: string
  /** Module specifier that exports the component. */
  readonly entry: string
  /** Every root export the file declares, sorted by name. */
  readonly exports: readonly string[]
  /** Exports that `entry` lacks, which come from the package root instead. */
  readonly rootExports?: readonly string[]
  /** Component stylesheets to import after the foundation stylesheet. */
  readonly css: readonly string[]
}

export interface ComponentTypesResult {
  /** Index entries by component name. */
  readonly components: ReadonlyMap<string, ComponentTypeEntry>
  /** Declaration text by file name inside `dist/types`. */
  readonly files: ReadonlyMap<string, string>
  /** Text of `dist/types/index.json`. */
  readonly indexJson: string
  /** Reasons the declarations would be incomplete or invalid; the build fails when there are any. */
  readonly problems: readonly string[]
  /** Root exports that belong to no component, with the file or package that declares them. */
  readonly unassigned: ReadonlyMap<string, string>
}

/** Builds one declaration file per public component, plus `index.json`. */
export declare const buildComponentTypes: (input: ComponentTypesInput) => ComponentTypesResult
