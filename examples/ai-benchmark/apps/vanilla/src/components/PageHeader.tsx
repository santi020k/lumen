import type { ReactNode, RefObject } from 'react'

interface PageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
  headingRef?: RefObject<HTMLHeadingElement | null>
}

export function PageHeader({ title, description, actions, headingRef }: PageHeaderProps) {
  return (
    <div className="page-header">
      <div className="page-header-text">
        <h1 ref={headingRef} className="page-title" tabIndex={-1}>
          {title}
        </h1>
        {description ? <p className="page-description">{description}</p> : null}
      </div>
      {actions ? <div className="page-header-actions">{actions}</div> : null}
    </div>
  )
}
