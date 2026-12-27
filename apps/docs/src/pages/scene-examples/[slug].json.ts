import type { APIRoute, GetStaticPaths } from 'astro'
import templateSource from '../../components/playground/SceneExamples.astro?raw'
import { componentDocs } from '../../data/docs'
import { getExampleSource } from '../../lib/examples'
import { playgroundTargets } from '../../lib/playground-targets'
import { toSlug } from '../../lib/routes'
import { buildSnippets } from '../../lib/snippets'

export const getStaticPaths: GetStaticPaths = () =>
  componentDocs.map(({ name }) => ({ params: { slug: toSlug(name) }, props: { name } }))

// The starter scenes use smaller examples than the component reference pages.
const sourceFor = (name: string) => {
  const marker = `<template data-example="${toSlug(name)}">`
  const start = templateSource.indexOf(marker)
  if (start < 0) return getExampleSource(name)
  const body = templateSource.slice(start + marker.length, templateSource.indexOf('</template>', start)).trim()
  const imports = Array.from(new Set(Array.from(body.matchAll(/<([A-Z][A-Za-z0-9]*)/gu), match => match[1])))
  return `---\nimport { ${imports.join(', ')} } from '@santi020k/lumen-astro'\n---\n\n${body}\n`
}

export const GET: APIRoute = ({ props }) => {
  const name: unknown = props.name
  if (typeof name !== 'string') throw new Error('Missing component name')
  return Response.json(
    [...buildSnippets(name, sourceFor(name)), ...playgroundTargets(name)].map(({ label, code }) => ({ label, code }))
  )
}
