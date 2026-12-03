'use client'

import {
  Alert,
  Badge,
  Button,
  Empty,
  FormattedDate,
  Link,
  SectionHeader,
  Spinner,
  Stack,
  Timeline,
  TimelineItem
} from '@santi020k/lumen-react'
import { useLayoutEffect, useRef } from 'react'

import { restoreChangelogRequestFocus } from './changelog-events.js'

import {
  type ChangelogOptions,
  changelogAnchor,
  changelogDate,
  changelogKinds,
  changelogReleases
} from './changelog-model.js'
import './changelog.css'

export interface ChangelogProps extends ChangelogOptions {
  onRetry: () => void
}

/** Release content and retry requests belong to the application. */
export const Changelog = ({ id, snapshot, onRetry }: ChangelogProps) => {
  const rootRef = useRef<HTMLElement>(null)
  const focusedRequest = useRef<HTMLButtonElement | null>(null)

  useLayoutEffect(() => {
    const previous = focusedRequest.current

    if (!previous || (previous.isConnected && !previous.disabled)) return

    restoreChangelogRequestFocus(previous, rootRef.current)
    focusedRequest.current = null
  })

  const releases = changelogReleases(snapshot)

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      className="lumen-changelog"
      id={id}
      aria-labelledby={`${id}-title`}
      aria-busy={snapshot.state === 'loading'}
    >
      <Stack gap="group">
        <SectionHeader id={`${id}-title`} title="What’s new" />
        {snapshot.state === 'loading' && (
          <Stack direction="horizontal" gap="sm" role="status">
            <Spinner aria-hidden="true" />
            <span>Loading releases…</span>
          </Stack>
        )}
        {snapshot.state === 'error' && (
          <Alert role="alert">
            <p>{snapshot.message}</p>
            <Button
              variant="outline"
              onClick={event => {
                focusedRequest.current =
                  event.currentTarget.ownerDocument.activeElement === event.currentTarget ? event.currentTarget : null
                onRetry()
              }}
            >
              Try again
            </Button>
          </Alert>
        )}
        {snapshot.state === 'ready' && releases.length === 0 && (
          <Empty variant="compact">
            <p>No releases published yet.</p>
          </Empty>
        )}
        {releases.length > 0 && (
          <Timeline aria-label="Release history">
            {releases.map((release, index) => {
              const anchor = changelogAnchor(id, release.version)
              const date = changelogDate(release.date)

              return (
                <TimelineItem key={release.version} aria-labelledby={anchor}>
                  <Stack gap="sm">
                    <Stack direction="horizontal" align="center" gap="sm" wrap>
                      <h3 id={anchor}>
                        <Link href={`#${anchor}`}>Version {release.version}</Link>
                      </h3>
                      {index === 0 && <Badge variant="outline">Latest</Badge>}
                    </Stack>
                    <FormattedDate dateTime={date.dateTime}>{date.label}</FormattedDate>
                    <ul className="lumen-changelog__notes">
                      {release.notes.map(note => (
                        <li key={note.id}>
                          <Badge variant={changelogKinds[note.kind].variant}>{changelogKinds[note.kind].label}</Badge>{' '}
                          {note.text}
                        </li>
                      ))}
                    </ul>
                  </Stack>
                </TimelineItem>
              )
            })}
          </Timeline>
        )}
      </Stack>
    </section>
  )
}
