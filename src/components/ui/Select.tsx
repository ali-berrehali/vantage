import { useId, type ReactNode, type SelectHTMLAttributes } from 'react'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Visible label text; always rendered and linked to the control. */
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

/**
 * Labelled native select. Native <select> keeps full keyboard support
 * (arrows, type-ahead, Enter/Escape) without custom menu logic.
 */
export function Select({
  label,
  hint,
  error,
  id,
  required,
  children,
  className = '',
  ...rest
}: SelectProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const hintId = hint ? `${controlId}-hint` : undefined
  const errorId = error ? `${controlId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      <label
        htmlFor={controlId}
        className="mb-1 block text-sm font-medium text-ink"
      >
        {label}
        {required ? (
          <span aria-hidden="true" className="text-danger">
            {' '}
            *
          </span>
        ) : null}
      </label>
      <select
        id={controlId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="w-full rounded-md border border-line bg-surface px-2 py-2 text-sm text-ink disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-faint"
        {...rest}
      >
        {children}
      </select>
      {hint && !error ? (
        <p id={hintId} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}
