import { describe, expect, test as it } from 'vitest'

import {
  filterWorkspaceRecords,
  formatWorkspaceCount,
  getWorkspaceSettingsSummary,
  updateWorkspaceRecord,
  workspaceRecords
} from './workspace-model'

describe('workspace workflow', () => {
  it('summarizes the demo settings kept behind the settings sheet', () => {
    expect(getWorkspaceSettingsSummary({ direction: 'ltr', locale: 'en', stateLabel: 'Ready' })).toBe(
      'Ready · English · LTR'
    )
    expect(getWorkspaceSettingsSummary({ direction: 'rtl', locale: 'es', stateLabel: 'Vacío' })).toBe(
      'Vacío · Español · RTL'
    )
  })

  it('fills the record count into localized copy', () => {
    expect(formatWorkspaceCount('{count} records', 200, 'en')).toBe('200 records')
    expect(formatWorkspaceCount('{count} registros', 0, 'es')).toBe('0 registros')
    expect(formatWorkspaceCount('No count', 3, 'en')).toBe('No count')
  })

  it('searches the complete collection and preserves source order', () => {
    expect(filterWorkspaceRecords(workspaceRecords, ' lumen 200 ')).toEqual([workspaceRecords[199]])
    expect(filterWorkspaceRecords(workspaceRecords, 'missing')).toEqual([])
    expect(filterWorkspaceRecords(workspaceRecords, '')).toHaveLength(200)
  })

  it('saves only the selected record without modifying the original collection', () => {
    const updated = { id: '1', name: 'Updated', note: 'Saved note' }
    const result = updateWorkspaceRecord(workspaceRecords, updated)

    expect(result[0]).toEqual(updated)
    expect(result[1]).toBe(workspaceRecords[1])
    expect(workspaceRecords[0]?.name).toBe('Lumen 001')
    expect(updateWorkspaceRecord(workspaceRecords, { ...updated, id: 'missing' })).toEqual(workspaceRecords)
  })
})
