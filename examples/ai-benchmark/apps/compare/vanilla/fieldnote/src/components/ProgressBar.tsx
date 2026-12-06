interface ProgressBarProps {
  value: number
  label: string
  tone?: 'default' | 'success' | 'danger'
}

export function ProgressBar({ value, label, tone = 'default' }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)))
  return (
    <div className={`progress progress--${tone}`}>
      <div
        className="progress__track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-valuetext={`${clamped}%`}
      >
        <span className="progress__fill" style={{ width: `${clamped}%` }} />
      </div>
      <span className="progress__value" aria-hidden="true">
        {clamped}%
      </span>
    </div>
  )
}
