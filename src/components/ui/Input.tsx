import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'

export interface FieldProps {
  /** Visible label text; always rendered and linked to the control. */
  label: string
  /** Helper text shown under the control. */
  hint?: string
  /** Error text shown under the control; also announced via aria-describedby. */
  error?: string
}

export type InputProps = InputHTMLAttributes<HTMLInputElement> & FieldProps

/**
 * Labelled text input. The label is always visible and linked with
 * htmlFor; errors set aria-invalid and are referenced by aria-describedby.
 */
export function Input({
  label,
  hint,
  error,
  id,
  required,
  className = '',
  ...rest
}: InputProps) {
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
      <input
        id={controlId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-faint"
        {...rest}
      />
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

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> &
  FieldProps

/** Labelled multi-line text input; same labelling/error rules as Input. */
export function Textarea({
  label,
  hint,
  error,
  id,
  required,
  className = '',
  ...rest
}: TextareaProps) {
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
      <textarea
        id={controlId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-faint"
        {...rest}
      />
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
