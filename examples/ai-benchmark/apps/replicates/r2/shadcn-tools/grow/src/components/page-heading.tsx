import type { ReactNode } from 'react'

/** Density-aware layout helpers shared by pages. */
export const stackGap = 'flex flex-col gap-6 in-data-[density=compact]:gap-3'
export const cardDensity =
  'in-data-[density=compact]:gap-2 in-data-[density=compact]:py-2 in-data-[density=compact]:[--card-spacing:--spacing(2.5)]'

export function PageHeading({
  title,
  description,
  actions
}: {
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
      </div>
      {actions}
    </div>
  )
}
