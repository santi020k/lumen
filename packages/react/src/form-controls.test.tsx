// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  DatePicker,
  DateRangePicker,
  FileUpload,
  InputOTP,
  Mentions,
  PasswordField,
  Rating,
  Transfer
} from './components.js'

let container: HTMLDivElement
let root: Root

const run = async (action: () => void) => {
  await act(async () => {
    action()
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

const query = <Target extends Element>(selector: string, type: new () => Target): Target => {
  const element = container.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector} to match ${type.name}`)

  return element
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await run(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

test('DateRangePicker keeps the limits of its date pickers and follows a form reset', async () => {
  await run(() => {
    root.render(
      <form>
        <DateRangePicker>
          <DatePicker aria-label="Start" defaultValue="2027-03-10" max="2027-12-31" min="2027-01-01" />
          <DatePicker aria-label="End" max="2027-12-31" />
        </DateRangePicker>
      </form>
    )
  })

  const [start, end] = container.querySelectorAll<HTMLInputElement>('[data-ui-date-picker-native]')

  if (!start || !end) throw new Error('Expected two date inputs')

  expect(end.min).toBe('2027-03-10')

  await run(() => {
    Reflect.set(HTMLInputElement.prototype, 'value', '2027-04-02', end)
    end.dispatchEvent(new Event('input', { bubbles: true }))
  })
  expect(start.max).toBe('2027-04-02')
  expect(start.min).toBe('2027-01-01')

  await run(() => {
    query('form', HTMLFormElement).reset()
  })
  expect(start.max).toBe('2027-12-31')
  expect(end.max).toBe('2027-12-31')
})

test('InputOTP lets a full code be corrected and shows validation on its segments', async () => {
  await run(() => {
    root.render(<InputOTP aria-label="Code" defaultValue="1234" length={4} />)
  })

  const input = query('input', HTMLInputElement)
  const press = (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init })

    input.dispatchEvent(event)

    return event
  }

  await run(() => {
    input.focus()
    input.setSelectionRange(2, 2)
    press('9')
  })
  expect([input.selectionStart, input.selectionEnd]).toEqual([2, 3])

  await run(() => {
    expect(press('ArrowLeft', { shiftKey: true }).defaultPrevented).toBe(false)
    expect(press('ArrowLeft', { metaKey: true }).defaultPrevented).toBe(false)
  })

  await run(() => {
    input.setAttribute('aria-invalid', 'true')
  })
  expect(query('[data-ui-input-otp]', HTMLElement).dataset.invalid).toBe('true')
})

test('PasswordField hides the password on an accepted submission and disables its toggle', async () => {
  let accept = false

  const render = (disabled: boolean) => {
    root.render(
      <form
        onSubmit={event => {
          if (!accept) event.preventDefault()
        }}
      >
        <PasswordField disabled={disabled} />
      </form>
    )
  }

  await run(() => {
    render(false)
  })

  const input = query('input', HTMLInputElement)
  const toggle = query('[data-ui-password-toggle]', HTMLButtonElement)
  const submit = () => {
    query('form', HTMLFormElement).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  }

  expect(input.getAttribute('spellcheck')).toBe('false')

  await run(() => {
    toggle.click()
  })
  await run(submit)
  expect(input.type).toBe('text')

  accept = true
  await run(submit)
  expect(input.type).toBe('password')

  await run(() => {
    render(true)
  })
  expect(toggle.disabled).toBe(true)
})

test('FileUpload applies accept to dropped files and says when some were left out', async () => {
  const onChange = vi.fn()

  await run(() => {
    root.render(<FileUpload accept="image/*" onChange={onChange} rejectedFilesLabel="Images only" />)
  })

  const zone = query('[data-ui-file-upload]', HTMLElement)
  const input = query('input', HTMLInputElement)
  let selected: File[] = []

  Object.defineProperty(input, 'files', {
    get: () => selected,
    set: (files: File[]) => {
      selected = files
    }
  })

  const drag = (type: string, files: File[]) => {
    const event = new Event(type, { bubbles: true, cancelable: true })

    Object.defineProperty(event, 'dataTransfer', { value: { files, types: ['Files'] } })
    input.dispatchEvent(event)

    return event
  }

  await run(() => {
    expect(drag('dragover', []).defaultPrevented).toBe(true)
  })
  expect(zone.dataset.state).toBe('drag-over')

  await run(() => {
    drag('drop', [new File(['a'], 'notes.txt', { type: 'text/plain' })])
  })
  expect(zone.dataset.state).toBe('idle')
  expect(query('[data-ui-file-upload-files]', HTMLElement).textContent).toBe('Images only')
  expect(onChange).not.toHaveBeenCalled()

  await run(() => {
    drag('drop', [new File(['a'], 'photo.png', { type: 'image/png' })])
  })
  expect(zone.dataset.state).toBe('selected')
  expect(query('[data-ui-file-upload-files]', HTMLElement).textContent).toBe('photo.png')
  expect(onChange).toHaveBeenCalledOnce()
})

test('Mentions suggests names in any script and ignores email addresses', async () => {
  await run(() => {
    root.render(<Mentions options={['josé']} />)
  })

  const input = query('textarea', HTMLTextAreaElement)
  const type = (value: string) => {
    Reflect.set(HTMLTextAreaElement.prototype, 'value', value, input)
    input.setSelectionRange(value.length, value.length)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  await run(() => {
    type('write to ana@jos')
  })
  expect(input.getAttribute('aria-expanded')).toBe('false')

  await run(() => {
    type('Hi @josé')
  })
  expect(input.getAttribute('aria-expanded')).toBe('true')

  await run(() => {
    input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' }))
  })
  expect(input.value).toBe('Hi @josé ')
})

test('Transfer is marked as owned by React', async () => {
  await run(() => {
    root.render(<Transfer name="team" />)
  })
  expect(query('[data-ui-transfer]', HTMLElement).dataset.uiOwner).toBe('react')
})

test('Rating selects a star by click and key, submits it and resets', async () => {
  const onValueChange = vi.fn()

  await run(() => {
    root.render(
      <form>
        <Rating aria-label="Rate" defaultValue={2} name="score" onValueChange={onValueChange} />
      </form>
    )
  })

  const form = query('form', HTMLFormElement)
  const stars = [...container.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
  const score = () => new FormData(form).get('score')
  const checked = () => stars.findIndex(star => star.getAttribute('aria-checked') === 'true') + 1

  expect([score(), checked()]).toEqual(['2', 2])

  await run(() => stars[3]?.click())
  expect([score(), checked()]).toEqual(['4', 4])

  await run(() => {
    stars[3]?.focus()
    stars[3]?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowRight' }))
  })
  expect([score(), checked()]).toEqual(['5', 5])
  expect(document.activeElement).toBe(stars[4])
  expect(stars.map(star => star.tabIndex)).toEqual([-1, -1, -1, -1, 0])
  expect(onValueChange.mock.calls).toEqual([[4], [5]])

  await run(() => {
    form.reset()
  })
  expect([score(), checked()]).toEqual(['2', 2])
})

test('Rating notifies its form only when the user changes the score', async () => {
  const seen: string[] = []
  const render = (value?: number) => {
    root.render(
      <form>
        <Rating aria-label="Rate" defaultValue={2} name="score" />
        <Rating aria-label="Fixed" name="fixed" onValueChange={() => undefined} value={value ?? 1} />
      </form>
    )
  }

  await run(() => {
    render()
  })

  const form = query('form', HTMLFormElement)

  for (const type of ['input', 'change']) {
    form.addEventListener(type, () => {
      const score = new FormData(form).get('score')

      if (typeof score !== 'string') throw new Error('Expected a rating value')

      seen.push(`${type}:${score}`)
    })
  }

  const stars = [...container.querySelectorAll<HTMLButtonElement>('[aria-label="Rate"] [role="radio"]')]

  expect(seen).toEqual([])

  await run(() => stars[3]?.click())
  expect(seen).toEqual(['input:4', 'change:4'])

  // The same star again, a reset and a new controlled value are not edits.
  await run(() => stars[3]?.click())
  await run(() => {
    form.reset()
  })
  await run(() => {
    render(3)
  })
  expect(seen).toEqual(['input:4', 'change:4'])

  await run(() => {
    stars[1]?.focus()
    stars[1]?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowRight' }))
  })
  expect(seen).toEqual(['input:4', 'change:4', 'input:3', 'change:3'])

  // A controlled Rating whose value the app keeps stays silent.
  await run(() => container.querySelectorAll<HTMLButtonElement>('[aria-label="Fixed"] [role="radio"]')[4]?.click())
  await run(() => {
    render(5)
  })
  expect(seen).toEqual(['input:4', 'change:4', 'input:3', 'change:3'])
})

test('Rating keeps a controlled score and presents a read-only one as an image', async () => {
  await run(() => {
    root.render(<Rating value={3} />)
  })
  await run(() => container.querySelectorAll('button')[4]?.click())
  expect(query('[data-ui-rating]', HTMLElement).dataset.value).toBe('3')

  await run(() => {
    root.render(<Rating max={5} readonly value={3} />)
  })

  const rating = query('[data-ui-rating]', HTMLElement)

  expect(rating.getAttribute('role')).toBe('img')
  expect(rating.getAttribute('aria-label')).toBe('3 out of 5')
  expect(container.querySelector('[role="radio"]')).toBeNull()
})

test('DateRangePicker applies the opposite endpoint to the open calendar', async () => {
  const change = vi.fn()
  await run(() => {
    root.render(
      <DateRangePicker onRangeChange={change}>
        <DatePicker aria-label="Start" defaultValue="2027-03-10" />
        <DatePicker aria-label="End" defaultValue="2027-03-15" min="2027-03-01" />
      </DateRangePicker>
    )
  })
  await run(() => {
    query('[data-range-part="end"] [data-ui-date-picker-trigger]', HTMLButtonElement).click()
  })
  const day = (date: string) => query(`[data-range-part="end"] [data-date="${date}"]`, HTMLElement)
  expect(day('2027-03-09').getAttribute('aria-disabled')).toBe('true')
  await run(() => {
    day('2027-03-09').click()
  })
  expect(change).not.toHaveBeenCalled()
  await run(() => {
    day('2027-03-10').click()
  })
  expect(change).toHaveBeenCalledWith({ start: '2027-03-10', end: '2027-03-10' })
})
