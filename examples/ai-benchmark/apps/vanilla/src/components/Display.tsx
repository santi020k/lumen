import type { ProjectStatus } from '../data'
import { STATUS_LABELS } from '../lib/status'

const AVATAR_TONES = 6

function toneFor(seed: string): number {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash % AVATAR_TONES
}

interface AvatarProps {
  initials: string
  seed: string
  size?: 'sm' | 'md' | 'lg'
}

/** Decorative initials avatar. Always render the person's name as adjacent text. */
export function Avatar({ initials, seed, size = 'md' }: AvatarProps) {
  return (
    <span className={`avatar avatar--${size} avatar--tone-${toneFor(seed)}`} aria-hidden="true">
      {initials}
    </span>
  )
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span className={`badge badge--${status}`}>
      <span className="badge-dot" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  )
}

interface ProgressBarProps {
  value: number
  label: string
  tone?: 'default' | 'success' | 'danger'
}

export function ProgressBar({ value, label, tone = 'default' }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div
      className={`progress progress--${tone}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      aria-label={label}
    >
      <div className="progress-fill" style={{ width: `${clamped}%` }} />
    </div>
  )
}
