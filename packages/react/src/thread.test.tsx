import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

import { Thread } from './thread.js'

test('a Thread renders a decorative hook and leaves the source and target intact', () => {
  const markup = renderToStaticMarkup(
    <Thread className="activity" from="save" to="saved" variant="glow" motion="flow" />
  )
  expect(markup).toContain('class="ui-thread activity"')
  expect(markup).toContain('data-slot="thread"')
  expect(markup).toContain('data-from="save"')
  expect(markup).toContain('data-to="saved"')
  expect(markup).toContain('data-variant="glow"')
  expect(markup).toContain('data-motion="flow"')
  expect(markup).toContain('aria-hidden="true"')
  expect(markup).not.toContain('data-ui-thread')
})
