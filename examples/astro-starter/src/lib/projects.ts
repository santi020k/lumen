import { getCollection, type render } from 'astro:content'

import { type ProjectData, projectSchema } from '../content.config'
import { sortProjects } from './project-order'

export { getNextProject } from './project-order'

type IsAny<Value> = 0 extends 1 & Value ? true : false

type RenderEntry = Parameters<typeof render>[0]

/** The entry `render()` accepts. As in `posts.ts`, a stand-in keeps `any` out before `astro sync` runs. */
type ProjectEntry = IsAny<RenderEntry> extends true ? { readonly collection: 'projects' } : RenderEntry

/** A published case study: its id, validated front matter, and the entry to `render()`. */
export interface Project {
  id: string
  data: ProjectData
  entry: ProjectEntry
}

const isProjectEntry = (value: unknown): value is ProjectEntry =>
  typeof value === 'object' && value !== null && Reflect.get(value, 'collection') === 'projects'

const toProject = (entry: unknown): Project => {
  if (!isProjectEntry(entry)) throw new TypeError('Expected an entry from the projects collection.')

  const id: unknown = Reflect.get(entry, 'id')

  if (typeof id !== 'string') throw new TypeError('Expected a project entry with an id.')

  const data = projectSchema.safeParse(Reflect.get(entry, 'data'))

  if (!data.success) throw new TypeError(`The front matter of project "${id}" is invalid: ${data.error.message}`)

  return { id, data: data.data, entry }
}

/** Published case studies in portfolio order. */
export const getPublishedProjects = async (): Promise<Project[]> => {
  const entries: unknown = await getCollection('projects')
  const list: readonly unknown[] = Array.isArray(entries) ? entries : []

  return sortProjects(list.map(toProject).filter(project => !project.data.draft))
}
