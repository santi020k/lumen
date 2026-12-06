import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { addLumenRegistryItem } from './installer.js'

test.each(['records-workbench', 'ai-workbench', 'collection-movement'])(
  'installs runnable %s React source',
  async name => {
    const directory = await mkdtemp(join(tmpdir(), 'lumen-workbench-'))
    try {
      const result = await addLumenRegistryItem(name, { cwd: directory, target: 'react' })
      const path = `src/lumen/${name}.tsx`
      expect(result.files).toContain(path)
      expect(await readFile(join(directory, path), 'utf8')).toContain('Demo')
      const additional =
        name === 'ai-workbench' ? ['src/lumen/conversation.ts', 'src/lumen/conversation-attachments.tsx'] : []
      expect(result.files).toEqual(expect.arrayContaining(additional))
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  }
)
