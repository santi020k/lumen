import { Badge, Card } from '@santi020k/lumen-react/server'
import type { ReactNode } from 'react'

import '@santi020k/lumen-react/styles/components/badge.css'
import '@santi020k/lumen-react/styles/components/card.css'
import './legal-page.css'

export interface LegalPageProps {
  children: ReactNode
  description: string
  eyebrow?: string
  title: string
  /** Fully localized update line, including the date. */
  updated?: string
}

export const LegalPage = ({ children, description, eyebrow, title, updated }: LegalPageProps) => (
  <main className="lumen-legal-page">
    <header className="lumen-legal-page__header">
      {eyebrow && <Badge variant="outline">{eyebrow}</Badge>}
      <h1>{title}</h1>
      <p>{description}</p>
      {updated && <small>{updated}</small>}
    </header>
    <Card as="article" aria-label={title} className="lumen-legal-page__content" variant="muted">
      {children}
    </Card>
  </main>
)
