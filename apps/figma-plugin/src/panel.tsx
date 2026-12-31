import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-react/styles/components/badge.css'
import '@santi020k/lumen-react/styles/components/button.css'
import '@santi020k/lumen-react/styles/components/card.css'
import '@santi020k/lumen-react/styles/components/code-tabs.css'
import '@santi020k/lumen-react/styles/components/color-picker.css'
import '@santi020k/lumen-react/styles/components/label.css'
import '@santi020k/lumen-react/styles/components/select.css'
import '@santi020k/lumen-react/styles/components/stack.css'
import '@santi020k/lumen-react/styles/components/eyebrow.css'
import '@santi020k/lumen-react/styles/components/field.css'
import '@santi020k/lumen-react/styles/components/icon.css'
import '@santi020k/lumen-react/styles/components/image.css'
import '@santi020k/lumen-react/styles/components/link.css'
import '@santi020k/lumen-react/styles/components/scroll-area.css'
import '@santi020k/lumen-react/styles/components/segmented.css'
import '@santi020k/lumen-react/styles/components/avatar.css'
import '@santi020k/lumen-react/styles/components/progress.css'
import '@santi020k/lumen-react/styles/components/stepper.css'
import '@santi020k/lumen-react/styles/components/callout.css'
import '@santi020k/lumen-react/styles/themes/santi020k.css'
import './styles.css'

import { Button, Card, Eyebrow, Image, Link, Stepper } from '@santi020k/lumen-react'
import {
  ArrowRight,
  ArrowUpRight,
  CircleExclamationPoint,
  Frame,
  Icon,
  Info,
  ScanSearch,
  SlidersHorizontal
} from '@santi020k/lumen-react/icons'

import pluginLogo from '../../docs/public/logo.svg'

import { DesignReview, ProjectHandoff } from './export-result.js'
import { ExportSettings } from './export-settings.js'
import type { PluginBridge, PluginResult } from './model.js'
import { paletteLabel } from './palette.js'
import { SelectionArt } from './selection-art.js'
import {
  appearancesFor,
  brandFamilyLabel,
  brandFamilyOf,
  defaultTarget,
  type ExportTarget,
  isNativeTarget,
  platforms
} from './targets.js'

const stages = ['Setup', 'Review', 'Handoff']

type InspectorStep =
  { page: 'setup'; result: PluginResult | null } | { page: 'review' | 'handoff'; result: PluginResult }

const initialStep: InspectorStep = { page: 'setup', result: null }
const stepIndex = { setup: 0, review: 1, handoff: 2 }

interface SelectionSummaryProps {
  editorDark: boolean
  step: InspectorStep
  selection: string | null
  target: ExportTarget
}

const appearanceName = (target: ExportTarget) => {
  const family = brandFamilyOf(target.appearance)

  if (family) return `${brandFamilyLabel(family)} ${target.appearance.endsWith('-dark') ? 'Dark' : 'Light'}`

  if (isNativeTarget(target)) return 'Project appearance'

  const label = appearancesFor(target.version).find(option => option.value === target.appearance)?.label
  const scheme = target.scheme ? ` · ${target.scheme === 'dark' ? 'Dark' : 'Light'}` : ''

  return `${label}${scheme}${target.palette ? ` · ${paletteLabel(target.palette)}` : ''}`
}

// Figma Desktop caches the initial accessible values. Remount only for a changed
// restore, never when someone adjusts an export setting.
const restoreKeyFor = (target: ExportTarget) =>
  [
    target.platform ?? 'astro',
    target.version,
    target.appearance,
    isNativeTarget(target) ? '' : target.scheme,
    isNativeTarget(target) ? '' : target.palette
  ].join('|')

const focusedSetting = () => {
  const active = document.activeElement
  if (!active?.closest('.settings-fields')) return null
  if (active.matches('input[type="radio"]')) return 'starting-mode'
  // If the list was open, return to the trigger instead of a now hidden option.
  return active.closest('[data-ui-select]')?.querySelector('[data-ui-select-trigger]')?.id ?? active.id
}

const SelectionSummary = ({ editorDark, step, selection, target }: SelectionSummaryProps) => {
  if (step.page !== 'setup') {
    return (
      <div className="result-context">
        <Icon icon={Frame} size="sm" />
        <strong>{selection ?? step.result.selectionName}</strong>
        <span className="context-details">
          {platforms[step.result.target].label}
          {' · '}
          {step.result.lumenVersion}
          {' · '}
          {appearanceName(target)}
        </span>
      </div>
    )
  }

  const platform = target.platform ?? 'astro'

  return (
    <Card aria-labelledby="selection-title" as="section" className="selection-card" variant="muted">
      <div className="selection-copy">
        <Eyebrow>
          <Icon icon={Frame} size="sm" />
          Selected design
        </Eyebrow>
        <h2 id="selection-title">{selection ?? 'Nothing selected'}</h2>
        <p>
          {selection
            ? `${platforms[platform].label} · Lumen ${target.version}`
            : 'Select one frame or component to begin.'}
        </p>
      </div>
      <SelectionArt editorDark={editorDark} target={target} />
    </Card>
  )
}

export const Panel = ({
  bridge,
  preview,
  editorDark
}: {
  bridge: PluginBridge
  preview: boolean
  editorDark: boolean
}) => {
  const [target, setTarget] = useState<ExportTarget>(defaultTarget)
  const [restore, setRestore] = useState<{ key: string; focus: string | null }>(() => ({
    key: restoreKeyFor(defaultTarget),
    focus: null
  }))
  const [selection, setSelection] = useState<string | null>(null)
  const [step, setStep] = useState<InspectorStep>(initialStep)
  const [handoffVisited, setHandoffVisited] = useState(false)
  const setupHeadingRef = useRef<HTMLHeadingElement>(null)
  const reviewHeadingRef = useRef<HTMLHeadingElement>(null)
  const handoffHeadingRef = useRef<HTMLHeadingElement>(null)
  const { result } = step
  const previousPageRef = useRef(step.page)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('Select one frame or component in Figma.')
  const canRestore = useRef(true)
  const [notice, setNotice] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (previousPageRef.current !== step.page) {
      const heading = { setup: setupHeadingRef, review: reviewHeadingRef, handoff: handoffHeadingRef }[step.page]

      window.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    }

    previousPageRef.current = step.page
  }, [step.page])

  useLayoutEffect(() => {
    const id = restore.focus
    if (id === null) return

    const control =
      id === 'starting-mode'
        ? document.querySelector<HTMLInputElement>('input[name="starting-mode"]:checked')
        : document.getElementById(id)
    // Switching to a native target can remove the previously focused web option.
    const destination = control ?? setupHeadingRef.current
    destination?.focus({ preventScroll: true })
  }, [restore])

  useEffect(
    () =>
      bridge.subscribe(message => {
        if (message.type === 'preferences') {
          if (canRestore.current) {
            const key = restoreKeyFor(message.target)
            const focus = focusedSetting()
            setTarget(message.target)
            setRestore(previous => (previous.key === key ? previous : { key, focus }))
          }
          return
        }
        if (message.type === 'notice') {
          setNotice(message.message)
          return
        }
        setNotice('')
        if (message.type !== 'selection') setBusy(false)

        setFailed(message.type === 'error')

        setHandoffVisited(false)

        if (message.type === 'selection') {
          setSelection(message.name)

          setStep(initialStep)

          setStatus(message.name ? 'Ready to inspect this selection.' : 'Select one frame or component in Figma.')
        } else if (message.type === 'result') {
          setStep({ page: 'review', result: message.result })

          setStatus(
            message.result.code
              ? 'Analysis ready. Review the findings before using the starter.'
              : 'No supported components in this selection. Review the handoff for details.'
          )
        } else {
          setStep(initialStep)

          setStatus(message.message)
        }
      }),
    [bridge]
  )

  const changeTarget = (next: ExportTarget) => {
    canRestore.current = false
    setNotice('')
    setTarget(next)
    bridge.remember?.(next)

    setHandoffVisited(false)

    setStep(initialStep)

    setFailed(false)

    setStatus(
      selection ? 'Inspect the selection to export with these settings.' : 'Select one frame or component in Figma.'
    )
  }

  const inspect = () => {
    if (step.result) {
      setStep({ page: 'review', result: step.result })

      return
    }

    canRestore.current = false
    setBusy(true)

    setFailed(false)

    setStatus('Inspecting component identities and design properties…')

    bridge.analyze(target)
  }

  const action = step.result
    ? { icon: ArrowRight, label: 'View design review' }
    : { icon: ScanSearch, label: 'Inspect selection' }

  return (
    <main className="plugin-panel">
      <header className="plugin-header">
        <h1 className="plugin-brand">
          <Image alt="Lumen UI" height={64} loading="eager" radius="none" src={pluginLogo} width={214.32} />
          <span>for Figma</span>
        </h1>
        <span className="offline-label">Offline</span>
      </header>
      <SelectionSummary editorDark={editorDark} selection={selection} step={step} target={target} />
      <Stepper aria-label="Export progress" className="flow-steps" currentStep={stepIndex[step.page]} steps={stages} />
      {step.page === 'setup' && (
        <Card aria-labelledby="settings-title" as="section" className="settings-card" variant="unstyled">
          <h2 id="settings-title" ref={setupHeadingRef} tabIndex={-1}>
            <Icon icon={SlidersHorizontal} />
            Export settings
          </h2>
          <ExportSettings busy={busy} changeTarget={changeTarget} key={restore.key} target={target} />
          <div className="setup-actions">
            <Button className="inspect-action" disabled={!selection || busy} loading={busy} onClick={inspect}>
              <Icon icon={action.icon} />
              {action.label}
            </Button>
            <p className="status" data-error={failed} role="status">
              <Icon icon={failed ? CircleExclamationPoint : Info} size="sm" />
              {status}
            </p>
          </div>
        </Card>
      )}
      {result && (
        <>
          <div hidden={step.page !== 'review'}>
            <DesignReview
              headingRef={reviewHeadingRef}
              locate={bridge.locate}
              onBack={() => {
                setStep({ page: 'setup', result })
              }}
              onNext={() => {
                setHandoffVisited(true)

                setStep({ page: 'handoff', result })
              }}
              result={result}
            />
          </div>
          {handoffVisited && (
            <div hidden={step.page !== 'handoff'}>
              <ProjectHandoff
                headingRef={handoffHeadingRef}
                onBack={() => {
                  setStep({ page: 'review', result })
                }}
                result={result}
              />
            </div>
          )}
        </>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      <footer className="plugin-footer">
        {preview && (
          <p className="preview-note">Local preview · Synthetic settings screen. No Figma file is connected.</p>
        )}
        <div className="footer-row">
          <p>Review design text before sharing a handoff.</p>
          <Link href="https://santi020k.com" newTab>
            By santi020k
            <Icon icon={ArrowUpRight} size="sm" />
          </Link>
        </div>
      </footer>
    </main>
  )
}
