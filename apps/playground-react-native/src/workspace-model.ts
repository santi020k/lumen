export interface WorkspaceRecord {
  id: string
  name: string
  note: string
}

export const workspaceRecords: WorkspaceRecord[] = Array.from({ length: 200 }, (_, index) => ({
  id: String(index + 1),
  name: `Lumen ${String(index + 1).padStart(3, '0')}`,
  note: ''
}))

export const filterWorkspaceRecords = (records: readonly WorkspaceRecord[], query: string): WorkspaceRecord[] => {
  const normalized = query.trim().toLocaleLowerCase()

  return records.filter(record => record.name.toLocaleLowerCase().includes(normalized))
}

const workspaceLanguageNames = { en: 'English', es: 'Español' } as const

/** The current demo options in one line, so settings kept behind a sheet stay visible at a glance. */
export const getWorkspaceSettingsSummary = ({
  direction,
  locale,
  stateLabel
}: {
  direction: 'ltr' | 'rtl'
  locale: 'en' | 'es'
  stateLabel: string
}): string => `${stateLabel} · ${workspaceLanguageNames[locale]} · ${direction.toUpperCase()}`

/** Fill a `{count}` placeholder with a locale-grouped number. */
export const formatWorkspaceCount = (template: string, count: number, locale: 'en' | 'es'): string =>
  template.split('{count}').join(count.toLocaleString(locale === 'es' ? 'es-ES' : 'en-US'))

export const updateWorkspaceRecord = (
  records: readonly WorkspaceRecord[],
  updated: WorkspaceRecord
): WorkspaceRecord[] => records.map(record => (record.id === updated.id ? updated : record))
