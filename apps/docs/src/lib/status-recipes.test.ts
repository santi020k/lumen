import { readFileSync } from 'node:fs'

import { describe, expect, test as it } from 'vitest'

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8')

const astroExports = new Set(
  [...read('../../../../packages/astro/index.ts').matchAll(/export \{ default as (\w+) \}/gu)].map(match => match[1])
)

const recipes = ['ChangelogList', 'NotificationBell'] as const

const importedComponents = (source: string): string[] => {
  const block = /import \{([^}]+)\} from '@santi020k\/lumen-astro'/u.exec(source)?.[1] ?? ''

  return block
    .split(',')
    .map(name => name.trim())
    .filter(Boolean)
}

describe('changelog and notification recipes', () => {
  it.each(recipes)('%s composes only public Astro components', name => {
    const source = read(`../examples/recipes/${name}.astro`)
    const components = importedComponents(source)

    expect(components.length).toBeGreaterThan(0)

    expect(components.filter(component => !astroExports.has(component))).toEqual([])

    expect(source).not.toMatch(/class="ui-/u)
  })

  it('the docs page renders both recipes with their copyable source', () => {
    const page = read('../pages/docs/web/changelog-and-notifications.astro')

    for (const name of recipes) {
      expect(page).toContain(`import ${name} from '../../../examples/recipes/${name}.astro'`)
      expect(page).toContain(`../../../examples/recipes/${name}.astro?raw'`)
      expect(page).toContain(`<${name} />`)
    }
  })

  it('the changelog links each version heading to itself and keeps a machine-readable date', () => {
    const source = read('../examples/recipes/ChangelogList.astro')

    expect(source).toContain('<h3 id={anchor(release.version)}>')
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the assertion matches template-literal syntax in the recipe source.
    expect(source).toContain('<Link href={`#${anchor(release.version)}`}>')
    expect(source).toContain('<FormattedDate datetime={release.date}>')
    expect(source).toContain("timeZone: 'UTC'")
    expect(source).toContain('{index === 0 && <Badge variant="outline">Latest</Badge>}')
  })

  it('the notification bell names the unread count once and announces updates politely', () => {
    const source = read('../examples/recipes/NotificationBell.astro')

    // biome-ignore lint/suspicious/noTemplateCurlyInString: the assertion matches template-literal syntax in the recipe source.
    expect(source).toContain('`Notifications, ${unreadCount} unread`')
    expect(source).toContain('aria-label={triggerLabel}')
    expect(source).toContain('aria-haspopup="dialog"')
    expect(source).toMatch(/<FloatingBadge aria-hidden="true"/u)
    expect(source).toContain("unreadCount > 9 ? '9+'")
    expect(source).toContain('role="dialog"')
    expect(source).toContain('<VisuallyHidden aria-live="polite"')
    expect(source).toContain('See all notifications')
  })
})
