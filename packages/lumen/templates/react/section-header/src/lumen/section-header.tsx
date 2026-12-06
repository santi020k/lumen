import { SectionHeader, Stack } from '@santi020k/lumen-react'
import type { ReactNode } from 'react'

export interface SectionHeaderRecipeProps {
  actions?: ReactNode
  actionsLabel?: string
  count?: string
  description?: string
  headingId: string
  level?: 2 | 3 | 4 | 5 | 6
  title: string
}

export const SectionHeaderRecipe = ({
  actions,
  actionsLabel = 'Section actions',
  count,
  description,
  headingId,
  level = 2,
  title
}: SectionHeaderRecipeProps) => (
  <SectionHeader
    actions={
      actions ? (
        <Stack direction="horizontal" align="center" gap="related" wrap role="group" aria-label={actionsLabel}>
          {actions}
        </Stack>
      ) : undefined
    }
    {...(count === undefined ? {} : { count })}
    description={description}
    headingLevel={level}
    title={<span id={headingId}>{title}</span>}
  />
)
