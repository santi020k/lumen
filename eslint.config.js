import { defineConfig } from '@santi020k/eslint-config-basic'

// cspell:words swiftpm
export default defineConfig({
  ignores: ['**/.build/**', '**/.swiftpm/**'],
  projects: {
    'apps/motion': {
      frameworks: {
        astro: true
      },
      tailwind: {
        noUnknownClasses: false
      }
    },
    'apps/docs': {
      frameworks: {
        astro: true
      },
      tailwind: {
        noUnknownClasses: false
      }
    },
    'packages/lumen': {
      frameworks: {
        astro: true
      },
      tailwind: {
        noUnknownClasses: false
      }
    }
  },
  tailwind: {
    noUnknownClasses: false
  },
  testingFiles: {
    playwright: [
      'tests/{a11y,visual,frameworks,motion,figma}/**/*.{ts,tsx}',
      'apps/motion/tests/**/*.{ts,tsx}'
    ]
  }
})
