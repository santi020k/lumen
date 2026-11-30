import { readFile } from 'node:fs/promises'

import { describe, expect, test } from 'vitest'

const read = (name: string): Promise<string> => readFile(new URL(`./components/${name}.astro`, import.meta.url), 'utf8')

describe('Testimonial', () => {
  test('renders the job title from authorRole and forwards an ARIA role to the figure', async () => {
    const component = await read('Testimonial')

    expect(component).toContain('interface Props extends Omit<HTMLAttributes<\'figure\'>, \'lang\'> {')
    expect(component).toContain('  authorRole?: string')
    expect(component).not.toMatch(/^\s+role\??: string$/mu)
    expect(component).toContain('{authorRole && <span class="ui-testimonial__role">{authorRole}</span>}')
    expect(component).not.toContain('{role}')
    expect(component).toContain('{...passthrough}>')
  })

  test('maps group items through authorRole without leaking a role prop', async () => {
    const component = await read('TestimonialGroup')

    expect(component).toContain('  authorRole?: string')
    expect(component).toContain('authorRole={item.authorRole}')
    expect(component).not.toContain('role={item.role}')
  })
})
