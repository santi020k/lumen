import { expect, test } from 'vitest'

import { Anchor } from './entries/anchor.js'
import { Button } from './entries/button.js'
import { Card } from './entries/card.js'
import { Dialog } from './entries/dialog.js'
import { Input } from './entries/input.js'
import { ScrollProgress } from './entries/scroll-progress.js'
import { SearchField } from './entries/search-field.js'
import * as catalog from './index.js'
import * as server from './server.js'

test('selective editorial components preserve the full entry identities', () => {
  expect(catalog.Button).toBe(Button)
  expect(catalog.SearchField).toBe(SearchField)
  expect(catalog.Dialog).toBe(Dialog)
  expect(catalog.Anchor).toBe(Anchor)
  expect(catalog.ScrollProgress).toBe(ScrollProgress)
})

test('selective Card and Input are the catalog and server components', () => {
  expect(catalog.Card).toBe(Card)
  expect(server.Card).toBe(Card)
  expect(catalog.Input).toBe(Input)
  expect(server.Input).toBe(Input)
})
