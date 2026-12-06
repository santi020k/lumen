import { type LumenBadgeProps, LumenTreeGrid, type LumenTreeGridRecord } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

type StatusTone = NonNullable<LumenBadgeProps['tone']>

const statusTones: Readonly<Record<string, StatusTone>> = {
  Building: 'warning',
  Locked: 'neutral',
  Ready: 'success'
}

// The web TreeGrid example: packages and apps with a status badge and bundle size per row.
const records: readonly LumenTreeGridRecord[] = [
  {
    node: { id: 'packages', label: 'packages' },
    cells: { size: { text: '164.8 kB' }, status: { text: '3 adapters' } }
  },
  {
    node: { id: 'astro', label: 'astro', parentId: 'packages' },
    cells: { size: { text: '64.2 kB' }, status: { text: 'Ready' } }
  },
  {
    node: { id: 'react', label: 'react', parentId: 'packages' },
    cells: { size: { text: '58.9 kB' }, status: { text: 'Ready' } }
  },
  {
    node: { id: 'elements', label: 'elements', parentId: 'packages' },
    cells: { size: { text: '41.7 kB' }, status: { text: 'Building' } }
  },
  { node: { id: 'apps', label: 'apps' }, cells: { size: { text: '1.2 MB' }, status: { text: '2 apps' } } },
  {
    node: { id: 'docs', label: 'docs', parentId: 'apps' },
    cells: { size: { text: '880 kB' }, status: { text: 'Ready' } }
  },
  {
    node: { id: 'playground', label: 'playground', parentId: 'apps' },
    cells: { size: { text: '320 kB' }, status: { text: 'Ready' } }
  },
  {
    node: { id: 'archive', label: 'archive', disabled: true },
    cells: { size: { text: '12 kB' }, status: { text: 'Locked' } }
  },
  { node: { id: 'legacy', label: 'legacy', parentId: 'archive' }, cells: {} }
]

export const TreeGridParityExample = (): ReactElement => {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['packages', 'unknown-host-id']))
  const [disabled, setDisabled] = useState(false)
  const [loading, setLoading] = useState(false)
  const [empty, setEmpty] = useState(false)

  return (
    <View style={{ gap: 16 }}>
      <LumenTreeGrid
        label="Workspace packages"
        treeColumnLabel="Package"
        columns={[
          { key: 'status', label: 'Status' },
          { key: 'size', label: 'Bundle size' }
        ]}
        records={empty ? [] : records}
        expandedIds={expanded}
        onExpandedChange={setExpanded}
        disabled={disabled}
        loading={loading}
        badgeTone={(column, cell) => (column.key === 'status' ? statusTones[cell.text] : undefined)}
      />
      <DemoReadout text={`Host expansion IDs: ${expanded.size}`} />
      <DemoControls>
        <DemoCheckbox label="Disabled" checked={disabled} onCheckedChange={setDisabled} />
        <DemoCheckbox label="Loading" checked={loading} onCheckedChange={setLoading} />
        <DemoCheckbox label="Empty" checked={empty} onCheckedChange={setEmpty} />
      </DemoControls>
    </View>
  )
}
