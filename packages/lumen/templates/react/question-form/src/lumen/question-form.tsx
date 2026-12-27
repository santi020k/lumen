'use client'

import { Button, ChoiceList, Form, Input, Progress, RadioCard, Textarea } from '@santi020k/lumen-react'
import {
  type KeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
  useId,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'

import '@santi020k/lumen-react/styles/components/button.css'
import '@santi020k/lumen-react/styles/components/choice-list.css'
import '@santi020k/lumen-react/styles/components/form.css'
import '@santi020k/lumen-react/styles/components/input.css'
import '@santi020k/lumen-react/styles/components/progress.css'
import '@santi020k/lumen-react/styles/components/radio-card.css'
import '@santi020k/lumen-react/styles/components/textarea.css'
import './question-form.css'

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

interface QuestionFormProps {
  action: string
  children?: ReactNode
}

const questionCount = 4
const subscribe = () => () => undefined

const controlsIn = (question: Element | undefined): Control[] => [
  ...(question?.querySelectorAll<Control>('input:not([type="hidden"]), select, textarea') ?? [])
]

const firstInvalid = (question: Element | undefined): Control | undefined =>
  controlsIn(question).find(control => !control.checkValidity())

export function QuestionForm({ action, children }: QuestionFormProps) {
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  const [current, setCurrent] = useState(0)
  // The server renders every question, so the form also works before and without hydration.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  const last = current === questionCount - 1

  const questionAt = (index: number) => form.current?.querySelectorAll('[data-question]')[index]

  // Showing the question before focusing it lets the browser announce its legend with the field.
  const show = (index: number) => {
    setCurrent(index)
    requestAnimationFrame(() => {
      const controls = controlsIn(questionAt(index))

      ;(controls.find(control => control.matches(':checked')) ?? controls[0])?.focus()
    })
  }

  const advance = () => {
    const invalid = firstInvalid(questionAt(current))

    if (invalid) invalid.reportValidity()
    else show(current + 1)
  }

  // Browsers submit on Enter only when they find a submit button, and Next isn't one.
  const pressKey = (event: KeyboardEvent<HTMLFormElement>) => {
    if (last || event.key !== 'Enter' || event.nativeEvent.isComposing) return
    if (!(event.target instanceof HTMLInputElement)) return

    event.preventDefault()
    advance()
  }

  const submit = (event: SyntheticEvent<HTMLFormElement>) => {
    if (!last) {
      event.preventDefault()
      advance()
      return
    }

    const index = Array.from({ length: questionCount }, (_, position) => position).findIndex(position =>
      firstInvalid(questionAt(position))
    )

    if (index === -1) return

    event.preventDefault()
    show(index)
    requestAnimationFrame(() => firstInvalid(questionAt(index))?.reportValidity())
  }

  const question = (index: number) => ({
    className: 'lumen-question-form__question',
    'data-question': true,
    hidden: hydrated && index !== current
  })

  return (
    <Form
      action={action}
      aria-label="Tell us about your project"
      className="lumen-question-form"
      fieldVariant="underline"
      method="post"
      noValidate={hydrated}
      onKeyDown={pressKey}
      onReset={() => {
        setCurrent(0)
      }}
      onSubmit={submit}
      ref={form}
    >
      {hydrated && (
        <div className="lumen-question-form__progress">
          <Progress aria-label="Questions answered" max={questionCount} value={current + 1} />
          <p>
            Question {current + 1} of {questionCount}
          </p>
        </div>
      )}

      <fieldset {...question(0)}>
        <legend id={`${id}-name-label`}>What should we call you?</legend>
        <Input aria-labelledby={`${id}-name-label`} autoComplete="name" name="name" required />
      </fieldset>

      <ChoiceList {...question(1)} legend="How big is your team?">
        <RadioCard label="Just me" name="team" required value="solo" />
        <RadioCard label="2 to 20 people" name="team" required value="small" />
        <RadioCard label="More than 20 people" name="team" required value="large" />
      </ChoiceList>

      <fieldset {...question(2)}>
        <legend id={`${id}-goal-label`}>What do you want to build first?</legend>
        <Textarea aria-labelledby={`${id}-goal-label`} maxLength={1000} name="goal" rows={3} />
      </fieldset>

      <fieldset {...question(3)}>
        <legend id={`${id}-email-label`}>Where can we write to you?</legend>
        <Input aria-labelledby={`${id}-email-label`} autoComplete="email" name="email" required type="email" />
      </fieldset>

      {children}

      <div className="lumen-question-form__actions">
        {hydrated && current > 0 && (
          <Button
            onClick={() => {
              show(current - 1)
            }}
            type="button"
            variant="ghost"
          >
            Back
          </Button>
        )}
        {hydrated && !last ? (
          <Button key="next" onClick={advance} type="button">
            Next
          </Button>
        ) : (
          <Button key="submit" type="submit">
            Send answers
          </Button>
        )}
      </div>
    </Form>
  )
}
