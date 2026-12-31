import { fileURLToPath } from 'node:url'
import { defineConfig, type TestProjectConfiguration } from 'vitest/config'

const root = fileURLToPath(new URL('.', import.meta.url))

const alias = {
  '@santi020k/lumen-core/summary-charts': fileURLToPath(
    new URL('./packages/core/src/summary-charts.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/scenes': fileURLToPath(new URL('./packages/core/src/scenes.ts', import.meta.url)),
  '@santi020k/lumen-core/component-delivery': fileURLToPath(
    new URL('./packages/core/src/component-delivery.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/components': fileURLToPath(new URL('./packages/core/src/components.ts', import.meta.url)),
  '@santi020k/lumen-react/form-controls': fileURLToPath(
    new URL('./packages/react/src/form-controls.tsx', import.meta.url)
  ),
  '@santi020k/lumen-react/server': fileURLToPath(new URL('./packages/react/src/server.ts', import.meta.url)),
  '@santi020k/lumen-core/reveal': fileURLToPath(new URL('./packages/core/src/reveal.ts', import.meta.url)),
  '@santi020k/lumen-core/charts': fileURLToPath(new URL('./packages/core/src/charts.ts', import.meta.url)),
  '@santi020k/lumen-core/phone': fileURLToPath(new URL('./packages/core/src/phone.ts', import.meta.url)),
  '@santi020k/lumen-core/phone-loader': fileURLToPath(new URL('./packages/core/src/phone-loader.ts', import.meta.url)),
  '@santi020k/lumen-core/phone-flags': fileURLToPath(new URL('./packages/core/src/phone-flags.ts', import.meta.url)),
  '@santi020k/lumen-core/phone-flag-sources': fileURLToPath(
    new URL('./packages/core/src/phone-flag-sources.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/language': fileURLToPath(new URL('./packages/core/src/language.ts', import.meta.url)),
  '@santi020k/lumen-core/native-input': fileURLToPath(new URL('./packages/core/src/native-input.ts', import.meta.url)),
  '@santi020k/lumen-core/liquid-button': fileURLToPath(
    new URL('./packages/core/src/liquid-button.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/loading': fileURLToPath(new URL('./packages/core/src/loading.ts', import.meta.url)),
  '@santi020k/lumen-core/anchor': fileURLToPath(new URL('./packages/core/src/anchor.ts', import.meta.url)),
  '@santi020k/lumen-core/media-workspace': fileURLToPath(
    new URL('./packages/core/src/media-workspace.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/media-viewport': fileURLToPath(
    new URL('./packages/core/src/media-viewport.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/ai-surfaces': fileURLToPath(new URL('./packages/core/src/ai-surfaces.ts', import.meta.url)),
  '@santi020k/lumen-core/timer': fileURLToPath(new URL('./packages/core/src/timer.ts', import.meta.url)),
  '@santi020k/lumen-core/character-count': fileURLToPath(
    new URL('./packages/core/src/character-count.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/odometer': fileURLToPath(new URL('./packages/core/src/odometer.ts', import.meta.url)),
  '@santi020k/lumen-core/secret-value': fileURLToPath(new URL('./packages/core/src/secret-value.ts', import.meta.url)),
  '@santi020k/lumen-core/content-lists': fileURLToPath(
    new URL('./packages/core/src/content-lists.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/form-appearance': fileURLToPath(
    new URL('./packages/core/src/form-appearance.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/forms': fileURLToPath(new URL('./packages/core/src/forms.ts', import.meta.url)),
  '@santi020k/lumen-core/list-box': fileURLToPath(new URL('./packages/core/src/list-box.ts', import.meta.url)),
  '@santi020k/lumen-core/calendar': fileURLToPath(new URL('./packages/core/src/calendar.ts', import.meta.url)),
  '@santi020k/lumen-core/rich-text': fileURLToPath(new URL('./packages/core/src/rich-text.ts', import.meta.url)),
  '@santi020k/lumen-core/dialog-form': fileURLToPath(new URL('./packages/core/src/dialog-form.ts', import.meta.url)),
  '@santi020k/lumen-core/form-controller': fileURLToPath(
    new URL('./packages/core/src/form-controller.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/text': fileURLToPath(new URL('./packages/core/src/text.ts', import.meta.url)),
  '@santi020k/lumen-core/selection-bar': fileURLToPath(
    new URL('./packages/core/src/selection-bar.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/status-display': fileURLToPath(
    new URL('./packages/core/src/status-display.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/image-comparison': fileURLToPath(
    new URL('./packages/core/src/image-comparison.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/qr-code': fileURLToPath(new URL('./packages/core/src/qr-code.ts', import.meta.url)),
  '@santi020k/lumen-core/swipe-card': fileURLToPath(new URL('./packages/core/src/swipe-card.ts', import.meta.url)),
  '@santi020k/lumen-core/tokens': fileURLToPath(new URL('./packages/core/src/tokens.ts', import.meta.url)),
  '@santi020k/lumen-core/virtual-list': fileURLToPath(new URL('./packages/core/src/virtual-list.ts', import.meta.url)),
  '@santi020k/lumen-core/virtual-window': fileURLToPath(
    new URL('./packages/core/src/virtual-window.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/icons': fileURLToPath(new URL('./packages/core/src/icons.ts', import.meta.url)),
  '@santi020k/lumen-core/icon-loader': fileURLToPath(new URL('./packages/core/src/icon-loader.ts', import.meta.url)),
  '@santi020k/lumen-core/component-icons': fileURLToPath(
    new URL('./packages/core/src/component-icons.generated.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/icon-data': fileURLToPath(
    new URL('./packages/core/src/icon-data.generated.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/world-map-zoom': fileURLToPath(
    new URL('./packages/core/src/world-map-zoom.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/world-map-data': fileURLToPath(
    new URL('./packages/core/src/world-map-data.generated.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/world-map': fileURLToPath(new URL('./packages/core/src/world-map.ts', import.meta.url)),
  '@santi020k/lumen-core/dot-effects': fileURLToPath(
    new URL('./packages/core/src/dot-effect-runtime.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/dot-model': fileURLToPath(new URL('./packages/core/src/dot-model.ts', import.meta.url)),
  '@santi020k/lumen-core/dot-studio': fileURLToPath(new URL('./packages/core/src/dot-studio.ts', import.meta.url)),
  '@santi020k/lumen-core/dot-veil-model': fileURLToPath(
    new URL('./packages/core/src/dot-veil-model.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/dot-veil-options': fileURLToPath(
    new URL('./packages/core/src/dot-veil-options.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/voice-recorder': fileURLToPath(
    new URL('./packages/core/src/voice-recorder.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/dots': fileURLToPath(new URL('./packages/core/src/dots.ts', import.meta.url)),
  '@santi020k/lumen-core/motion-intensity': fileURLToPath(
    new URL('./packages/core/src/motion-intensity.ts', import.meta.url)
  ),
  '@santi020k/lumen-core/shared-transition': fileURLToPath(
    new URL('./packages/core/src/shared-transition.ts', import.meta.url)
  ),
  '@santi020k/lumen': fileURLToPath(new URL('./packages/lumen/src/index.ts', import.meta.url)),
  '@santi020k/lumen-core': fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)),
  '@santi020k/lumen-elements/charts': fileURLToPath(
    new URL('./packages/elements/src/chart-elements.ts', import.meta.url)
  ),
  '@santi020k/lumen-elements/phone': fileURLToPath(
    new URL('./packages/elements/src/phone-elements.ts', import.meta.url)
  ),
  '@santi020k/lumen-elements': fileURLToPath(new URL('./packages/elements/src/index.ts', import.meta.url)),
  '@santi020k/lumen-icons-brand': fileURLToPath(new URL('./packages/icons-brand/src/index.ts', import.meta.url)),
  '@santi020k/lumen-react': fileURLToPath(new URL('./packages/react/src/index.ts', import.meta.url)),
  '@santi020k/lumen-react-native': fileURLToPath(new URL('./packages/react-native/src/index.ts', import.meta.url)),
  '@santi020k/lumen-react-hook-form': fileURLToPath(new URL('./packages/react-hook-form/src/index.ts', import.meta.url))
}

const coverageReporters = process.env.CI ? ['text', 'lcov'] : ['text', 'html']

const requestedSuiteWorkers = process.env.LUMEN_VITEST_MAX_WORKERS ?? ''

if (requestedSuiteWorkers !== '' && !/^[1-9]\d{0,2}$/u.test(requestedSuiteWorkers)) {
  throw new Error(`LUMEN_VITEST_MAX_WORKERS must be a positive integer, received: ${requestedSuiteWorkers}`)
}

// Turbo runs package suites concurrently; bound each suite's worker pool so large graph
// regressions retain CPU time within their normal timeout. A run that owns the whole
// machine, such as the CI coverage lane, raises the bound through LUMEN_VITEST_MAX_WORKERS.
const suiteWorkers = requestedSuiteWorkers === '' ? 2 : Number(requestedSuiteWorkers)

const project = (name: string, path: string, overrides: Record<string, unknown> = {}): TestProjectConfiguration => ({
  extends: true,
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    name,
    root: `${root}/${path}`,
    ...overrides
  }
})

export default defineConfig({
  resolve: {
    alias
  },
  test: {
    coverage: {
      exclude: [
        '**/*.test.ts',
        '**/*.d.ts',
        '**/dist/**',
        '**/.astro/**',
        'apps/docs/**',
        'packages/astro/components/**'
      ],
      provider: 'v8',
      reporter: coverageReporters,
      reportsDirectory: 'coverage',
      // Global floors cover every project. Web packages carry a higher bar; ratchet these
      // upward as tests land (see the open backlog in docs/feature-roadmap.md).
      thresholds: {
        branches: 55,
        functions: 63,
        lines: 61,
        statements: 58,
        'packages/{core,astro,react,elements}/**': {
          branches: 75,
          functions: 83,
          lines: 86,
          statements: 83
        }
      }
    },
    includeTaskLocation: true,
    maxWorkers: suiteWorkers,
    projects: [
      project('core', 'packages/core'),
      project('dots', 'packages/dots', { environment: 'jsdom' }),
      project('dots-site', 'apps/dots'),
      project('lumen', 'packages/lumen'),
      project('mcp', 'packages/mcp'),
      project('react', 'packages/react', { include: ['src/**/*.test.ts', 'src/**/*.test.tsx'] }),
      project('react-native', 'packages/react-native', {
        include: ['src/**/*.test.ts', 'src/**/*.test.tsx']
      }),
      project('react-hook-form', 'packages/react-hook-form', {
        include: ['src/**/*.test.ts', 'src/**/*.test.tsx']
      }),
      project('elements', 'packages/elements', { environment: 'jsdom', setupFiles: ['./vitest.setup.ts'] }),
      project('icons-brand', 'packages/icons-brand'),
      project('astro', 'packages/astro', { include: ['*.test.ts'] }),
      project('templates', 'packages/templates'),
      // The HAR compiles everything under src/main, so the ArkUI suite lives outside it.
      project('arkui', 'packages/arkui', { include: ['tests/**/*.test.ts'] }),
      project('next-smoke', 'apps/next-smoke', { passWithNoTests: true }),
      project('playground-harmony', 'apps/playground-harmony', {
        include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs']
      }),
      project('template-showcase', 'apps/templates', { passWithNoTests: true }),
      // Vitest stubs every CSS import to an empty string unless it is processed. The docs read
      // the Harbor example palette through a ?raw import, which must return the file as Vite does.
      project('docs', 'apps/docs', { css: { include: [/\.css\?raw$/u] }, passWithNoTests: true }),
      project('figma-plugin', 'apps/figma-plugin')
    ],
    restoreMocks: true
  }
})
