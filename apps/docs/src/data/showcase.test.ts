import { fileURLToPath } from 'node:url'

import sharp from 'sharp'
import { describe, expect, test as it } from 'vitest'

import manifest from '../../../../docs/showcase-captures.json'

import { componentDocs } from './docs'
import { featuredShowcaseProjects, showcaseProjects } from './showcase'

describe('project showcase', () => {
  it('features the first four projects in the homepage gallery, each with both captures', () => {
    expect(featuredShowcaseProjects.map(project => project.id)).toEqual(['postlens', 'between', 'roadscore', 'website'])
    expect(featuredShowcaseProjects).toEqual(showcaseProjects.slice(0, 4))

    for (const project of featuredShowcaseProjects) {
      expect(project.desktop).toMatchObject({ width: 1440, height: 1000 })
      expect(project.mobile).toMatchObject({ width: 390, height: 844 })
    }
  })

  it('gives each project a unique anchor and a documented component', () => {
    expect(showcaseProjects.length).toBeGreaterThanOrEqual(3)
    expect(new Set(showcaseProjects.map(project => project.id)).size).toBe(showcaseProjects.length)

    const documented = componentDocs.map(doc => doc.name)

    for (const project of showcaseProjects) expect(documented).toContain(project.component)
  })

  it('matches desktop and mobile files to their recorded viewports and public links', async () => {
    const publicRoot = new URL('../../public/', import.meta.url)

    expect(manifest.captures).toHaveLength(showcaseProjects.length * 2)

    for (const project of showcaseProjects) {
      for (const { height, src, width } of [project.desktop, project.mobile]) {
        const capture = manifest.captures.find(entry => entry.image === src)
        expect(capture).toMatchObject({
          project: project.name,
          url: project.href,
          viewport: { height, width }
        })

        const file = fileURLToPath(new URL(src.slice(1), publicRoot))
        expect(await sharp(file).metadata()).toMatchObject({ format: 'webp', height, width })
      }
    }
  })
})
