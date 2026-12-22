import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { defineConfig } from '@santi020k/og'
import { createSatoriRenderer, html } from '@santi020k/og/satori'
import { createSharpRenderer } from '@santi020k/og/sharp'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const asset = path => readFile(new URL(path, `file://${root}`))
const pluginManifest = 'apps/figma-plugin/package.json'
const { version } = JSON.parse((await asset(pluginManifest)).toString('utf8'))
const major = version.split('.')[0]
const sourcePath = 'apps/figma-plugin/community/assets/source/'
const [regular, semibold, bold, icon, logo, artwork, themeSource, figmaSource] = await Promise.all([
  asset(`${sourcePath}fonts/Inter-Regular.ttf`),
  asset(`${sourcePath}fonts/Inter-Semibold.ttf`),
  asset(`${sourcePath}fonts/Inter-Bold.ttf`),
  asset('apps/docs/public/icon.svg'),
  asset('apps/docs/public/logo.svg'),
  asset(`${sourcePath}shared-foundations.png`),
  asset('tokens/lumen.tokens.json'),
  asset('registry/figma-theme-tokens.json')
])

// Resolve CSS colors for image renderers without altering the canonical vector paths.
const logoSource = logo
  .toString('utf8')
  .replaceAll('var(--lumen-ink)', '#1a1a23')
  .replaceAll('var(--lumen-ink-soft)', '#64646f')
const dataUrl = (data, type) => `data:${type};base64,${Buffer.from(data).toString('base64')}`
const logoUrl = dataUrl(logoSource, 'image/svg+xml')
const artworkUrl = dataUrl(artwork, 'image/png')
const defaultTheme = JSON.parse(figmaSource.toString('utf8')).modes.Light
const readingThemes = JSON.parse(themeSource.toString('utf8')).$extensions['com.santi020k.lumen'].readingThemes
const palette = { canvas: '#f9f9fb', ink: '#1a1a23', muted: '#62626f', brand: '#4930dd', line: '#dfdfe5' }
const fonts = [
  { name: 'Inter', data: regular, weight: 400 },
  { name: 'Inter', data: semibold, weight: 600 },
  { name: 'Inter', data: bold, weight: 700 }
]
// Keep large image data out of the HTML parser, then attach the embedded sources.
const renderTemplate = (markup, images = {}) => {
  const node = html(markup)
  const sources = { 'listing-logo': logoUrl, 'listing-artwork': artworkUrl, ...images }
  const attachImages = child => {
    if (!child || typeof child !== 'object' || !('props' in child)) return
    if (Object.hasOwn(sources, child.props.src)) child.props.src = sources[child.props.src]
    const children = child.props.children
    if (Array.isArray(children)) children.forEach(attachImages)
    else attachImages(children)
  }
  attachImages(node)
  return node
}

const header = label => `
  <div style="display:flex;position:relative;align-items:center;justify-content:space-between;width:100%;">
    <img src="listing-logo" style="width:300px;height:90px;" />
    <span style="font-size:22px;color:${palette.muted};">${label}</span>
  </div>`
const footer = note => `
  <div style="box-sizing:border-box;display:flex;position:relative;justify-content:space-between;align-items:center;width:100%;border-top:1px solid ${palette.line};padding-top:24px;font-size:20px;color:${palette.muted};">
    <span>${note}</span><span>santi020k.com</span>
  </div>`

const thumbnail = createSatoriRenderer({
  satori: { fonts },
  template: () =>
    renderTemplate(`
    <div style="box-sizing:border-box;display:flex;position:relative;flex-direction:column;width:100%;height:100%;padding:64px 88px;background:${palette.canvas};color:${palette.ink};font-family:Inter;">
      <img src="listing-artwork" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;" />
      ${header(`Lumen for Figma · Lumen ${major}`)}
      <div style="box-sizing:border-box;display:flex;position:relative;flex-direction:column;justify-content:center;flex:1;width:1000px;padding-bottom:28px;">
        <span style="font-size:22px;letter-spacing:3px;color:${palette.brand};font-weight:600;">DESIGN TO DEVELOPMENT</span>
        <div style="display:flex;flex-direction:column;font-size:104px;line-height:1.04;letter-spacing:-5px;font-weight:700;margin-top:28px;">
          <div>Your design.</div><div>A clearer handoff.</div>
        </div>
        <div style="display:flex;font-size:31px;line-height:1.48;color:${palette.muted};margin-top:34px;max-width:820px;">Inspect Lumen components. Review the details. Export a web or native starter.</div>
        <div style="display:flex;gap:28px;margin-top:46px;font-size:24px;font-weight:600;">
          <span>01 Inspect</span><span style="color:#92929c;">/</span><span>02 Review</span><span style="color:#92929c;">/</span><span>03 Export</span>
        </div>
      </div>
      ${footer('Runs offline · Your design stays in your hands')}
    </div>`)
})

const themes = [
  { name: 'Lumen', detail: 'Precise & modern', values: defaultTheme },
  { name: 'Classic', detail: 'Warm & familiar', values: readingThemes.classic.light },
  { name: 'Paper', detail: 'Quiet & editorial', values: readingThemes.paper.light },
  { name: 'Studio', detail: 'Dense & quiet', values: readingThemes.studio.light },
  { name: 'Voltage', detail: 'Focused & energetic', values: readingThemes.voltage.light },
  { name: 'Signal', detail: 'Bold & expressive', values: readingThemes.signal.light }
]
const color = value => `hsl(${value})`
const themeRenderer = createSatoriRenderer({
  satori: { fonts },
  template: () =>
    renderTemplate(`
    <div style="box-sizing:border-box;display:flex;flex-direction:column;width:100%;height:100%;padding:64px 88px;background:${palette.canvas};color:${palette.ink};font-family:Inter;">
      ${header('Lumen for Figma · Theme foundations')}
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:42px;margin-bottom:44px;">
        <div style="display:flex;flex-direction:column;font-size:72px;line-height:1.08;letter-spacing:-3px;font-weight:700;"><span>One foundation.</span><span>Many expressions.</span></div>
        <div style="display:flex;max-width:610px;font-size:27px;line-height:1.5;color:${palette.muted};">Choose an appearance for your starter. Shared semantic roles keep the intent clear.</div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:22px;flex:1;">
        ${themes
          .map(
            theme => `
          <div style="box-sizing:border-box;display:flex;flex-direction:column;width:566px;height:230px;padding:28px 30px;border:1px solid ${palette.line};border-radius:18px;background:${color(theme.values.canvas)};color:${color(theme.values.ink)};">
            <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:32px;font-weight:600;">${theme.name}</span><span style="font-size:19px;color:${color(theme.values['ink-soft'])};">${theme.detail}</span></div>
            <div style="display:flex;align-items:flex-end;gap:12px;flex:1;padding-top:26px;">
              ${['surface', 'surface-muted', 'ink', 'brand-solid', 'accent'].map(role => `<div style="box-sizing:border-box;display:flex;flex:1;height:86px;border-radius:10px;background:${color(theme.values[role])};border:1px solid ${color(theme.values.line)};"></div>`).join('')}
            </div>
          </div>`
          )
          .join('')}
      </div>
      ${footer(`Selected v${major} theme palettes · Values from Lumen’s canonical tokens`)}
    </div>`)
})

const workflowRenderer = createSatoriRenderer({
  satori: { fonts },
  template: async () => {
    const [light, dark] = await Promise.all([
      asset(`${sourcePath}plugin-inspector-light.png`),
      asset(`${sourcePath}plugin-inspector-dark.png`)
    ])

    return renderTemplate(
      `
      <div style="box-sizing:border-box;display:flex;flex-direction:column;width:100%;height:100%;padding:64px 88px;background:${palette.canvas};color:${palette.ink};font-family:Inter;">
        ${header(`Lumen for Figma · Lumen ${major}`)}
        <div style="display:flex;flex:1;align-items:center;justify-content:space-between;gap:70px;">
          <div style="display:flex;flex-direction:column;width:680px;">
            <div style="display:flex;flex-direction:column;font-size:80px;line-height:1.06;letter-spacing:-3.6px;font-weight:700;"><span>See the match.</span><span>Keep the context.</span></div>
            <div style="display:flex;font-size:28px;line-height:1.5;color:${palette.muted};margin-top:32px;">Review your Figma selection and prepare a starter for your application.</div>
            <div style="display:flex;flex-direction:column;gap:26px;margin-top:40px;font-size:24px;">
              <div style="display:flex;gap:20px;"><span style="color:${palette.brand};">01</span><span>Choose your framework and release</span></div>
              <div style="display:flex;gap:20px;"><span style="color:${palette.brand};">02</span><span>Review matches and unsupported layers</span></div>
              <div style="display:flex;gap:20px;"><span style="color:${palette.brand};">03</span><span>Take a starter and structured handoff</span></div>
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;font-size:18px;line-height:1.5;color:${palette.muted};margin-top:40px;"><span>Real local browser preview · Illustrative data</span><span>Connect behavior and review accessibility in your app.</span></div>
          </div>
          <div style="display:flex;align-items:center;gap:28px;width:970px;">
            <img src="listing-light" style="box-sizing:border-box;width:460px;height:766.67px;object-fit:contain;border:1px solid ${palette.line};border-radius:18px;" />
            <img src="listing-dark" style="box-sizing:border-box;width:460px;height:766.67px;object-fit:contain;border:1px solid ${palette.line};border-radius:18px;" />
          </div>
        </div>
        ${footer('Astro · React · Web Components · React Native · Compose · SwiftUI')}
      </div>`,
      {
        'listing-light': dataUrl(light, 'image/png'),
        'listing-dark': dataUrl(dark, 'image/png')
      }
    )
  }
})

const iconRenderer = createSharpRenderer({ renderSvg: () => icon.toString('utf8') })
const renderers = { icon: iconRenderer, thumbnail, themes: themeRenderer, workflow: workflowRenderer }

export default defineConfig({
  root,
  outputDirectory: 'apps/figma-plugin/community/assets',
  cache: {
    manifest: '.cache/figma-listing.json',
    sources: [
      'apps/docs/scripts/generate-figma-plugin-listing.mjs',
      pluginManifest,
      'apps/docs/public/icon.svg',
      'apps/docs/public/logo.svg',
      `${sourcePath}fonts/Inter-Regular.ttf`,
      `${sourcePath}fonts/Inter-Semibold.ttf`,
      `${sourcePath}fonts/Inter-Bold.ttf`,
      'tokens/lumen.tokens.json',
      'registry/figma-theme-tokens.json',
      `${sourcePath}shared-foundations.png`,
      `${sourcePath}plugin-inspector-light.png`,
      `${sourcePath}plugin-inspector-dark.png`
    ]
  },
  cards: [
    { output: 'icon.png', width: 128, height: 128, data: { kind: 'icon' } },
    { output: 'thumbnail.png', width: 1920, height: 1080, data: { kind: 'thumbnail' } },
    { output: 'themes.png', width: 1920, height: 1080, data: { kind: 'themes' } },
    { output: 'workflow.png', width: 1920, height: 1080, data: { kind: 'workflow' } }
  ],
  renderer: (data, context) => renderers[data.kind](data, context)
})
