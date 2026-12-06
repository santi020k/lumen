export const fontSetupExamples = [
  {
    value: 'astro',
    label: 'Astro',
    language: 'astro',
    code: `---
import '@santi020k/lumen-astro/styles/foundation.css'
import { Button, Typography } from '@santi020k/lumen-astro'
---
<Typography>
  <h1>A clear place to start.</h1>
  <p>Inter is already included in the foundation.</p>
</Typography>
<Button>Start building</Button>
<style is:global>
  body { font-family: var(--ui-font); }
</style>`
  },
  {
    value: 'react',
    label: 'React',
    language: 'tsx',
    code: `import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-react/styles/components/button.css'
import '@santi020k/lumen-react/styles/components/typography.css'
import { Button, Typography } from '@santi020k/lumen-react'

export function Welcome() {
  return (
    <Typography>
      <h1>A clear place to start.</h1>
      <p>Inter is already included in the foundation.</p>
      <Button>Start building</Button>
    </Typography>
  )
}

// In your application CSS:
// body { font-family: var(--ui-font); }`
  },
  {
    value: 'elements',
    label: 'Web Components',
    language: 'js',
    code: `import '@santi020k/lumen-elements/styles/foundation.css'
import '@santi020k/lumen-elements/define'

// In your application CSS:
// body { font-family: var(--ui-font); }
// Inter is already included in the foundation.`
  }
] as const

export const customFontExamples = [
  {
    value: 'bundled',
    label: 'Bundled family',
    language: 'css',
    code: `/* Install @santi020k/lumen, or use @santi020k/lumen-core. */
@import '@santi020k/lumen/fonts/manrope.css';

/* App CSS overrides Lumen's layered theme defaults. */
:root {
  --ui-font: "Lumen Manrope", system-ui, sans-serif;
}

body { font-family: var(--ui-font); }`
  },
  {
    value: 'own',
    label: 'Your own font',
    language: 'css',
    code: `@font-face {
  font-family: "Product Sans";
  src: url("/fonts/product-sans.woff2") format("woff2");
  font-style: normal;
  font-weight: 100 900; /* Match your actual font file. */
  font-display: swap;
}

:root {
  --ui-font: "Product Sans", system-ui, sans-serif;
}

body { font-family: var(--ui-font); }`
  },
  {
    value: 'system',
    label: 'System fonts',
    language: 'css',
    code: `/* No bundled font download when no text uses its family. */
:root {
  --ui-font: system-ui, sans-serif;
}

body { font-family: var(--ui-font); }`
  },
  {
    value: 'code',
    label: 'Code font',
    language: 'css',
    code: `/* Load your own code font before selecting it. */
:root {
  --ui-font-mono: "Product Mono", ui-monospace, monospace;
}

/* Code surfaces use this token independently of --ui-font. */`
  }
] as const

export const fontPreloadExample = `---
import interLatinUrl from '@santi020k/lumen-core/fonts/inter-latin.woff2?url'
---
<link
  rel="preload"
  href={interLatinUrl}
  as="font"
  type="font/woff2"
  crossorigin
/>
<!-- Put this in the document head. Keep the foundation CSS import. -->`

export const fontScopeExample = `.product-reader {
  --ui-font: "Lumen Manrope", system-ui, sans-serif;
  font-family: var(--ui-font);
}

/* An explicit nested theme can define its own --ui-font.
   Override that same boundary if it should use your font too. */`
