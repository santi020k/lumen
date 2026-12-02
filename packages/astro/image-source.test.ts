import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

import { isLumenImageUntransformed } from './internal/image-source'

const packageRoot = new URL('.', import.meta.url)
const readComponent = (name: string): Promise<string> =>
  readFile(new URL(`./components/${name}.astro`, packageRoot), 'utf8')

describe('isLumenImageUntransformed', () => {
  it('treats a public file that Astro returns unchanged as served as-is', () => {
    expect(isLumenImageUntransformed('/demo-media/lake.webp', { src: '/demo-media/lake.webp' })).toBe(true)
  })

  it('treats a remote URL outside image.domains as served as-is', () => {
    const source = 'https://cdn.example.com/photos/lake.jpg?w=1200'

    expect(isLumenImageUntransformed(source, { src: source })).toBe(true)
  })

  it('treats a URL that Astro rewrote to its image endpoint as transformed', () => {
    const source = 'https://images.example.com/lake.jpg'

    expect(
      isLumenImageUntransformed(source, { src: `/_image?href=${encodeURIComponent(source)}&w=352&h=440&f=webp` })
    ).toBe(false)
  })

  it('treats a built asset path as transformed', () => {
    expect(isLumenImageUntransformed('https://images.example.com/lake.jpg', { src: '/_astro/lake.Bx12.webp' })).toBe(
      false
    )
  })
})

describe('string image sources in media components', () => {
  it('renders an untransformed AnimatedPortrait source as a plain image', async () => {
    const component = await readComponent('AnimatedPortrait')

    expect(component).toMatch(/getImage\(\{\s*src: stringSource,\s*width: 352,\s*height: 440\s*\}\)/u)
    expect(component).toMatch(/isLumenImageUntransformed\(\s*stringSource/u)
    expect(component).toMatch(/servesSourceAsIs \?\s*\(\s*<img/u)
  })

  it('accepts a CoverImage string source only with its intrinsic size', async () => {
    const component = await readComponent('CoverImage')

    expect(component).toContain('image: ImageMetadata | string')
    expect(component).toContain('imageWidth?: number')
    expect(component).toContain('imageHeight?: number')
    expect(component).toContain('CoverImage needs imageWidth and imageHeight')
    expect(component).toMatch(/isLumenImageUntransformed\(\s*stringSource/u)
    expect(component).toMatch(/servesSourceAsIs \?\s*\(\s*<img/u)
  })
})
