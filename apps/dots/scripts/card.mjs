import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { createSatoriRenderer } from '@santi020k/og/satori'
import sharp from 'sharp'

import { componentArt } from './component-art.mjs'

const asset = path => new URL(path, import.meta.url)
const font = weight => readFile(asset(`../../figma-plugin/community/assets/source/fonts/Inter-${weight}.ttf`))
const png = async (path, size) =>
  `data:image/png;base64,${(
    await sharp(fileURLToPath(asset(path)))
      .resize(size)
      .png()
      .toBuffer()
  ).toString('base64')}`
const [regular, bold, portrait, mark] = await Promise.all([
  font('Regular'),
  font('Bold'),
  png('../src/assets/afterglow.png', 630),
  png('../public/mark.svg', 96)
])

// Keep page text as literal children, including punctuation and component names.
const box = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } })
const image = (src, size) => ({ type: 'img', props: { src, width: size, height: size } })

export const renderer = createSatoriRenderer({
  satori: {
    fonts: [
      { name: 'Inter', data: regular, weight: 400 },
      { name: 'Inter', data: bold, weight: 700 }
    ]
  },
  sharp: { webp: { quality: 92 } },
  template: async ({ title, pathname, description }) => {
    const heading = pathname === '/' ? 'Interactive dot art for the web' : title.replace(/ · Lumen Dots$/u, '')
    const component = pathname.startsWith('/docs/components/')
      ? pathname.slice('/docs/components/dot-'.length)
      : undefined
    const section = component ? 'Component guide' : 'dots.santi020k.com'
    return box({ width: '100%', height: '100%', background: '#080809', color: '#fff', alignItems: 'center' }, [
      box({ width: 550, height: 514, marginLeft: 54, flexDirection: 'column', justifyContent: 'space-between' }, [
        box({ alignItems: 'center', gap: 18, fontSize: 32, fontWeight: 700, letterSpacing: -1 }, [
          image(mark, 42),
          'Lumen Dots'
        ]),
        box({ flexDirection: 'column', gap: 24 }, [
          box(
            { fontSize: heading.length > 16 ? 50 : 62, fontWeight: 700, letterSpacing: -2, lineHeight: 1.08 },
            heading
          ),
          box({ fontSize: 25, lineHeight: 1.35, color: '#c9c8d3' }, description)
        ]),
        box({ color: '#ff835f', fontSize: 23 }, section)
      ]),
      component
        ? box({ position: 'absolute', right: 24, top: 45 }, [image(await componentArt(component), 540)])
        : box({ position: 'absolute', right: -50, top: 0 }, [image(portrait, 630)])
    ])
  }
})
