import type { HTMLAttributes, ReactNode } from 'react'

export interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode
}

/** Card: a bordered surface panel. Rendered as <section> with an optional aria-label. */
export function Card({ children, className = '', ...rest }: CardProps) {
  return (
    <section
      className={`rounded-lg border border-line bg-surface shadow-[var(--shadow-card)] ${className}`}
      {...rest}
    >
      {children}
    </section>
  )
}

export function CardHeader({
  children,
  className = '',
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`border-b border-line px-5 py-3 ${className}`} {...rest}>
      {children}
    </div>
  )
}

export function CardTitle({
  children,
  className = '',
  ...rest
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2 className={`text-base font-semibold text-ink ${className}`} {...rest}>
      {children}
    </h2>
  )
}

export function CardContent({
  children,
  className = '',
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`px-5 py-4 ${className}`} {...rest}>
      {children}
    </div>
  )
}

export function CardFooter({
  children,
  className = '',
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`border-t border-line px-5 py-3 ${className}`} {...rest}>
      {children}
    </div>
  )
}
