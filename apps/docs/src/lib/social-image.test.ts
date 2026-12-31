import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

import { getSocialImageUrl, getStarterSocialImage, socialImageSize } from './social-image'

const starterPages = fileURLToPath(new URL('../pages/starters/astro/', import.meta.url))

test('gives the starter demo the generated card URL with its 1200 × 630 size', () => {
  const site = 'https://lumen.santi020k.com/'

  expect(getStarterSocialImage('/starters/astro/blog/', site)).toEqual({
    socialImage: getSocialImageUrl('/starters/astro/blog/', site),
    socialImageHeight: 630,
    socialImageWidth: 1200
  })
  expect(socialImageSize).toEqual({ height: 630, width: 1200 })
})

test('every starter demo route passes the card size along with its custom image', () => {
  const routes = readdirSync(starterPages, { recursive: true, encoding: 'utf8' }).filter(file =>
    file.endsWith('.astro')
  )

  expect(routes.length).toBeGreaterThan(0)

  for (const route of routes) {
    const source = readFileSync(join(starterPages, route), 'utf8')

    expect(source).toContain('{...getStarterSocialImage(Astro.url.pathname, Astro.site)}')
    expect(source).not.toContain('socialImage={')
  }
})
