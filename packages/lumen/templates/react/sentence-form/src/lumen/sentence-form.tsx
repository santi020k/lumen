import { Button, FieldError, Form, Input, NativeSelect } from '@santi020k/lumen-react'
import { type ReactNode, useId } from 'react'

import '@santi020k/lumen-react/styles/components/button.css'
import '@santi020k/lumen-react/styles/components/field-error.css'
import '@santi020k/lumen-react/styles/components/form.css'
import '@santi020k/lumen-react/styles/components/input.css'
import '@santi020k/lumen-react/styles/components/native-select.css'
import './sentence-form.css'

interface SentenceFormProps {
  action: string
  children?: ReactNode
  errors?: { email?: string; name?: string }
  values?: { email?: string; name?: string; project?: string; start?: string }
}

const projects = [
  { label: 'a website', value: 'website' },
  { label: 'an app', value: 'app' },
  { label: 'a brand', value: 'brand' }
]

export function SentenceForm({ action, children, errors = {}, values = {} }: SentenceFormProps) {
  const id = useId()

  return (
    <Form
      action={action}
      aria-label="Start a project"
      className="lumen-sentence-form"
      fieldVariant="underline"
      method="post"
    >
      <p>
        Hi, I'm{' '}
        <Input
          aria-describedby={errors.name ? `${id}-name-error` : undefined}
          aria-invalid={errors.name ? true : undefined}
          aria-label="Your name"
          autoComplete="name"
          defaultValue={values.name}
          name="name"
          placeholder="your name"
          required
        />{' '}
        and I'd like help with{' '}
        <span className="lumen-sentence-form__blank">
          <NativeSelect
            aria-label="Project type"
            defaultValue={values.project ?? 'website'}
            name="project"
            options={projects}
          />
          .
        </span>
      </p>
      <p>
        I'd like to start by{' '}
        <span className="lumen-sentence-form__blank">
          <Input aria-label="Start date" defaultValue={values.start} name="start" type="date" />.
        </span>{' '}
        You can reach me at{' '}
        <span className="lumen-sentence-form__blank">
          <Input
            aria-describedby={errors.email ? `${id}-email-error` : undefined}
            aria-invalid={errors.email ? true : undefined}
            aria-label="Your email"
            autoComplete="email"
            defaultValue={values.email}
            name="email"
            placeholder="name@example.com"
            required
            type="email"
          />
          .
        </span>
      </p>
      {errors.name && <FieldError id={`${id}-name-error`} message={errors.name} />}
      {errors.email && <FieldError id={`${id}-email-error`} message={errors.email} />}
      {children}
      <Button type="submit">Send request</Button>
    </Form>
  )
}
