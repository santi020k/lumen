'use client'

import type { LumenVoiceRecorderChangeDetail, LumenVoiceRecorderLabels } from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, useEffect, useRef } from 'react'

export interface VoiceRecorderProps extends Omit<ComponentPropsWithoutRef<'fieldset'>, 'children' | 'form'> {
  disabled?: boolean
  fallback?: string
  /** Names the group of controls. */
  label: string
  labels?: Partial<LumenVoiceRecorderLabels>
  /** The recording stops automatically after this many seconds, up to 300. */
  maxSeconds?: number
  /** Field name for the prepared audio file. */
  name: string
  /** Receives the current voice note after recording, trimming or discarding it. */
  onRecordingChange?: (detail: LumenVoiceRecorderChangeDetail) => void
}

export const VoiceRecorder = ({
  className,
  disabled,
  fallback = 'Recording unavailable. Type a message instead.',
  label,
  labels,
  maxSeconds,
  name,
  onRecordingChange,
  ...rest
}: VoiceRecorderProps) => {
  const ref = useRef<HTMLFieldSetElement>(null)
  const serialized = labels ? JSON.stringify(labels) : undefined

  useEffect(() => {
    const root = ref.current

    if (!root || !onRecordingChange) return

    const notify = (event: Event): void => {
      if (!(event instanceof CustomEvent) || event.target !== root) return

      const detail: unknown = event.detail

      if (
        !detail ||
        typeof detail !== 'object' ||
        !('duration' in detail) ||
        typeof detail.duration !== 'number' ||
        !('file' in detail) ||
        !(detail.file === null || detail.file instanceof File) ||
        !('peaks' in detail) ||
        !Array.isArray(detail.peaks) ||
        !detail.peaks.every(peak => typeof peak === 'number')
      )
        return

      onRecordingChange({ duration: detail.duration, file: detail.file, peaks: detail.peaks })
    }

    root.addEventListener('ui:voice-recorder-change', notify)

    return () => {
      root.removeEventListener('ui:voice-recorder-change', notify)
    }
  }, [onRecordingChange])

  useEffect(() => {
    const root = ref.current

    if (!root) return

    let active = true
    let cleanup: (() => void) | undefined

    const load = async (): Promise<void> => {
      try {
        const { bindLumenVoiceRecorder } = await import('@santi020k/lumen-core/voice-recorder')

        if (active) cleanup = bindLumenVoiceRecorder(root)
      } catch {
        // The server-rendered fallback stays available when the recorder cannot load.
      }
    }

    void load()

    return () => {
      active = false

      cleanup?.()
    }
  }, [])

  return (
    <fieldset
      {...rest}
      ref={ref}
      className={composeClassName('ui-voice-recorder', className)}
      data-slot="voice-recorder"
      data-name={name}
      disabled={disabled}
      data-max-seconds={maxSeconds}
      data-labels={serialized}
      aria-label={label}
    >
      <p data-voice-fallback="">{fallback}</p>
    </fieldset>
  )
}
