# @santi020k/lumen-biome

## 7.3.0

### Minor Changes

- Pass `--json` to lumen-biome for machine-readable diagnostics. Pass `--` before paths that start
  with a dash. The default text format and exit codes stay the same.

- Check Lumen imports directly in ESLint or Biome. The recommended rules flag private paths and
  suggest replacements for deprecated components and stylesheets. Each plugin works without Pawl.

- Check Lumen component contracts, accessible controls and design consistency. Both packages export
  the rule registry and include a generated reference. Run the Biome companion on JSX and TSX for
  the extra component checks. Existing projects can start with the warning-only migration preset.

- Check Astro templates, Tailwind utilities and CSS alongside JSX. Choose recommended, strict or
  migration guidance for accessible controls, component variants, public styling hooks, duplicate
  stylesheets and theme tokens. The Biome package includes a companion command for Astro and CSS.

- Suggest Lumen primitives for hand-built JSX controls and design tokens for hardcoded inline
  styles. Both recommended configurations report these as warnings and leave the choice of
  component and theme value to you.
