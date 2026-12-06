# Install Lumen recipes through shadcn

The compatibility registry exports the canonical React recipe sources. Maintained primitives still
come from `@santi020k/lumen-react`; editable recipe files belong to the application. Existing Lumen
CLI and registry contracts remain available.

Build the CLI, then generate the static compatibility endpoint:

```bash
pnpm --filter @santi020k/lumen run build
node scripts/generate-shadcn-registry.mjs
node scripts/generate-shadcn-registry.mjs --check
```

The generated docs assets use `/r/registry.json` and `/r/<recipe>.json`. Run the docs site locally
and pass its full recipe URL to `shadcn add`. For example, with the local docs server on port 4321:

```bash
pnpm dlx shadcn@latest add http://localhost:4321/r/site-search-dialog.json --dry-run
```

Review the proposed files and dependencies before installing. The endpoint is local until a normal
docs deployment publishes it; directory inclusion and adoption require separate evidence.

Every file specifies its explicit `src/lumen` destination. Recipe code uses Lumen imports and styles,
so retain its imports and follow the recipe setup instructions. Theme token collisions in an existing
application need review with `lumen audit-tokens`; a compatible registry schema does not establish
visual compatibility with a consumer's global CSS.

The public `@santi020k/lumen/shadcn-registry` entry exposes `listLumenShadcnRecipes()` and
`createLumenShadcnRegistryItem(name)` for tooling. Only recipes declaring React setup are eligible.
The generator never executes recipe code or installs dependencies.
