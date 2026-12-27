type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const controlsIn = (question: HTMLElement): Control[] => [
  ...question.querySelectorAll<Control>('input:not([type="hidden"]), select, textarea')
]

const firstInvalid = (question: HTMLElement | undefined): Control | undefined =>
  question ? controlsIn(question).find(control => !control.checkValidity()) : undefined

/**
 * Shows one question at a time. Without this script the form stays complete and usable, because
 * every question is visible and the submit button is always there.
 */
export const bindQuestionForm = (form: HTMLFormElement): (() => void) => {
  const questions = [...form.querySelectorAll<HTMLElement>('[data-question]')]
  const back = form.querySelector<HTMLElement>('[data-question-back]')
  const next = form.querySelector<HTMLElement>('[data-question-next]')
  const submit = form.querySelector<HTMLElement>('[data-question-submit]')
  const progress = form.querySelector<HTMLElement>('[data-question-progress]')
  const status = form.querySelector<HTMLElement>('[data-question-status]')

  if (!questions.length || !back || !next || !submit) throw new Error('Incomplete question form.')

  const listeners = new AbortController()
  const { signal } = listeners
  const nativeValidation = !form.noValidate
  let current = 0

  const show = (index: number, focus = true): void => {
    current = Math.max(0, Math.min(index, questions.length - 1))

    const last = current === questions.length - 1

    for (const [position, question] of questions.entries()) question.hidden = position !== current

    back.hidden = current === 0
    next.hidden = last
    submit.hidden = !last

    if (status) {
      status.textContent = (status.dataset.template ?? '{current} / {total}')
        .replace('{current}', String(current + 1))
        .replace('{total}', String(questions.length))
      status.hidden = false
    }

    if (progress) {
      const percentage = ((current + 1) / questions.length) * 100

      progress.setAttribute('aria-valuenow', String(Math.round(percentage)))
      if (progress.localName === 'lumen-progress') progress.setAttribute('value', String(percentage))
      progress
        .querySelector<HTMLElement>('[data-slot="progress-indicator"]')
        ?.style.setProperty('width', `${percentage}%`)
      progress.hidden = false
    }

    // Focus reads the question's legend, so moving on is announced without a second live region.
    const question = questions[current]
    const target =
      question && (controlsIn(question).find(control => control.matches(':checked')) ?? controlsIn(question)[0])

    if (focus) target?.focus()
  }

  const advance = (): void => {
    const invalid = firstInvalid(questions[current])

    if (invalid) invalid.reportValidity()
    else show(current + 1)
  }

  // The browser can't focus a required field inside a hidden question, so each step validates its own.
  form.noValidate = true

  back.addEventListener(
    'click',
    () => {
      show(current - 1)
    },
    { signal }
  )
  next.addEventListener('click', advance, { signal })

  // Browsers submit on Enter only when they find a native submit button, so handle the key here.
  form.addEventListener(
    'keydown',
    event => {
      if (event.key !== 'Enter' || event.isComposing || !(event.target instanceof HTMLInputElement)) return

      event.preventDefault()
      if (current < questions.length - 1) advance()
      else submit.click()
    },
    { signal }
  )

  form.addEventListener(
    'submit',
    event => {
      // Your own code can still request a submit early. Before the last question it means "next".
      if (current < questions.length - 1) {
        event.preventDefault()
        event.stopImmediatePropagation()
        advance()

        return
      }

      const index = questions.findIndex(question => firstInvalid(question))

      if (index === -1) return

      event.preventDefault()
      event.stopImmediatePropagation()
      show(index)
      firstInvalid(questions[index])?.reportValidity()
    },
    { capture: true, signal }
  )

  form.addEventListener(
    'reset',
    () => {
      show(0)
    },
    { signal }
  )

  show(0, false)

  return () => {
    listeners.abort()
    if (nativeValidation) form.noValidate = false
    for (const question of questions) question.hidden = false
    for (const control of [back, next, status, progress]) if (control) control.hidden = true
    submit.hidden = false
  }
}
