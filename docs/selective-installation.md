# Selective installation

Install the adapter for your framework. You can keep full CSS or load only the styles your
components need. In the **Lumen 7 preview**, several JavaScript exports move even if your
app keeps full CSS. Follow the [v6 to v7 guide](migrating-v6-to-v7.md) for the complete list
or the [v5 to v6 guide](migrating-v5-to-v6.md) if you are starting on v5.

| For v7 code that needs…      | Use                                                                                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Phone parsing on the server  | `@santi020k/lumen-core/phone`                                                                                                            |
| Browser phone data and flags | `loadLumenPhoneEngine` from `@santi020k/lumen-core/phone-loader` and `loadLumenPhoneFlagSource` from `@santi020k/lumen-core/phone-flags` |
| The full icon catalog        | `@santi020k/lumen-core/icons`                                                                                                            |
| Chart or phone constructors  | `@santi020k/lumen-elements/charts` or `@santi020k/lumen-elements/phone`                                                                  |
| React Native phone fields    | `@santi020k/lumen-react-native/phone`                                                                                                    |

Install the CLI as a development dependency matching your adapter major. The v7 CLI uses the
project's TypeScript JavaScript API for source operations. Keep an existing compatible installation
(`^5.9.0 || ^6.0.0`). After v7 publication, a new Astro consumer can run the following commands.

```bash
pnpm add @santi020k/lumen-astro@7
pnpm add -D @santi020k/lumen@7 typescript@^6.0.0
pnpm exec lumen add Button --target astro
```

For React or Elements, use the matching adapter and `--target react` or `--target elements`.

Astro wrappers import the public component file directly. Astro components from Lumen 5 onward
import their foundation and component styles automatically. Mount UIPrimitives once in an application layout
when interactive components are used; static components need no runtime. For Markdown or manually
authored Lumen markup outside that component tree, explicitly import the foundation and every
required component stylesheet, and mount the runtime for interactive Astro behavior.

Generated filenames and Elements tag names use canonical acronym hyphenation: QRCode becomes
qr-code. Existing copied wrappers remain consumer-owned. Review
imports when replacing an older acronym wrapper; the installer preserves the old file rather than
renaming or deleting it.

React and Elements wrappers import the adapter foundation and selected component CSS. Bundlers
can deduplicate these shared imports. Elements wrappers register only the selected constructor,
preserving an existing registration on repeated evaluation. Compound child elements each need
their own registration. Install their wrappers or follow the compound component's documented setup.

The installer uses a verified public selective export when one exists. Other React and Elements
components retain a catalog import with an explicit “Catalog fallback” source comment. Such wrappers
register only their chosen element but still traverse the catalog dependency graph. They do not
promise selective JavaScript delivery. Recipes keep their documented composition and setup files.

The component CSS entries include their declared dependencies. Full styles.css remains a convenience
alternative to individually selected CSS. Do not combine full CSS with selective imports to claim
smaller route delivery; measure the emitted and requested assets in the actual application.

Select Paper, Luminous, Voltage, Signal, Classic, Studio, Aura, santi020k or glass using the [optional appearance imports](appearance-presets.md#web).
The base includes Lumen light and dark.

## Source diagnostics

The source-only doctor accepts Astro automatic styles and React/Elements selective CSS only with
evidence of a Lumen 5 or later adapter. It first reads the nearest installed adapter manifest, then
falls back to a direct dependency range that lies wholly at 5.0.0 or above. Unknown tags, workspace
wildcards and ranges that also allow Lumen 4 or earlier do not count as evidence. An installed older
adapter takes precedence over a requested range.

The doctor reads value imports from each source file, including aliases. It ignores type-only imports
and import examples in comments. It recognizes default Astro component imports and named selective
React/Elements imports.
It checks for the foundation and the component CSS associated with those source imports. Shared
workspace component CSS contributes to the application using that package. Existing full stylesheet
checks and legacy guidance remain available. Source imports describe setup intent; use the
[opt-in rendered audit](rendered-audit.md) to inspect actual local route requests and layout.

    pnpm exec lumen init --framework astro
    pnpm exec lumen init --framework react --tailwind
    pnpm exec lumen doctor --json

Setup prints the selective foundation guidance for the current major. It does not install
dependencies or register a complete Elements catalog. Keep dry runs and conflict policies when adopting generated wrappers in an existing
project; rerunning add preserves edited files. Use `--merge --dry-run` to preview local-to-incoming
diffs. With `--merge`, missing files are added, identical files are skipped and edited files stay
untouched. A conflict returns exit code 1 so you can review the diff and apply selected edits.
Only `--force` replaces the local copy.

Doctor recognizes shared Core and umbrella CSS exports, Elements registration helpers and HTML script entries. It checks explicit built-in preset and glass usage for optional appearance CSS. These source checks cannot prove route coverage or dynamic theme choices.

## Consumer form measurement

The packed subscribe-form benchmark also renders Field, FieldError and Checkbox in its React fixture.
On November 6, 2026, the local v5 candidate traversed 2,364 modules with catalog imports and 35 with
selective imports. Both requested two assets. Requested gzip totals were 66,564 and 66,564 bytes,
respectively. This fixture demonstrates a smaller build graph with equivalent browser transfer size.
Run `pnpm run measure:subscribe-form` to reproduce with freshly packed packages. Application routes,
bundler versions and shared chunks can produce different results.

### React

Load the foundation once and import the style and component entry for each control.

```tsx
import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-react/styles/components/button.css'
import '@santi020k/lumen-react/styles/components/card.css'
import '@santi020k/lumen-react/styles/components/input.css'
import '@santi020k/lumen-react/styles/components/label.css'
import { Button } from '@santi020k/lumen-react/components/button'
import { Card } from '@santi020k/lumen-react/components/card'
import { Input } from '@santi020k/lumen-react/components/input'
import { Label } from '@santi020k/lumen-react/components/label'

export function SubscribeForm() {
  return (
    <Card>
      <Label htmlFor="email">Email</Label>
      <Input id="email" name="email" type="email" placeholder="you@example.com" />
      <Button>Subscribe</Button>
    </Card>
  )
}
```

### Web Components

Import styles from a bundler entry and register the four elements used in the form.

```html
<script type="module">
  import '@santi020k/lumen-elements/styles/foundation.css'
  import '@santi020k/lumen-elements/styles/components/button.css'
  import '@santi020k/lumen-elements/styles/components/card.css'
  import '@santi020k/lumen-elements/styles/components/input.css'
  import '@santi020k/lumen-elements/styles/components/label.css'
  import { defineLumenButton } from '@santi020k/lumen-elements/components/button'
  import { defineLumenCard } from '@santi020k/lumen-elements/components/card'
  import { defineLumenInput } from '@santi020k/lumen-elements/components/input'
  import { defineLumenLabel } from '@santi020k/lumen-elements/components/label'

  defineLumenButton()
  defineLumenCard()
  defineLumenInput()
  defineLumenLabel()
</script>

<lumen-card>
  <lumen-label id="email-label">Email</lumen-label>
  <lumen-input aria-labelledby="email-label" id="email" name="email" type="email" placeholder="you@example.com"></lumen-input>
  <lumen-button>Subscribe</lumen-button>
</lumen-card>
```
