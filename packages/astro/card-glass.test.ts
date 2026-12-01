import { readFile } from 'node:fs/promises'

import { describe, expect, test } from 'vitest'

const packageRoot = new URL('.', import.meta.url)

describe('Card glass contract', () => {
  test('uses the glass prop and no longer accepts variant="glass"', async () => {
    const card = await readFile(new URL('./components/Card.astro', packageRoot), 'utf8')

    expect(card).toContain('glass?: boolean | \'subtle\' | \'strong\'')
    expect(card).toContain('variant?: \'default\' | \'interactive\' | \'muted\' | \'unstyled\'')
    expect(card).toContain('glass && \'ui-card--glass\'')
    expect(card).toContain('glass === \'subtle\' && \'ui-glass-subtle\'')
    expect(card).toContain('glass === \'strong\' && \'ui-glass-strong\'')
    expect(card).not.toContain('variant === \'glass\'')
  })

  test('keeps the Stat glass variant, which is separate API', async () => {
    const stat = await readFile(new URL('./components/Stat.astro', packageRoot), 'utf8')

    expect(stat).toContain('\'glass\'')
  })
})
