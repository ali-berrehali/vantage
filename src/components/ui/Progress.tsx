import type { HTMLAttributes } from 'react'

export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  /** Current value, 0–100. */
  value: number
  /** Accessible name for the progress bar. */
  label: string
  /** Optional visible text next to the bar (defaults to "N%"). */
  displayValue?: string
}

/**
 * Progress bar. role="progressbar" with aria-valuenow/min/max and a text
 * value, so progress is never conveyed by the bar alone.
 */
export function Progress({
  value,
  label,
  displayValue,
  className = '',
  ...rest
}: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div className={`flex items-center gap-2 ${className}`} {...rest}>
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-2 w-24 overflow-hidden rounded-full bg-surface-sunken"
      >
        <div
          className="h-full rounded-full bg-brand-500"
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="text-xs text-ink-muted">
        {displayValue ?? `${clamped}%`}
      </span>
    </div>
  )
}
