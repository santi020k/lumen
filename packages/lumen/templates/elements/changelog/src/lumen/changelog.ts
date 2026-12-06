import { bindChangelogRequests, createChangelogLink, restoreChangelogRequestFocus } from './changelog-events.js'
import {
  type ChangelogOptions,
  changelogAnchor,
  changelogDate,
  changelogKinds,
  changelogReleases
} from './changelog-model.js'
import './changelog.css'

const node = (document: Document, tag: string, text?: string, attributes: Record<string, string> = {}): HTMLElement => {
  const element = document.createElement(tag)

  if (text !== undefined) element.textContent = text

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  return element
}

/** Register Elements once in the host. The host supplies releases and handles retry requests. */
export const renderChangelog = (root: HTMLElement, { id, snapshot }: ChangelogOptions): void => {
  const document = root.ownerDocument
  const active = document.activeElement
  const previousFocus = active instanceof HTMLElement && root.contains(active) ? active : null
  const section = node(document, 'section', undefined, {
    id,
    class: 'lumen-changelog',
    'aria-labelledby': `${id}-title`,
    'aria-busy': String(snapshot.state === 'loading'),
    'data-lumen-changelog-recipe': ''
  })
  const title = node(document, 'lumen-section-header', undefined, {
    id: `${id}-title`,
    heading: 'What’s new',
    tabindex: '-1'
  })
  const stack = node(document, 'lumen-stack', undefined, { gap: 'group' })
  const releases = changelogReleases(snapshot)

  stack.append(title)

  if (snapshot.state === 'loading') stack.append(node(document, 'p', 'Loading releases…', { role: 'status' }))

  if (snapshot.state === 'error') {
    const error = node(document, 'lumen-alert', undefined, { role: 'alert' })
    const retry = node(document, 'lumen-button', 'Try again', { variant: 'outline', 'data-changelog-retry': '' })
    error.append(node(document, 'p', snapshot.message), retry)
    stack.append(error)
  }

  if (snapshot.state === 'ready' && releases.length === 0) {
    stack.append(node(document, 'lumen-empty', 'No releases published yet.', { variant: 'compact' }))
  }

  if (releases.length > 0) {
    const timeline = node(document, 'lumen-timeline', undefined, { 'aria-label': 'Release history' })

    for (const [index, release] of releases.entries()) {
      const anchor = changelogAnchor(id, release.version)
      const date = changelogDate(release.date)
      const item = node(document, 'li', undefined, { 'aria-labelledby': anchor })
      const content = node(document, 'lumen-stack', undefined, { gap: 'sm' })
      const headingRow = node(document, 'lumen-stack', undefined, {
        direction: 'horizontal',
        align: 'center',
        gap: 'sm',
        wrap: ''
      })
      const heading = node(document, 'h3', undefined, { id: anchor })
      const dateWrapper = node(document, 'lumen-formatted-date')
      const list = node(document, 'ul', undefined, { class: 'lumen-changelog__notes' })

      heading.append(createChangelogLink(document, `Version ${release.version}`, `#${anchor}`))
      headingRow.append(heading)

      if (index === 0) headingRow.append(node(document, 'lumen-badge', 'Latest', { variant: 'outline' }))

      dateWrapper.append(node(document, 'time', date.label, date.dateTime ? { datetime: date.dateTime } : {}))

      for (const note of release.notes) {
        const entry = node(document, 'li')

        entry.append(
          node(document, 'lumen-badge', changelogKinds[note.kind].label, {
            variant: changelogKinds[note.kind].variant
          }),
          document.createTextNode(` ${note.text}`)
        )
        list.append(entry)
      }

      content.append(headingRow, dateWrapper, list)
      item.append(content)
      timeline.append(item)
    }

    stack.append(timeline)
  }

  section.append(stack)
  root.replaceChildren(section)
  bindChangelogRequests(section)

  const replacement = previousFocus?.hasAttribute('data-changelog-retry')
    ? section.querySelector<HTMLElement>('[data-changelog-retry]')
    : undefined

  restoreChangelogRequestFocus(previousFocus, replacement ?? title)
}
