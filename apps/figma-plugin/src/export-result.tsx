import { Badge, Button, Card, CodeTabs, Field, Label, ScrollArea, Select, Stack } from '@santi020k/lumen-react'
import {
  ArrowLeft,
  ArrowRight,
  CodeXml,
  FileArchive,
  Icon,
  ListChecks,
  LocateFixed
} from '@santi020k/lumen-react/icons'
import { type Ref, useState } from 'react'

import { exportArchive } from './archive.js'
import type { Finding, PluginResult } from './model.js'
import { platforms } from './targets.js'

const setupTab = (result: PluginResult) => {
  const webModule = result.target === 'react' || result.target === 'elements'

  if (webModule) return { value: 'layout', label: 'Install', code: result.layout, language: 'javascript' }

  return {
    value: 'layout',
    label: result.target === 'astro' ? 'Layout' : 'Install',
    code: result.layout,
    language: result.target === 'astro' ? 'html' : 'text'
  }
}

const download = (contents: string | Blob, name: string) => {
  const url = URL.createObjectURL(
    typeof contents === 'string' ? new Blob([contents], { type: 'text/plain;charset=utf-8' }) : contents
  )
  const anchor = document.createElement('a')

  anchor.href = url

  anchor.download = name

  anchor.click()

  URL.revokeObjectURL(url)
}

interface StepProps {
  headingRef: Ref<HTMLHeadingElement>
  result: PluginResult
  onBack: () => void
}

const filters = {
  all: 'All notes',
  unsupported: 'Unsupported',
  review: 'Needs review',
  inferred: 'Inferred',
  deprecated: 'Deprecated',
  verified: 'Matched'
} as const

const findingTones = {
  unsupported: 'destructive',
  review: 'warning',
  inferred: 'info',
  verified: 'success',
  deprecated: 'warning'
} as const

type ReviewFilter = keyof typeof filters

const reviewFilters = ['all', 'review', 'unsupported', 'inferred', 'deprecated', 'verified'] as const
const category = (finding: Finding) => (finding.deprecated ? 'deprecated' : finding.status)

const summarize = (findings: Finding[]) => {
  const counts = { verified: 0, review: 0, inferred: 0, unsupported: 0, deprecated: 0, all: 0 }
  for (const finding of findings) {
    const kind = category(finding)
    counts[kind]++
    if (kind !== 'verified') counts.all++
  }
  return counts
}

interface ReviewProps extends StepProps {
  onNext: () => void
  locate: ((nodeId: string) => void) | undefined
}

export const DesignReview = ({ headingRef, result, onBack, onNext, locate }: ReviewProps) => {
  const [filter, setFilter] = useState<ReviewFilter>('all')
  const counts = summarize(result.findings)
  const visible = result.findings.filter(finding =>
    filter === 'all' ? category(finding) !== 'verified' : category(finding) === filter
  )
  const options = reviewFilters.map(value => ({
    value,
    label: `${filters[value]} (${counts[value]})`
  }))

  return (
    <Card aria-labelledby="findings-title" as="section" className="result-card" variant="unstyled">
      <div className="section-heading">
        <h2 id="findings-title" ref={headingRef} tabIndex={-1}>
          <Icon icon={ListChecks} />
          Design review
        </h2>
        <Badge variant={counts.verified > 0 ? 'success' : 'outline'}>{counts.verified} verified</Badge>
      </div>
      <p className="review-intro">
        Lumen {result.lumenVersion} · {counts.all} {counts.all === 1 ? 'item to review' : 'items to review'}
      </p>
      <dl className="health" aria-label="Design health">
        {(['verified', 'inferred', 'unsupported', 'deprecated'] as const).map(kind => (
          <div key={kind} data-kind={kind}>
            <dt>{filters[kind]}</dt>
            <dd>{counts[kind]}</dd>
          </div>
        ))}
      </dl>
      <p className="health-note">Verified matches confirm component identity only.</p>
      {counts.all > 0 && (
        <Field className="review-filter">
          <Label htmlFor="finding-filter" id="finding-filter-label">
            Show findings
          </Label>
          <Select
            aria-labelledby="finding-filter-label"
            id="finding-filter"
            onValueChange={value => {
              const next = reviewFilters.find(kind => kind === value)
              if (next) setFilter(next)
            }}
            options={options}
            value={filter}
          />
        </Field>
      )}
      {counts.all === 0 && <p className="review-intro">No additional review notes for this selection.</p>}
      {counts.all > 0 && (
        <ScrollArea aria-label="Items to review" className="findings-scroll" key={filter} role="region" tabIndex={0}>
          <ul className="findings">
            {visible.map(finding => (
              <li data-status={finding.status} key={`${finding.nodeId}-${finding.message}`}>
                <div className="finding-title">
                  {locate ? (
                    <Button
                      aria-label={`${finding.name} · Locate in Figma`}
                      className="locate-layer"
                      onClick={() => {
                        locate(finding.nodeId)
                      }}
                      size="sm"
                      title="Locate in Figma"
                      variant="ghost"
                    >
                      <Icon icon={LocateFixed} size="sm" />
                      {finding.name}
                    </Button>
                  ) : (
                    <strong>{finding.name}</strong>
                  )}
                  <Badge variant={findingTones[category(finding)]}>{filters[category(finding)]}</Badge>
                </div>
                <span>{finding.message}</span>
              </li>
            ))}
          </ul>
          {visible.length === 0 && (
            <p className="review-intro">{`No ${filters[filter].toLowerCase()} findings in this selection.`}</p>
          )}
        </ScrollArea>
      )}
      {!result.code && (
        <p className="review-intro">
          No starter is available for this selection. You can still export the setup and AI handoff.
        </p>
      )}
      <div className="step-actions">
        <Button onClick={onBack} variant="ghost">
          <Icon icon={ArrowLeft} />
          Back to setup
        </Button>
        <Button onClick={onNext}>
          Open handoff
          <Icon icon={ArrowRight} />
        </Button>
      </div>
    </Card>
  )
}

export const ProjectHandoff = ({ headingRef, result, onBack }: StepProps) => {
  const output = platforms[result.target]
  const counts = summarize(result.findings)
  const starterFile = `LumenSelection.${output.extension}`
  const handoffFile = 'lumen-figma-handoff.md'
  const marker = '## Untrusted design context (JSON)'
  const offset = result.handoff.lastIndexOf(marker)
  const data = offset < 0 ? '' : result.handoff.slice(offset + marker.length).trim()
  let setupFile = 'lumen-install.txt'

  if (result.target === 'react' || result.target === 'elements') setupFile = 'lumen-setup.js'

  if (result.target === 'astro') setupFile = 'LumenLayout.astro'

  return (
    <Card aria-labelledby="handoff-title" as="section" className="result-card" variant="unstyled">
      <div className="section-heading">
        <h2 id="handoff-title" ref={headingRef} tabIndex={-1}>
          <Icon icon={CodeXml} />
          Project handoff
        </h2>
        <Button onClick={onBack} size="sm" variant="ghost">
          <Icon icon={ArrowLeft} size="sm" />
          Back to review
        </Button>
      </div>
      <p className="review-intro">
        <strong>
          {counts.all} {counts.all === 1 ? 'note' : 'notes'} · {counts.unsupported} unsupported
        </strong>
        <br />
        The AI handoff includes layer names, text, properties and findings. Review before sharing.
      </p>
      <CodeTabs
        ariaLabel="Conversion output"
        className="conversion-code"
        items={[
          ...(result.code
            ? [{ value: 'starter', label: 'Starter', code: result.code, language: output.language }]
            : []),
          { value: 'handoff', label: 'AI handoff', code: result.handoff, language: 'text' },
          setupTab(result),
          ...(data ? [{ value: 'data', label: 'Design data', code: data, language: 'text' }] : [])
        ]}
      />
      <div className="export-actions">
        <Button
          className="export-all"
          onClick={() => {
            const files = [
              ...(result.code ? [{ name: starterFile, contents: result.code }] : []),
              { name: setupFile, contents: result.layout },
              { name: handoffFile, contents: result.handoff }
            ]
            download(exportArchive(files), 'lumen-figma.zip')
          }}
        >
          <Icon icon={FileArchive} /> Export all
        </Button>
        <Stack className="handoff-actions" direction="horizontal" gap="sm" wrap>
          {result.code && (
            <Button
              onClick={() => {
                download(result.code, starterFile)
              }}
              size="sm"
              variant="ghost"
            >
              Save starter
            </Button>
          )}
          <Button
            onClick={() => {
              download(result.handoff, handoffFile)
            }}
            size="sm"
            variant="ghost"
          >
            Save AI handoff
          </Button>
          <Button
            onClick={() => {
              download(result.layout, setupFile)
            }}
            size="sm"
            variant="ghost"
          >
            {result.target === 'astro' ? 'Save layout' : 'Save install file'}
          </Button>
        </Stack>
      </div>
    </Card>
  )
}
