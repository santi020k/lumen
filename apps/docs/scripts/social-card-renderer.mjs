import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { createSatoriRenderer, html } from '@santi020k/og/satori'
import { createSharpRenderer } from '@santi020k/og/sharp'
import sharp from 'sharp'

const root = new URL('../', import.meta.url)
const fontDirectory = '../figma-plugin/community/assets/source/fonts/'

// Reuse the static Inter exports used by the Figma listing renderer.
export const socialCardSources = [
  'scripts/social-card-renderer.mjs',
  'src/lib/social-cards.ts',
  'src/lib/social-image.ts',
  'public/logo.svg',
  '../../registry/figma-theme-tokens.json',
  '../../tokens/lumen.tokens.json',
  'src/assets/platforms/web.webp',
  'src/assets/og/home-desktop.webp',
  'src/assets/og/home-mobile.webp',
  ...['Regular', 'Semibold', 'Bold'].map(weight => `${fontDirectory}Inter-${weight}.ttf`)
]

const [regular, semibold, bold, logo, themeSource, tokenSource] = await Promise.all([
  ...['Regular', 'Semibold', 'Bold'].map(weight => readFile(new URL(`${fontDirectory}Inter-${weight}.ttf`, root))),
  readFile(new URL('public/logo.svg', root), 'utf8'),
  readFile(new URL('../../registry/figma-theme-tokens.json', root), 'utf8'),
  readFile(new URL('../../tokens/lumen.tokens.json', root), 'utf8')
])
const themes = JSON.parse(themeSource).modes
const readingThemes = JSON.parse(tokenSource).$extensions['com.santi020k.lumen'].readingThemes
const light = themes.Light
const color = role => `hsl(${light[role]})`
const dataUrl = (data, type) => `data:${type};base64,${Buffer.from(data).toString('base64')}`
const logoUrl = dataUrl(
  logo.replaceAll('var(--lumen-ink)', color('ink')).replaceAll('var(--lumen-ink-soft)', color('ink-soft')),
  'image/svg+xml'
)
// Keep the light behind the visual column, fading to a quiet canvas beneath the copy.
const backgroundUrl = dataUrl(
  `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <radialGradient id="halo" cx="84%" cy="40%" r="62%">
        <stop stop-color="${color('brand')}" stop-opacity=".22"/>
        <stop offset=".48" stop-color="${color('accent')}" stop-opacity=".08"/>
        <stop offset="1" stop-color="${color('canvas')}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="ribbon" x1="680" y1="0" x2="1160" y2="630" gradientUnits="userSpaceOnUse">
        <stop stop-color="${color('surface')}" stop-opacity=".9"/>
        <stop offset=".5" stop-color="${color('brand')}" stop-opacity=".06"/>
        <stop offset="1" stop-color="${color('accent')}" stop-opacity=".16"/>
      </linearGradient>
      <linearGradient id="fade" x1="500" y1="0" x2="870" y2="0" gradientUnits="userSpaceOnUse">
        <stop stop-color="white" stop-opacity="0"/>
        <stop offset="1" stop-color="white"/>
      </linearGradient>
      <mask id="visual-column"><rect width="1200" height="630" fill="url(#fade)"/></mask>
    </defs>
    <rect width="1200" height="630" fill="url(#halo)"/>
    <g mask="url(#visual-column)">
      <g transform="translate(1010 298) rotate(-28)">
        <ellipse rx="450" ry="290" fill="none" stroke="url(#ribbon)" stroke-width="112"/>
        <ellipse rx="507" ry="346" fill="none" stroke="${color('brand')}" stroke-opacity=".14" stroke-width="1"/>
        <ellipse rx="394" ry="234" fill="none" stroke="${color('surface')}" stroke-opacity=".9" stroke-width="2"/>
        <ellipse rx="377" ry="217" fill="none" stroke="${color('brand')}" stroke-opacity=".1" stroke-width="1"/>
      </g>
    </g>
  </svg>`,
  'image/svg+xml'
)

const imageCache = new Map()
const loadImage = source => {
  if (!imageCache.has(source)) {
    imageCache.set(
      source,
      sharp(fileURLToPath(new URL(source, root)))
        .png()
        .toBuffer()
        .then(data => dataUrl(data, 'image/png'))
    )
  }
  return imageCache.get(source)
}
const [webUrl, homeWebUrl, homeMobileUrl] = await Promise.all([
  loadImage('src/assets/platforms/web.webp'),
  loadImage('src/assets/og/home-desktop.webp'),
  loadImage('src/assets/og/home-mobile.webp')
])

// Attach image data after parsing so large captures never pass through the HTML parser.
const templateWithImages = (markup, sources, text) => {
  const template = html(markup)
  const attach = node => {
    if (typeof node === 'string') return text[node] ?? node
    if (!node || typeof node !== 'object' || !('props' in node)) return node
    if (Object.hasOwn(sources, node.props.src)) node.props.src = sources[node.props.src]
    const children = node.props.children
    node.props.children = Array.isArray(children) ? children.map(attach) : attach(children)
    return node
  }
  attach(template)
  return template
}

const themeSwatches = () =>
  [light, themes.Dark, readingThemes.paper.light, readingThemes.classic.light, readingThemes.signal.light]
    .map(
      theme => `<div style="display:flex;gap:4px;padding:7px;background:hsl(${theme.canvas});border:1px solid ${color('line')};border-radius:8px;">
    ${[theme.ink, theme.brand ?? theme['brand-solid'], theme['surface-muted']].map(value => `<div style="display:flex;width:13px;height:22px;border-radius:3px;background:hsl(${value});"></div>`).join('')}
  </div>`
    )
    .join('')

const homeVisual = () => `
  <div style="display:flex;position:relative;width:468px;height:400px;">
    <span style="position:absolute;left:-8px;top:0;font-size:13px;font-weight:600;letter-spacing:2px;color:${color('ink-muted')};">DESKTOP + MOBILE WEB</span>
    <div style="box-sizing:border-box;display:flex;position:absolute;left:-8px;top:27px;width:474px;flex-direction:column;padding:4px;border:1px solid ${color('line')};border-radius:14px;background:${color('surface')};box-shadow:0 16px 34px #24203d18;">
      <div style="box-sizing:border-box;display:flex;align-items:center;gap:4px;height:21px;padding-left:7px;">
        ${[0, 1, 2].map(() => `<div style="display:flex;width:4px;height:4px;border-radius:4px;background:${color('line')};"></div>`).join('')}
        <span style="font-size:7px;color:${color('ink-muted')};margin-left:9px;">Lumen workspace</span>
      </div>
      <img src="home-web" style="width:464px;height:351.06px;object-fit:contain;border-radius:9px;" />
    </div>
    <div style="display:flex;position:absolute;right:-4px;top:70px;padding:4px;border:1px solid ${color('ink-soft')};border-radius:22px;background:${color('ink')};box-shadow:0 16px 28px #17132230;">
      <img src="home-mobile" style="width:152px;height:328.94px;object-fit:contain;border-radius:17px;" />
    </div>
  </div>`

const productVisual = () => `
  <div style="display:flex;position:relative;width:468px;height:370px;">
    <div style="display:flex;position:absolute;left:0;top:10px;width:440px;flex-direction:column;">
      <span style="font-size:13px;font-weight:600;letter-spacing:2px;color:${color('ink-muted')};margin-bottom:12px;">WEB / LUMEN COMPONENTS</span>
      <img src="web" style="box-sizing:border-box;width:440px;height:277px;object-fit:contain;border-radius:12px;border:1px solid ${color('line')};" />
    </div>
    <div style="display:flex;position:absolute;left:0;bottom:0;gap:10px;">${themeSwatches()}</div>
  </div>`

const themeVisual = () => `<div style="display:flex;flex-direction:column;gap:14px;width:440px;">
  ${[
    ['Lumen', 'Inter', light],
    ['Luminous', 'Manrope', readingThemes.luminous.light],
    ['Signal', 'Bricolage Grotesque', readingThemes.signal.light],
    ['Classic', 'Montserrat', readingThemes.classic.light]
  ]
    .map(
      ([
        name,
        font,
        theme
      ]) => `<div style="display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border:1px solid hsl(${theme.line});border-radius:12px;background:hsl(${theme.canvas});color:hsl(${theme.ink});">
    <div style="display:flex;flex-direction:column;gap:4px;"><span style="font-size:23px;font-weight:600;">${name}</span><span style="font-size:15px;">${font}</span></div>
    <div style="display:flex;gap:7px;">${[theme.ink, theme.brand ?? theme['brand-solid'], theme['surface-muted']].map(value => `<div style="display:flex;width:32px;height:32px;border-radius:6px;background:hsl(${value});"></div>`).join('')}</div>
  </div>`
    )
    .join('')}
</div>`

const aiVisual =
  () => `<div style="box-sizing:border-box;display:flex;width:420px;flex-direction:column;padding:28px;border:1px solid ${color('line')};border-radius:12px;background:${color('surface')};">
  <span style="font-size:14px;font-weight:600;letter-spacing:2px;color:${color('brand')};">LUMEN / AGENT CONTEXT</span>
  <span style="font-size:29px;font-weight:600;letter-spacing:-1px;margin-top:22px;margin-bottom:20px;">Build with the system.</span>
  ${['Components & variants', 'Usage & composition', 'Keyboard & focus'].map((label, index) => `<div style="display:flex;align-items:center;gap:16px;padding:14px 0;border-top:1px solid ${color('line')};font-size:20px;"><span style="color:${color('brand')};">0${index + 1}</span><span>${label}</span></div>`).join('')}
  <div style="display:flex;gap:8px;margin-top:12px;font-size:15px;color:${color('ink-soft')};"><span>Agent skill</span><span>·</span><span>MCP catalog</span></div>
</div>`

const chartVisual =
  () => `<div style="box-sizing:border-box;display:flex;flex-direction:column;width:440px;padding:28px;border:1px solid ${color('line')};border-radius:12px;background:${color('surface')};">
  <div style="display:flex;justify-content:space-between;font-size:15px;color:${color('ink-muted')};"><span>Monthly activity</span><span>Illustrative data</span></div>
  <span style="font-size:44px;font-weight:600;letter-spacing:-2px;margin-top:16px;">42.8k</span>
  <div style="box-sizing:border-box;display:flex;align-items:flex-end;gap:18px;height:164px;border-bottom:1px solid ${color('line')};margin-top:16px;">
    ${[42, 67, 55, 81, 72, 100].map((height, index) => `<div style="box-sizing:border-box;display:flex;flex:1;height:${height}%;border-radius:6px 6px 0 0;background:${color(index === 5 ? 'brand' : 'brand-soft')};border:1px solid ${color(index === 5 ? 'brand' : 'line')};"></div>`).join('')}
  </div>
  <div style="display:flex;justify-content:space-between;font-size:14px;color:${color('ink-muted')};margin-top:14px;"><span>Jan</span><span>Jun</span></div>
</div>`

/** @typedef {ReturnType<typeof import('../src/lib/social-cards.ts').getSocialCardMetadata> & { image?: string }} SocialCardData */

/** @type {import('@santi020k/og/satori').SatoriRendererOptions<SocialCardData>} */
const rendererOptions = {
  satori: {
    fonts: [
      { name: 'Inter', data: regular, weight: 400 },
      { name: 'Inter', data: semibold, weight: 600 },
      { name: 'Inter', data: bold, weight: 700 }
    ]
  },
  sharp: { webp: { effort: 4, quality: 88 } },
  template: async data => {
    const home = data.visual === 'home'
    const image = data.image ? await loadImage(data.image) : undefined
    let visual = home ? homeVisual() : productVisual()
    if (image) {
      visual = `<div style="box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:440px;height:370px;background:${color('surface-muted')};border-radius:12px;padding:12px;"><img src="capture" style="width:416px;height:346px;object-fit:contain;" /></div>`
    } else if (data.visual === 'themes') {
      visual = themeVisual()
    } else if (data.visual === 'ai') {
      visual = aiVisual()
    } else if (data.visual === 'charts') {
      visual = chartVisual()
    }
    let titleSize = 60
    if (home) titleSize = 62
    else if (data.cardTitle.length > 72) titleSize = 43
    else if (data.cardTitle.length > 42) titleSize = 50
    return templateWithImages(
      `
      <div style="box-sizing:border-box;display:flex;flex-direction:column;position:relative;overflow:hidden;width:100%;height:100%;padding:32px 52px 28px;background:${color('canvas')};color:${color('ink')};font-family:Inter;">
        <img src="background" style="position:absolute;left:0;top:0;width:100%;height:100%;" />
        <div style="display:flex;position:relative;align-items:center;justify-content:space-between;height:72px;">
          <img src="logo" style="width:241px;height:72px;margin-left:-9px;" />
          <span style="font-size:16px;color:${color('ink-muted')};">lumen.santi020k.com</span>
        </div>
        <div style="display:flex;position:relative;flex:1;align-items:center;justify-content:space-between;gap:36px;padding-top:16px;padding-bottom:18px;">
          <div style="display:flex;flex-direction:column;width:592px;">
            <span style="font-size:14px;font-weight:600;letter-spacing:2px;color:${color('brand')};margin-bottom:22px;">card-badge</span>
            <div style="display:flex;flex-direction:column;font-size:${titleSize}px;line-height:1.07;font-weight:700;letter-spacing:-2.6px;">
              <span style="display:block;line-clamp:3;">card-title</span>
            </div>
            <span style="display:block;font-size:23px;line-height:1.45;color:${color('ink-soft')};margin-top:24px;line-clamp:4;">card-description</span>
            ${home ? `<div style="display:flex;gap:16px;font-size:16px;font-weight:600;margin-top:30px;color:${color('ink-soft')};"><span>Themes & fonts</span><span style="color:${color('line')};">/</span><span>AI & Figma</span><span style="color:${color('line')};">/</span><span>Open source</span></div>` : ''}
          </div>
          ${visual}
        </div>
        <div style="display:flex;position:relative;align-items:center;justify-content:space-between;border-top:1px solid ${color('line')};padding-top:22px;font-size:16px;">
          <span style="color:${color('ink-soft')};">card-footer</span>
          <span style="color:${color('ink-muted')};">by santi020k</span>
        </div>
      </div>`,
      {
        background: backgroundUrl,
        logo: logoUrl,
        web: webUrl,
        'home-web': homeWebUrl,
        'home-mobile': homeMobileUrl,
        ...(image ? { capture: image } : {})
      },
      {
        'card-badge': home ? 'ACCESSIBLE WEB & NATIVE UI' : data.badge.toUpperCase(),
        'card-title': data.cardTitle,
        'card-description': data.cardDescription,
        'card-footer': home
          ? 'Astro · React · Web Components · Dioxus · React Native · SwiftUI · Compose'
          : data.eyebrow
      }
    )
  }
}

// Keep the approved composition at 1200×630, then rasterize its vectors at the final resolution.
// Lossless encoding avoids compression artifacts around small UI labels and thin chart lines.
const standardCardRenderer = createSatoriRenderer(rendererOptions)
/** @type {import('@santi020k/og').OgRenderer<SocialCardData>} */
const homeCardRenderer = createSharpRenderer({
  webp: { lossless: true, effort: 4 },
  renderSvg: async (data, context) => {
    const svg = await standardCardRenderer(data, { ...context, format: 'svg', width: 1200, height: 630 })
    if (typeof svg !== 'string') throw new TypeError('Expected SVG from the social card layout renderer.')
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${context.width}" height="${context.height}" viewBox="0 0 1200 630">${svg}</svg>`
  }
})

/** @type {import('@santi020k/og').OgRenderer<SocialCardData>} */
export const socialCardRenderer = (data, context) =>
  data.visual === 'home' ? homeCardRenderer(data, context) : standardCardRenderer(data, context)
