/** Public distribution links and commands, shared by the starter preview and its walkthrough. */
export const starterTemplate = 'santi020k/lumen/examples/astro-starter'
export const astroThemesUrl = 'https://astro.build/themes/details/lumen-astro-starter/'

export const starterSetupCommands = [
  {
    label: 'npm',
    value: 'npm',
    language: 'bash',
    code: `npm create astro@latest my-lumen-site -- --template ${starterTemplate} --install\ncd my-lumen-site\nnpm run dev`
  },
  {
    label: 'pnpm',
    value: 'pnpm',
    language: 'bash',
    code: `pnpm create astro@latest my-lumen-site --template ${starterTemplate} --install\ncd my-lumen-site\npnpm dev`
  }
] as const
