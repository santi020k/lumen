import { Button, Form, SectionHeader } from '@santi020k/lumen-react'
import { TextareaField } from '@santi020k/lumen-react/form-controls'
import type { ReactNode } from 'react'

import '@santi020k/lumen-react/styles/components/form.css'
import '@santi020k/lumen-react/styles/components/button.css'
import '@santi020k/lumen-react/styles/components/field.css'
import '@santi020k/lumen-react/styles/components/field-error.css'
import '@santi020k/lumen-react/styles/components/label.css'
import '@santi020k/lumen-react/styles/components/section-header.css'
import '@santi020k/lumen-react/styles/components/textarea.css'
import './support-feedback.css'

interface SupportFeedbackProps {
  action: string
  children?: ReactNode
  error?: string
  message?: string
}

export function SupportFeedback({ action, children, error, message = '' }: SupportFeedbackProps) {
  return (
    <Form preset="soft" action={action} aria-label="Send feedback" className="lumen-support-feedback" method="post">
      <SectionHeader
        title="Send feedback"
        description="Tell us what you were doing and what happened. Leave out passwords and personal information."
      />
      <TextareaField
        defaultValue={message}
        error={error}
        label="Message"
        maxLength={2000}
        name="message"
        required
        rows={6}
      />
      {children}
      <Button type="submit">Send feedback</Button>
    </Form>
  )
}
