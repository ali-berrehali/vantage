import type { HTMLAttributes, ReactNode } from 'react'

export type BadgeTone =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'brand'
  | 'neutral'

const toneClasses: Record<BadgeTone, string> = {
  success: 'bg-success-bg text-success-text',
  warning: 'bg-warning-bg text-warning-text',
  danger: 'bg-danger-bg text-danger-text',
  info: 'bg-info-bg text-info-text',
  brand: 'bg-brand-50 text-brand-700',
  neutral: 'bg-surface-muted text-ink-muted',
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
  children: ReactNode
}

/**
 * Badge: a small status pill. Status is always carried by the text
 * itself, never by colour alone (WCAG 1.4.1).
 */
export function Badge({
  tone = 'neutral',
  children,
  className = '',
  ...rest
}: BadgeProps) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${toneClasses[tone]} ${className}`}
      {...rest}
    >
      {children}
    </span>
  )
}
