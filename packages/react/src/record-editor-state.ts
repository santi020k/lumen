'use client'

import { useState } from 'react'

import { type LumenReviewResult, useLumenReviewWorkflow } from './review-workflow.js'

export interface LumenEditableRecord {
  id: string
  revision: string
  values: Readonly<Record<string, string>>
}
export interface LumenRecordField {
  key: string
  label: string
  required?: boolean
  maxLength?: number
}
export interface LumenRecordCommand {
  id: string
  expectedRevision: string
  changes: Readonly<Record<string, string>>
}
export interface LumenRecordEditorOptions {
  /** Keep an existing draft mounted when a refreshed list no longer contains its record. */
  available?: boolean
  record: LumenEditableRecord
  fields: readonly LumenRecordField[]
  submit: (command: LumenRecordCommand) => Promise<LumenReviewResult>
  validate?: (values: Readonly<Record<string, string>>) => Readonly<Record<string, string>>
  uncertainMessage: string
  conflictMessage: string
}

const snapshot = (record: LumenEditableRecord, fields: readonly LumenRecordField[]): Record<string, string> => {
  const keys = new Set<string>()
  const values: Record<string, string> = {}

  for (const field of fields) {
    if (!field.key.trim() || keys.has(field.key) || typeof record.values[field.key] !== 'string')
      throw new TypeError('Editable fields require unique keys and string values.')

    if (field.maxLength !== undefined && (!Number.isSafeInteger(field.maxLength) || field.maxLength < 1))
      throw new RangeError('Field limits must be positive integers.')

    keys.add(field.key)

    Object.defineProperty(values, field.key, {
      value: record.values[field.key],
      enumerable: true,
      writable: true,
      configurable: true
    })
  }

  return values
}

/** Drafts stay in memory. The host validates revisions, authorizes and persists commands. */
export const useLumenRecordEditor = ({
  record,
  fields,
  submit,
  validate,
  uncertainMessage,
  conflictMessage,
  available = true
}: LumenRecordEditorOptions) => {
  const [baseline, setBaseline] = useState(() => ({ ...record, values: snapshot(record, fields) }))
  const [draft, setDraft] = useState(() => snapshot(record, fields))
  const [revision, setRevision] = useState(0)
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const conflict = !available || record.id !== baseline.id || record.revision !== baseline.revision

  const workflow = useLumenReviewWorkflow<LumenRecordCommand>({
    revision: `${baseline.id}:${baseline.revision}:${revision}`,
    uncertainMessage,
    submit: command => (conflict ? Promise.resolve({ status: 'failure', message: conflictMessage }) : submit(command))
  })

  const locked = workflow.status === 'pending' || workflow.status === 'uncertain'
  const changes = fields.map(field => ({
    id: field.key,
    label: field.label,
    before: baseline.values[field.key] ?? '',
    after: draft[field.key] ?? '',
    changed: baseline.values[field.key] !== draft[field.key]
  }))
  const dirty = changes.some(change => change.changed)

  return {
    ...workflow,
    draft,
    changes,
    dirty,
    errors,
    conflict,
    locked,
    setValue: (key: string, value: string): boolean => {
      if (!fields.some(field => field.key === key) || !workflow.edit()) return false

      setDraft(current => ({ ...current, [key]: value }))

      setRevision(current => current + 1)

      setErrors({})

      return true
    },
    review: (): boolean => {
      if (locked || conflict || !dirty) return false

      const issues = validate?.(Object.freeze({ ...draft })) ?? {}

      setErrors(issues)

      if (Object.values(issues).some(Boolean)) return false

      const entries = changes.filter(change => change.changed).map(change => [change.id, change.after] as const)

      return workflow.review(
        Object.freeze({
          id: baseline.id,
          expectedRevision: baseline.revision,
          changes: Object.freeze(Object.fromEntries(entries))
        })
      )
    },
    confirm: (): Promise<boolean> => (conflict ? Promise.resolve(false) : workflow.confirm()),
    /** Explicitly discard the draft and adopt the latest server record. */
    reset: (): boolean => {
      if (!workflow.edit()) return false

      const values = snapshot(record, fields)

      setBaseline({ ...record, values })

      setDraft({ ...values })

      setErrors({})

      setRevision(current => current + 1)

      return true
    }
  }
}
