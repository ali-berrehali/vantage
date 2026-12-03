interface PlaceholderPageProps {
  title: string
  phase: string
  description: string
}

/** Standing page for sections whose full build lands in a later phase. */
export default function PlaceholderPage({
  title,
  phase,
  description,
}: PlaceholderPageProps) {
  return (
    <section aria-label={title}>
      <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
        {description}
      </p>
      <p className="mt-4 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
        Planned for {phase}
      </p>
    </section>
  )
}
