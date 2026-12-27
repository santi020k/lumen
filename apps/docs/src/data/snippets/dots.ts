export const layoutSetup = `---
import '@santi020k/lumen-astro/styles/foundation.css'
import '@santi020k/lumen-astro/styles/themes/dots.css'
import UIPrimitives from '@santi020k/lumen-astro/runtime'
---

<html lang="en" data-lumen-preset="dots">
  <body>
    <slot />
    <UIPrimitives />
  </body>
</html>`
export const sectionSetup = `<section data-lumen-preset="dots" data-lumen-scheme="dark">
  <h2>Photo backup</h2>
</section>`
export const backupExample = `---
import { Card, DotProgress, DotStatus } from '@santi020k/lumen-astro'

interface Props { saved?: number, total?: number }

const { saved = 72, total = 100 } = Astro.props
const complete = saved === total
const count = saved + ' of ' + total + ' photos'
---

<Card>
  <h2>Photo backup</h2>
  <DotStatus
    pattern="scan"
    status={complete ? 'success' : 'pending'}
    label={complete ? 'Backup complete' : 'Backing up photos'}
  />
  <DotProgress label="Photos backed up" value={saved} max={total} valueLabel={count}>
    <svg aria-hidden="true" viewBox="0 0 32 22">
      <path d="M8 21a7 7 0 0 1-1-14 9 9 0 0 1 17.5 2A6 6 0 0 1 25 21Z" />
    </svg>
  </DotProgress>
  <p>{count} backed up</p>
</Card>`
