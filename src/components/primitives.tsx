import * as React from "react"

export function Container({ children }: { children: React.ReactNode }) {
  return <div className="container-ur">{children}</div>
}

export function SectionTitle({
  kicker,
  title,
  subtitle,
}: {
  kicker?: React.ReactNode
  title: React.ReactNode
  subtitle?: React.ReactNode
}) {
  return (
    <div className="mx-auto mb-10 max-w-3xl text-center">
      {kicker && (
        <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary">
          {kicker}
        </p>
      )}
      <h2 className="text-3xl font-bold leading-tight sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 text-muted-foreground">{subtitle}</p>}
    </div>
  )
}
