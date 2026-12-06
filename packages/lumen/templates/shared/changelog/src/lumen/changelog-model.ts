export interface ChangelogRelease {
  version: string
  date: string
  notes: readonly { id: string; kind: 'added' | 'fixed' | 'breaking'; text: string }[]
}

export type ChangelogSnapshot =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; releases: readonly ChangelogRelease[] }

export interface ChangelogOptions {
  /** Unique within the document; prefixes stable release links. */
  id: string
  snapshot: ChangelogSnapshot
}

export const changelogKinds = {
  added: { label: 'Added', variant: 'success' },
  fixed: { label: 'Fixed', variant: 'secondary' },
  breaking: { label: 'Breaking', variant: 'destructive' }
} as const

const releaseTime = (value: string): number => {
  const time = Date.parse(value)

  return Number.isFinite(time) ? time : Number.NEGATIVE_INFINITY
}

/** Newest first without mutating application data; repeated versions have one stable heading. */
export const changelogReleases = (snapshot: ChangelogSnapshot): readonly ChangelogRelease[] => {
  if (snapshot.state !== 'ready') return []

  const unique = new Map<string, ChangelogRelease>()

  for (const release of snapshot.releases) {
    if (!unique.has(release.version)) unique.set(release.version, release)
  }

  return [...unique.values()].sort((left, right) => releaseTime(right.date) - releaseTime(left.date))
}

export const changelogAnchor = (id: string, version: string): string =>
  `${id}-v-${Array.from(version, character => character.codePointAt(0)?.toString(16) ?? '').join('-')}`

export const changelogDate = (value: string): { dateTime?: string; label: string } => {
  const instant = new Date(value)

  return Number.isFinite(instant.valueOf())
    ? {
        dateTime: instant.toISOString(),
        label: new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(instant)
      }
    : { label: 'Date unavailable' }
}
