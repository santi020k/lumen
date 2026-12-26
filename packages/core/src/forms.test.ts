// @vitest-environment jsdom
import { afterEach, describe, expect, test as it, test } from 'vitest'

import {
  createLumenFormFailure,
  createLumenFormSuccess,
  getLumenFieldErrors,
  isLumenFieldErrorShown,
  normalizeLumenFormErrors,
  normalizeLumenSchemaIssues
} from './forms.js'

describe('form contracts', () => {
  it('distinguishes field names fields and form from structured error arrays', () => {
    const errors: Record<string, string[]> = { fields: [' Name error '], form: [' Global error '] }

    expect(normalizeLumenFormErrors(errors)).toEqual({
      fields: [{ message: 'Name error', name: 'fields' }],
      form: ['Global error']
    })
    expect(
      normalizeLumenFormErrors({
        fields: [{ message: ' Name error ', name: ' fields ' }],
        form: [' Global error ']
      })
    ).toEqual({
      fields: [{ message: 'Name error', name: 'fields' }],
      form: ['Global error']
    })
  })

  it('reads structured errors that leave out form or give it as one message', () => {
    const fields = [{ message: 'That email is taken.', name: 'email' }]

    expect(normalizeLumenFormErrors({ fields })).toEqual({ fields, form: [] })
    expect(normalizeLumenFormErrors({ fields, form: 'Try again.' })).toEqual({ fields, form: ['Try again.'] })
    expect(normalizeLumenFormErrors({ fields: [] })).toEqual({ fields: [], form: [] })
  })

  it('normalizes field and form errors in stable input order', () => {
    expect(
      normalizeLumenFormErrors({
        email: ['Email is required', 'Email is invalid'],
        form: 'Unable to save',
        name: 'Name is required',
        root: ['Try again later']
      })
    ).toEqual({
      fields: [
        { message: 'Email is required', name: 'email' },
        { message: 'Email is invalid', name: 'email' },
        { message: 'Name is required', name: 'name' }
      ],
      form: ['Unable to save', 'Try again later']
    })
  })

  it('removes empty errors and preserves optional field metadata', () => {
    const errors = normalizeLumenFormErrors([
      { code: 'required', controlId: 'email', message: ' Email is required ', name: ' email ' },
      { message: ' ', name: 'ignored' }
    ])

    expect(errors).toEqual({
      fields: [
        {
          code: 'required',
          controlId: 'email',
          message: 'Email is required',
          name: 'email'
        }
      ],
      form: []
    })
    expect(getLumenFieldErrors(errors, 'email')).toHaveLength(1)
  })

  it('normalizes record field names consistently while retaining exact form-error routing', () => {
    const input = {
      '   ': 'Discard this error',
      ' email ': ' Invalid email ',
      email: ' Email is required ',
      form: ' Global error ',
      root: [' Root error '],
      ' form ': ' Field named form ',
      ' root ': ' Field named root '
    }
    const errors = normalizeLumenFormErrors(input)

    expect(errors).toEqual({
      fields: [
        { name: 'email', message: 'Invalid email' },
        { name: 'email', message: 'Email is required' },
        { name: 'form', message: 'Field named form' },
        { name: 'root', message: 'Field named root' }
      ],
      form: ['Global error', 'Root error']
    })
    expect(normalizeLumenFormErrors(errors)).toEqual(errors)
    expect(input[' email ']).toBe(' Invalid email ')
  })

  it('creates discriminated success and failure results', () => {
    expect(createLumenFormSuccess({ id: 'profile-1' })).toEqual({
      data: { id: 'profile-1' },
      success: true
    })
    expect(createLumenFormFailure({ email: 'Email is required' })).toEqual({
      errors: {
        fields: [{ message: 'Email is required', name: 'email' }],
        form: []
      },
      success: false
    })
  })
})

test('retains other field errors when record discriminator arrays are empty', () => {
  const input: Record<string, readonly string[] | string> = {
    email: ' Email is invalid ',
    fields: [],
    form: []
  }
  expect(normalizeLumenFormErrors(input)).toEqual({
    fields: [{ name: 'email', message: 'Email is invalid' }],
    form: []
  })
})

test('retains populated structured errors when extra metadata is present', () => {
  const input = { fields: [{ name: 'email', message: 'Invalid' }], form: [], metadata: 'ignored' }
  expect(normalizeLumenFormErrors(input)).toEqual({
    fields: [{ name: 'email', message: 'Invalid' }],
    form: []
  })
})

describe('normalizeLumenSchemaIssues', () => {
  it('maps Standard Schema issue paths to field names and path-less issues to the form', () => {
    const errors = normalizeLumenSchemaIssues(
      [
        { message: ' Enter an email. ', path: ['email'] },
        { message: 'Add a name.', path: ['contacts', { key: 0 }, 'name'] },
        { message: 'Dates overlap.' },
        { message: 'Unsupported key.', path: [Symbol('meta')] },
        { message: '   ', path: ['ignored'] }
      ],
      name => (name === 'email' ? 'signup-email' : undefined)
    )

    expect(errors).toEqual({
      fields: [
        { controlId: 'signup-email', message: 'Enter an email.', name: 'email' },
        { message: 'Add a name.', name: 'contacts.0.name' }
      ],
      form: ['Dates overlap.', 'Unsupported key.']
    })
  })

  it('accepts missing issues and bounds adversarial input', () => {
    expect(normalizeLumenSchemaIssues(undefined)).toEqual({ fields: [], form: [] })

    const issues = Array.from({ length: 10_000 }, (_, index) => ({
      message: 'Too long.',
      path: Array.from({ length: 1000 }, () => `segment${index}`)
    }))

    const errors = normalizeLumenSchemaIssues(issues)

    expect(errors.fields).toHaveLength(0)
    expect(errors.form).toHaveLength(500)
  })

  it('keeps paths up to the segment cap and moves longer paths to the form', () => {
    const atCap = Array.from({ length: 32 }, (_, index) => `s${index}`)
    const overCap = [...atCap, 'leaf']

    const errors = normalizeLumenSchemaIssues([
      { message: 'At cap.', path: atCap },
      { message: 'Over cap.', path: overCap }
    ])

    expect(errors.fields).toEqual([{ message: 'At cap.', name: atCap.join('.') }])
    expect(errors.form).toEqual(['Over cap.'])
    expect(errors.fields.some(error => error.message === 'Over cap.')).toBe(false)
  })
})

describe('isLumenFieldErrorShown', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  const control = (markup: string): HTMLElement => {
    document.body.innerHTML = markup

    const element = document.querySelector<HTMLElement>('#email')

    if (!element) throw new Error('Expected the email control')

    return element
  }

  it('reports a visible error message in the control field', () => {
    expect(
      isLumenFieldErrorShown(
        control('<div class="ui-field"><input id="email"><p class="ui-field__error">Enter an email address.</p></div>')
      )
    ).toBe(true)
  })

  it('finds the message from a control nested deeper in the field', () => {
    expect(
      isLumenFieldErrorShown(
        control(
          '<div data-ui-field><span class="ui-input-group"><input id="email"></span><p data-ui-field-error>Required.</p></div>'
        )
      )
    ).toBe(true)
  })

  it('ignores a hidden error or one inside a hidden region', () => {
    expect(
      isLumenFieldErrorShown(
        control('<div class="ui-field"><input id="email"><p class="ui-field__error" hidden>Required.</p></div>')
      )
    ).toBe(false)
    expect(
      isLumenFieldErrorShown(
        control(
          '<div class="ui-field"><input id="email"><div hidden><p class="ui-field__error">Required.</p></div></div>'
        )
      )
    ).toBe(false)
  })

  it('ignores an empty or whitespace-only error', () => {
    expect(
      isLumenFieldErrorShown(control('<div class="ui-field"><input id="email"><p class="ui-field__error"></p></div>'))
    ).toBe(false)
    expect(
      isLumenFieldErrorShown(
        control('<div class="ui-field"><input id="email"><p class="ui-field__error">\n   </p></div>')
      )
    ).toBe(false)
  })

  it('returns false for a control outside any field', () => {
    expect(
      isLumenFieldErrorShown(control('<form><input id="email"><p class="ui-field__error">Required.</p></form>'))
    ).toBe(false)
  })

  it('reads the Elements field and error tags', () => {
    expect(
      isLumenFieldErrorShown(
        control('<lumen-field><input id="email"><lumen-field-error>Required.</lumen-field-error></lumen-field>')
      )
    ).toBe(true)
  })
})
