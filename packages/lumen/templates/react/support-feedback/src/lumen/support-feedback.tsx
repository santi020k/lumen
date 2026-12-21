import { Button, Field, FieldError, Label, SectionHeader, Textarea } from '@santi020k/lumen-react'
import { type ReactNode, useId } from 'react'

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
  const control = useId()
  const errorId = `${control}-error`

  return (
    <form action={action} aria-label="Send feedback" className="lumen-support-feedback" method="post">
      <SectionHeader
        title="Send feedback"
        description="Tell us what you were doing and what happened. Leave out passwords and personal information."
      />
      <Field controlId={control}>
        <Label htmlFor={control}>Message</Label>
        <Textarea
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          defaultValue={message}
          id={control}
          maxLength={2000}
          name="message"
          required
          rows={6}
        />
        {error && <FieldError id={errorId} message={error} />}
      </Field>
      {children}
      <Button type="submit">Send feedback</Button>
    </form>
  )
}
