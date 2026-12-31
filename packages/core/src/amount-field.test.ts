// @vitest-environment jsdom

import { describe, expect, test as it, test } from 'vitest'

import {
  createLumenAmountFieldController,
  formatLumenAmountDraft,
  getLumenAmountRangeState,
  getLumenAmountValue,
  parseLumenAmountDraft
} from './amount-field.js'

describe('exact amount presentation', () => {
  it('formats large values without floating-point rounding', () => {
    const draft = '9007199254740993123456789.05'

    expect(formatLumenAmountDraft(draft)).toBe('9,007,199,254,740,993,123,456,789.05')
    expect(parseLumenAmountDraft(formatLumenAmountDraft(draft))).toBe(draft)
    expect(getLumenAmountValue(draft)).toBe(draft)
  })

  it.each(['en-US', 'es-CO', 'de-DE', 'hi-IN', 'ar-EG'])(
    'round trips locale %s including exact fraction zeroes',
    locale => {
      const options = { locale, allowNegative: true }
      const formatted = formatLumenAmountDraft('-1234567.50', options)

      expect(parseLumenAmountDraft(formatted, options)).toBe('-1234567.50')
    }
  )

  it('preserves clearing and intermediate drafts without a submittable amount', () => {
    for (const draft of ['', '-', '1.', '-0.']) {
      expect(formatLumenAmountDraft(draft, { allowNegative: true })).toBe(draft)
      expect(getLumenAmountValue(draft)).toBeUndefined()
    }

    expect(parseLumenAmountDraft('.5')).toBe('0.5')
  })

  it.each(['1,23', '1e3', '$ 12', '12abc', '1.234', '--12', '-12', '9'.repeat(10000)])(
    'rejects unsupported or ambiguous paste %s',
    source => {
      expect(parseLumenAmountDraft(source)).toBeUndefined()
    }
  )

  it.each([
    ['en-US', '1.2,3'],
    ['en-US', '1.2,,3'],
    ['es-CO', '1,2.3'],
    ['es-CO', '1,2..3']
  ])('rejects fractional group separators in %s paste %s', (locale, source) => {
    expect(parseLumenAmountDraft(source, { locale })).toBeUndefined()
  })

  it('permits temporary group disruption while editing and never truncates precision', () => {
    expect(parseLumenAmountDraft('1,23', {}, false)).toBe('123')
    expect(parseLumenAmountDraft('1.2', { fractionDigits: 0 })).toBeUndefined()
    expect(() => formatLumenAmountDraft('1', { fractionDigits: 21 })).toThrow(RangeError)
  })

  it('synchronizes native form values, caret, composition, validity, reset and disposal', async () => {
    const form = document.createElement('form')
    const root = document.createElement('span')

    root.setAttribute('default-value', '1234')

    root.innerHTML =
      '<input data-ui-amount-input required aria-label="Amount"><input data-ui-amount-value type="hidden" name="amount">'

    form.append(root)

    document.body.append(form)

    const input = root.querySelector('input')

    if (!input) throw new Error('Missing amount input')

    const changes: string[] = []
    const controller = createLumenAmountFieldController(root, detail => {
      changes.push(detail.draft)
    })

    expect(input.value).toBe('1,234')
    expect(new FormData(form).get('amount')).toBe('1234')

    input.value = '12,934'

    input.setSelectionRange(3, 3)

    input.dispatchEvent(new InputEvent('input', { inputType: 'insertText' }))

    expect(input.selectionStart).toBe(2)
    expect(new FormData(form).get('amount')).toBe('12934')

    input.value = '1,23'

    input.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste' }))

    expect(input.value).toBe('12,934')
    expect(input.validity.customError).toBe(true)

    input.dispatchEvent(new CompositionEvent('compositionstart'))

    input.value = '9'

    input.dispatchEvent(new InputEvent('input'))

    expect(new FormData(form).get('amount')).toBe('12934')

    input.dispatchEvent(new CompositionEvent('compositionend'))

    expect(new FormData(form).get('amount')).toBe('9')

    input.value = '1.'

    input.dispatchEvent(new InputEvent('input'))

    expect(form.checkValidity()).toBe(false)
    expect(new FormData(form).get('amount')).toBe('')

    form.reset()

    await new Promise<void>(resolve => {
      setTimeout(resolve, 0)
    })

    expect(input.value).toBe('1,234')
    expect(form.checkValidity()).toBe(true)

    controller.destroy()

    input.value = '5'

    input.dispatchEvent(new InputEvent('input'))

    expect(changes.at(-1)).toBe('1234')

    form.remove()
  })
})

test('amount resets follow current external form ownership and respect cancellation and disposal', async () => {
  const container = document.createElement('div')

  container.innerHTML =
    '<form id="amount-a"></form><form id="amount-b"></form><span default-value="1"><input data-ui-amount-input form="amount-a"><input data-ui-amount-value type="hidden" form="amount-a"></span>'

  document.body.append(container)

  const root = container.querySelector('span')
  const input = container.querySelector('input')
  const submission = container.querySelector<HTMLInputElement>('[data-ui-amount-value]')
  const a = container.querySelector<HTMLFormElement>('#amount-a')
  const b = container.querySelector<HTMLFormElement>('#amount-b')

  if (!root || !input || !submission || !a || !b) throw new Error('Missing amount ownership fixture')

  const controller = createLumenAmountFieldController(root)
  const settle = () => new Promise<void>(resolve => setTimeout(resolve, 0))

  try {
    input.setAttribute('form', 'amount-b')

    submission.setAttribute('form', 'amount-b')

    controller.setValue('9')

    a.reset()

    await settle()

    expect(submission.value).toBe('9')

    b.reset()

    await settle()

    expect(input.value).toBe('1')

    expect(submission.value).toBe('1')

    controller.setValue('7')

    b.addEventListener(
      'reset',
      event => {
        event.preventDefault()
      },
      { once: true }
    )

    b.reset()

    await settle()

    expect(submission.value).toBe('7')

    controller.setValue('8')

    b.reset()

    controller.destroy()

    await settle()

    expect(submission.value).toBe('8')
  } finally {
    controller.destroy()

    container.remove()
  }
})

test.each([false, true])('amount edits honor disabled fieldset state and first legend=%s', legend => {
  const fieldset = document.createElement('fieldset')

  fieldset.disabled = true

  fieldset.innerHTML =
    '<legend></legend><span default-value="1"><input data-ui-amount-input><input data-ui-amount-value type="hidden"></span>'

  const root = fieldset.querySelector('span')
  const input = fieldset.querySelector('input')
  const submission = fieldset.querySelector<HTMLInputElement>('[data-ui-amount-value]')
  const firstLegend = fieldset.querySelector('legend')

  if (!root || !input || !submission || !firstLegend) throw new Error('Missing disabled amount fixture')

  if (legend) firstLegend.append(root)

  document.body.append(fieldset)

  const changes: string[] = []
  const controller = createLumenAmountFieldController(root, detail => changes.push(detail.draft))

  try {
    input.value = '3'

    input.dispatchEvent(new Event('input'))

    expect(submission.value).toBe(legend ? '3' : '1')

    expect(changes).toEqual(legend ? ['3'] : [])
  } finally {
    controller.destroy()

    fieldset.remove()
  }
})

test('invalid locale tags use deterministic English amount presentation and parsing', () => {
  const options = { locale: 'en_US' }

  expect(formatLumenAmountDraft('1234.50', options)).toBe('1,234.50')

  expect(parseLumenAmountDraft('1,234.50', options)).toBe('1234.50')

  const root = document.createElement('span')

  root.setAttribute('locale', 'en_US')

  root.setAttribute('default-value', '1234.50')

  root.innerHTML = '<input data-ui-amount-input><input data-ui-amount-value type="hidden">'

  const controller = createLumenAmountFieldController(root)

  try {
    expect(root.querySelector('input')?.value).toBe('1,234.50')
  } finally {
    controller.destroy()
  }
})

test('cached locale metadata keeps precision validation and survives eviction', () => {
  // Precision is validated per call even when the locale metadata is already cached.
  expect(parseLumenAmountDraft('1', { fractionDigits: 2 })).toBe('1')
  expect(() => parseLumenAmountDraft('not digits', { fractionDigits: 21 })).toThrow(RangeError)
  expect(() => formatLumenAmountDraft('1', { fractionDigits: -1 })).toThrow(RangeError)

  const german = { locale: 'de-DE', allowNegative: true }

  expect(parseLumenAmountDraft('-1.234,5', german)).toBe('-1234.5')

  // More locales than the cache holds evict the German entry; rebuilding it gives the same answers.
  for (let index = 0; index < 80; index += 1) formatLumenAmountDraft('1000', { locale: `en-x-a${index}` })

  expect(parseLumenAmountDraft('-1.234,5', german)).toBe('-1234.5')
  expect(formatLumenAmountDraft('-1234.5', german)).toBe('-1.234,5')
  expect(formatLumenAmountDraft('1234.50', { locale: 'en_US' })).toBe('1,234.50')
})

test('amount refresh moves reset ownership and cannot resurrect a destroyed controller', async () => {
  const frame = document.createElement('iframe')
  const form = document.createElement('form')

  form.innerHTML =
    '<span default-value="1"><input data-ui-amount-input><input data-ui-amount-value type="hidden"></span>'

  document.body.append(form, frame)

  const destination = frame.contentDocument
  const root = form.querySelector('span')
  const input = form.querySelector('input')
  const submission = form.querySelector<HTMLInputElement>('[data-ui-amount-value]')

  if (!destination || !root || !input || !submission) throw new Error('Missing amount refresh fixture')

  const controller = createLumenAmountFieldController(root)
  const settle = () => new Promise<void>(resolve => setTimeout(resolve, 0))

  try {
    controller.setValue('9.')

    form.reset()

    destination.body.append(destination.adoptNode(form))

    controller.refresh()

    await settle()

    expect(submission.value).toBe('')

    controller.setValue('8')

    form.reset()

    await settle()

    expect(submission.value).toBe('1')

    controller.setValue('7')

    controller.destroy()

    controller.refresh()

    form.reset()

    await settle()

    expect(submission.value).toBe('7')
  } finally {
    controller.destroy()

    form.remove()

    frame.remove()
  }
})

test('parses native Intl grouped negative amounts in RTL locales and ASCII-minus grouped sv-SE', () => {
  for (const locale of ['ar-EG', 'ar-SA', 'fa-IR', 'he-IL']) {
    const formatted = new Intl.NumberFormat(locale).format(-1234.45)

    expect(parseLumenAmountDraft(formatted, { allowNegative: true, locale })).toBe('-1234.45')
  }

  expect(parseLumenAmountDraft('-1\u00a0234', { allowNegative: true, locale: 'sv-SE' })).toBe('-1234')
  expect(parseLumenAmountDraft('-1\u00a0234,50', { allowNegative: true, locale: 'sv-SE' })).toBe('-1234.50')
  expect(
    parseLumenAmountDraft(new Intl.NumberFormat('ar-EG').format(-1234.45), { allowNegative: false, locale: 'ar-EG' })
  ).toBeUndefined()
  expect(parseLumenAmountDraft('\u061c-١٬٢٣', { allowNegative: true, locale: 'ar-EG' })).toBeUndefined()
  expect(parseLumenAmountDraft('\u061c-١٬٢٣٤٫٤٬٥', { allowNegative: true, locale: 'ar-EG' })).toBeUndefined()
})

test('places caret after leading decimal and preserves previous state on rejected setValue', () => {
  const root = document.createElement('span')

  root.setAttribute('allow-negative', '')
  root.innerHTML = '<input data-ui-amount-input><input data-ui-amount-value type="hidden">'
  document.body.append(root)

  const input = root.querySelector('input')
  const submission = root.querySelector<HTMLInputElement>('[data-ui-amount-value]')

  if (!input || !submission) throw new Error('Missing amount caret fixture')

  const controller = createLumenAmountFieldController(root)

  try {
    input.value = '.'
    input.setSelectionRange(1, 1)
    input.dispatchEvent(new InputEvent('input', { inputType: 'insertText' }))

    expect(input.value).toBe('0.')
    expect(input.selectionStart).toBe(2)

    input.value = '0.5'
    input.setSelectionRange(3, 3)
    input.dispatchEvent(new InputEvent('input', { inputType: 'insertText' }))

    expect(input.value).toBe('0.5')
    expect(submission.value).toBe('0.5')

    input.value = '-.'
    input.setSelectionRange(2, 2)
    input.dispatchEvent(new InputEvent('input', { inputType: 'insertText' }))

    expect(input.value).toBe('-0.')
    expect(input.selectionStart).toBe(3)

    controller.setValue('12.34')

    expect(() => {
      controller.setValue('invalid')
    }).toThrow(RangeError)
    expect(input.value).toBe('12.34')
    expect(submission.value).toBe('12.34')

    input.value = 'abc'
    input.dispatchEvent(new InputEvent('input', { inputType: 'insertText' }))

    expect(input.value).toBe('12.34')
    expect(submission.value).toBe('12.34')
  } finally {
    controller.destroy()
    root.remove()
  }
})

const mountAmount = (attributes: Record<string, string> = {}, inputAttributes = '') => {
  const form = document.createElement('form')
  const root = document.createElement('span')

  for (const [name, value] of Object.entries(attributes)) root.setAttribute(name, value)

  root.innerHTML = `<input data-ui-amount-input aria-label="Amount" ${inputAttributes}><input data-ui-amount-value type="hidden" name="amount">`

  form.append(root)

  document.body.append(form)

  const input = root.querySelector<HTMLInputElement>('[data-ui-amount-input]')
  const submission = root.querySelector<HTMLInputElement>('[data-ui-amount-value]')

  if (!input || !submission) throw new Error('Missing amount fixture')

  const controller = createLumenAmountFieldController(root)

  const edit = (value: string, caret: number, inputType: string, data?: string) => {
    input.value = value

    input.setSelectionRange(caret, caret)

    input.dispatchEvent(new InputEvent('input', { inputType, data: data ?? null }))
  }

  const dispose = () => {
    controller.destroy()

    form.remove()
  }

  return { controller, dispose, edit, form, input, root, submission }
}

describe('amount caret preservation', () => {
  it('keeps the caret after the typed digit when grouping shifts characters', () => {
    const { dispose, edit, input } = mountAmount({ 'default-value': '123' })

    try {
      // Typing "4" after "1" in "123" produces "1,423"; the caret follows the new digit.
      edit('1423', 2, 'insertText', '4')

      expect(input.value).toBe('1,423')
      expect(input.selectionStart).toBe(3)

      // Typing in the middle of a grouped value keeps significant-digit position.
      edit('1,4253', 5, 'insertText', '5')

      expect(input.value).toBe('14,253')
      expect(input.selectionStart).toBe(5)
    } finally {
      dispose()
    }
  })

  it('deleting a group separator removes the adjacent digit in either direction', () => {
    const { dispose, edit, input, submission } = mountAmount({ 'default-value': '1234567' })

    try {
      expect(input.value).toBe('1,234,567')

      // Backspace right after the second separator removes "4".
      edit('1,234567', 5, 'deleteContentBackward')

      expect(input.value).toBe('123,567')
      expect(submission.value).toBe('123567')
      expect(input.selectionStart).toBe(3)

      // Delete right before the separator removes the following digit "5".
      edit('123567', 3, 'deleteContentForward')

      expect(input.value).toBe('12,367')
      expect(input.selectionStart).toBe(4)
    } finally {
      dispose()
    }
  })

  it('drops leading zeros from the display without moving the caret past the typed digit', () => {
    const { dispose, edit, input } = mountAmount({ 'default-value': '0' })

    try {
      edit('05', 2, 'insertText', '5')

      expect(input.value).toBe('5')
      expect(input.selectionStart).toBe(1)
    } finally {
      dispose()
    }
  })

  it('pasting places the caret after the pasted digits and rejected input keeps the caret in place', () => {
    const { dispose, edit, input, submission } = mountAmount({ 'default-value': '5' })

    try {
      edit('12345', 4, 'insertFromPaste')

      expect(input.value).toBe('12,345')
      expect(input.selectionStart).toBe(5)

      edit('12,3x45', 5, 'insertText', 'x')

      expect(input.value).toBe('12,345')
      expect(submission.value).toBe('12345')
      expect(input.selectionStart).toBe(4)
      expect(input.validity.customError).toBe(true)
    } finally {
      dispose()
    }
  })

  it('a repeated decimal separator moves after the existing one in comma-decimal locales', () => {
    const { dispose, edit, input, submission } = mountAmount({ locale: 'es-CO', 'default-value': '1234.50' })

    try {
      expect(input.value).toBe('1.234,50')

      edit('1.2,34,50', 4, 'insertText', ',')

      expect(input.value).toBe('1.234,50')
      expect(submission.value).toBe('1234.50')
      expect(input.selectionStart).toBe(6)
      expect(input.validity.valid).toBe(true)

      // Deleting a fraction digit keeps the caret after the decimal separator.
      edit('1.234,5', 7, 'deleteContentBackward')

      expect(input.value).toBe('1.234,5')
      expect(input.selectionStart).toBe(7)
    } finally {
      dispose()
    }
  })
})

describe('amount range constraints', () => {
  it('compares exact decimal strings without floating-point conversion', () => {
    expect(getLumenAmountRangeState('10', { min: '10', max: '10.00' })).toBeUndefined()
    expect(getLumenAmountRangeState('9.99', { min: '10' })).toBe('rangeUnderflow')
    expect(getLumenAmountRangeState('-0', { min: '0' })).toBeUndefined()
    expect(getLumenAmountRangeState('-2', { min: '-1.5' })).toBe('rangeUnderflow')
    expect(getLumenAmountRangeState('-1', { min: '-1.5', max: '-0.5' })).toBeUndefined()
    expect(getLumenAmountRangeState('9007199254740993', { max: '9007199254740992' })).toBe('rangeOverflow')
    expect(getLumenAmountRangeState('00012.10', { max: '12.1' })).toBeUndefined()
    expect(getLumenAmountRangeState(undefined, { min: '1' })).toBeUndefined()
    expect(getLumenAmountRangeState('1.', { min: '5' })).toBeUndefined()
  })

  it.each(['abc', '1e3', '1.', '.5', '1,000'])('rejects incomplete bound %s', bound => {
    expect(() => getLumenAmountRangeState('1', { min: bound })).toThrow(RangeError)
    expect(() => getLumenAmountRangeState('1', { max: bound })).toThrow(RangeError)
  })

  it('sets localizable constraint validity and mirrors constraints onto the submitted input', () => {
    const { dispose, edit, form, input, submission } = mountAmount(
      {
        min: '1000',
        max: '5000.5',
        'default-value': '',
        'range-overflow-message': 'Máximo {max}.'
      },
      'required'
    )

    try {
      expect(submission.required).toBe(true)
      expect(submission.getAttribute('min')).toBe('1000')
      expect(submission.getAttribute('max')).toBe('5000.5')
      expect(input.validity.valueMissing).toBe(true)
      expect(form.checkValidity()).toBe(false)

      edit('999', 3, 'insertText', '9')

      expect(input.validationMessage).toBe('Enter an amount of at least 1,000.')
      expect(new FormData(form).get('amount')).toBe('999')

      edit('6000', 4, 'insertText', '0')

      expect(input.validationMessage).toBe('Máximo 5,000.5.')

      edit('5,000.5', 7, 'insertText', '5')

      expect(input.validity.valid).toBe(true)
      expect(form.checkValidity()).toBe(true)

      edit('', 0, 'deleteContentBackward')

      expect(input.validity.customError).toBe(false)
      expect(input.validity.valueMissing).toBe(true)
    } finally {
      dispose()
    }
  })

  it('throws for an invalid authored bound and omits absent bounds', () => {
    expect(() => mountAmount({ min: '1e3' })).toThrow(RangeError)

    for (const form of document.querySelectorAll('form')) form.remove()

    const { dispose, submission } = mountAmount()

    try {
      expect(submission.hasAttribute('min')).toBe(false)
      expect(submission.hasAttribute('max')).toBe(false)
      expect(submission.required).toBe(false)
    } finally {
      dispose()
    }
  })
})
