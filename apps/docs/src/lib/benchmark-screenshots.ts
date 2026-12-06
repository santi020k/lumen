import type { ImageMetadata } from 'astro'

import type { BenchmarkLibrary } from '../data/ai-benchmark-replicates'

export const benchmarkScreenshotViews = [
  { alt: 'Fieldnote dashboard, light theme, in a 1440-pixel window', id: 'light', label: 'Dashboard' },
  { alt: 'Fieldnote dashboard, dark theme, in a 1440-pixel window', id: 'dark', label: 'Dark theme' },
  { alt: 'Fieldnote dashboard on a 390-pixel phone screen', id: 'phone', label: 'Phone' },
  { alt: 'Team page added in the second session, in a 1440-pixel window', id: 'team', label: 'Team page' },
  { alt: 'Ledger, the second app built in the third session, in a 1440-pixel window', id: 'ledger', label: 'Ledger' }
] as const

type BenchmarkScreenshotView = (typeof benchmarkScreenshotViews)[number]['id']

const screenshots = import.meta.glob<{ default: ImageMetadata }>(
  '../../../../examples/ai-benchmark/apps/replicates/screenshots/*-r1-*.webp',
  { eager: true }
)

/**
 * Run 1's screenshots, taken by `examples/ai-benchmark/harness/replicate-screenshots.mjs` from each
 * library's built apps: `<library>-r1-<view>.webp`.
 */
export const getBenchmarkScreenshot = (
  library: BenchmarkLibrary['id'],
  view: BenchmarkScreenshotView
): ImageMetadata => {
  const screenshot =
    screenshots[`../../../../examples/ai-benchmark/apps/replicates/screenshots/${library}-r1-${view}.webp`]

  if (!screenshot) throw new Error(`Missing benchmark screenshot: ${library}-r1-${view}.webp`)

  return screenshot.default
}
