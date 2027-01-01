<!-- Generated from the Lumen rule registry. -->

# Lumen lint rules

All rules are available in ESLint. The migration preset reports every finding as a warning.
Biome uses the companion command for all Astro and CSS files and for tree checks in JSX and TSX.
The Biome column describes how JavaScript and TypeScript are checked.

| Rule                             | Recommended | Strict | Biome     | Sources                      | Purpose                                                     | Example                                                                |
| -------------------------------- | ----------- | ------ | --------- | ---------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| `no-internal-imports`            | error       | error  | Grit      | Astro, JSX, TSX, JS, TS      | Use public package exports                                  | `Import from the package root instead of dist/`                        |
| `no-deprecated-imports`          | warn        | warn   | Grit      | Astro, JSX, TSX, JS, TS      | Replace deprecated imports                                  | `Use Callout instead of Note`                                          |
| `no-duplicate-styles`            | error       | error  | Grit      | Astro, JSX, TSX, JS, TS, CSS | Load a Lumen stylesheet once                                | `Remove the repeated styles.css import`                                |
| `no-internal-selectors`          | error       | error  | Grit      | Astro, JSX, TSX, JS, TS, CSS | Use stable styling hooks                                    | `Use data-slot instead of .ui-button__icon`                            |
| `prefer-primitives`              | warn        | warn   | Grit      | Astro, JSX, TSX              | Prefer an existing control                                  | `Use Button for a div with role="button"`                              |
| `prefer-design-tokens`           | warn        | warn   | Grit      | Astro, JSX, TSX, CSS         | Use theme colors and spacing                                | `padding: var(--ui-space-lg)`                                          |
| `require-accessible-name`        | error       | error  | Grit      | Astro, JSX, TSX              | Name icon-only buttons                                      | `<Button aria-label="Save"><Icon /></Button>`                          |
| `prefer-token-classes`           | off         | warn   | Grit      | Astro, JSX, TSX              | Avoid arbitrary Tailwind values                             | `p-[var(--ui-space-lg)]`                                               |
| `prefer-semantic-colors`         | off         | warn   | Grit      | Astro, JSX, TSX              | Choose semantic palette roles                               | `text-ink`                                                             |
| `prefer-motion-tokens`           | off         | warn   | Grit      | Astro, JSX, TSX, CSS         | Use motion tokens                                           | `transition-duration: var(--ui-duration)`                              |
| `prefer-variants`                | off         | warn   | Grit      | Astro, JSX, TSX              | Use component options for built-in shapes                   | `<Button shape="pill">Save</Button>`                                   |
| `require-cover-image-dimensions` | error       | error  | Companion | Astro                        | Supply positive dimensions for URL images                   | `<CoverImage image="/cover.jpg" imageWidth={640} imageHeight={480} />` |
| `no-implicit-secret-embedding`   | error       | error  | Companion | Astro                        | Avoid accidental embedding in page source                   | `Supply sensitive values on ui:secret-value-request`                   |
| `valid-tab-values`               | error       | error  | Companion | Astro, JSX, TSX              | Pair static triggers and panels by value                    | `Use value="details" on both parts`                                    |
| `no-duplicate-tab-values`        | error       | error  | Companion | Astro, JSX, TSX              | Give each trigger and panel a unique value within its group | `Use details and history for two tabs`                                 |
| `valid-initial-value`            | error       | error  | Companion | Astro, JSX, TSX              | Choose an existing tab for the initial selection            | `Match initialValue to a TabsTrigger value`                            |
| `valid-component-composition`    | warn        | warn   | Companion | Astro, JSX, TSX              | Keep compound children within their root                    | `Place TabsPanel inside Tabs`                                          |
| `require-dialog-name`            | warn        | warn   | Companion | Astro, JSX, TSX              | Give dialogs an accessible name                             | `Set aria-labelledby to the title ID`                                  |
| `require-field-label`            | warn        | warn   | Companion | Astro, JSX, TSX              | Give fields an associated label                             | `<label>Email <Input /></label>`                                       |
| `no-tooltip-only-label`          | warn        | warn   | Companion | Astro, JSX, TSX              | Name the control independently of its tooltip               | `Put aria-label on the button`                                         |
| `no-nested-interactive`          | error       | error  | Companion | Astro, JSX, TSX              | Avoid interactive controls inside one another               | `Make the link and button siblings`                                    |
| `prefer-loading-prop`            | off         | warn   | Companion | Astro, JSX, TSX              | Use the button loading state                                | `<Button loading>Save</Button>`                                        |
| `prefer-layout-primitives`       | off         | warn   | Companion | Astro, JSX, TSX              | Use Lumen layout components for simple arrangements         | `<Stack gap="md">…</Stack>`                                            |
| `prefer-typography-tokens`       | off         | warn   | Companion | Astro, JSX, TSX, CSS         | Use the typography scale                                    | `font-size: var(--ui-text-body)`                                       |
| `prefer-shadow-tokens`           | off         | warn   | Companion | Astro, JSX, TSX, CSS         | Use theme elevations                                        | `box-shadow: var(--ui-shadow-sm)`                                      |
| `prefer-responsive-tokens`       | off         | warn   | Grit      | Astro, JSX, TSX              | Use named Tailwind breakpoints when the scale matches       | `md:grid instead of min-[768px]:grid`                                  |
| `no-private-css-variables`       | error       | error  | Companion | Astro, JSX, TSX, CSS         | Use public custom properties                                | `Avoid var(--_ui-control-height)`                                      |
| `prefer-logical-properties`      | off         | warn   | Companion | Astro, JSX, TSX, CSS         | Support both writing directions                             | `Use margin-inline-start for a leading margin`                         |
