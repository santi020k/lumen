import { Badge, Breadcrumb, Link, PageHeader, Stack } from '@santi020k/lumen-react'
import type { ReactNode } from 'react'

export interface PageHeaderRecipeProps {
  actions?: ReactNode
  actionsLabel?: string
  breadcrumbLabel?: string
  breadcrumbs?: readonly { href: string; label: string }[]
  description?: string
  headingId: string
  status?: string
  title: string
}

const emptyBreadcrumbs: NonNullable<PageHeaderRecipeProps['breadcrumbs']> = []

export const PageHeaderRecipe = ({
  actions,
  actionsLabel = 'Page actions',
  breadcrumbLabel = 'Breadcrumb',
  breadcrumbs = emptyBreadcrumbs,
  description,
  headingId,
  status,
  title
}: PageHeaderRecipeProps) => (
  <Stack gap="group">
    {breadcrumbs.length > 0 && (
      <Breadcrumb aria-label={breadcrumbLabel}>
        <ol>
          {breadcrumbs.map(item => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </li>
          ))}
          <li aria-current="page">{title}</li>
        </ol>
      </Breadcrumb>
    )}
    <PageHeader
      actions={
        actions ? (
          <Stack direction="horizontal" align="center" gap="related" wrap role="group" aria-label={actionsLabel}>
            {actions}
          </Stack>
        ) : undefined
      }
      description={description}
      title={<span id={headingId}>{title}</span>}
    >
      {status && <Badge variant="outline">{status}</Badge>}
    </PageHeader>
  </Stack>
)
