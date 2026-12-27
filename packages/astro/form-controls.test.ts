// @vitest-environment jsdom
import { afterEach, describe, expect, test as it } from 'vitest'

import { initDateRangePickers } from './runtime/features/date-range.js'
import { initMentions } from './runtime/features/mentions.js'
import { initInputOtpFields } from './runtime/features/otp.js'
import { initPasswordFields } from './runtime/features/password.js'
import { initRatings } from './runtime/features/rating.js'
import { initSelects } from './runtime/features/select.js'
import { initTagGroups } from './runtime/features/tags.js'
import { initTransfers } from './runtime/features/transfer.js'
import { initTreeSelects } from './runtime/features/tree-select.js'

afterEach(() => {
  document.body.replaceChildren()
})

const settle = () =>
  new Promise(resolve => {
    setTimeout(resolve, 0)
  })

const query = <Target extends Element>(selector: string, type: new () => Target): Target => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector} to match ${type.name}`)

  return element
}

const press = (target: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init })

  target.dispatchEvent(event)

  return event
}

describe('DateRangePicker', () => {
  it('keeps the limits of the page and follows a form reset', async () => {
    document.body.innerHTML = `<form><div data-ui-date-range-picker>
      <input id="start" max="2027-12-31" min="2027-01-01" type="date" value="2027-03-10">
      <input id="end" max="2027-12-31" type="date">
    </div></form>`
    initDateRangePickers(document)

    const start = query('#start', HTMLInputElement)
    const end = query('#end', HTMLInputElement)

    expect(end.min).toBe('2027-03-10')

    end.value = '2027-04-02'
    end.dispatchEvent(new Event('change', { bubbles: true }))
    expect(start.max).toBe('2027-04-02')
    expect(start.min).toBe('2027-01-01')

    query('form', HTMLFormElement).reset()
    await settle()
    expect(start.max).toBe('2027-12-31')
    expect(end.max).toBe('2027-12-31')
    expect(query('[data-ui-date-range-picker]', HTMLElement).dataset.rangeState).toBe('selecting-end')
  })
})

describe('Select', () => {
  const mount = () => {
    document.body.innerHTML = `<div data-ui-select>
      <select data-ui-select-native><option value="a">Alpha</option></select>
      <div data-ui-select-control hidden>
        <button data-ui-select-trigger type="button"><span data-ui-select-value></span></button>
        <div data-ui-select-list hidden></div>
      </div>
    </div>`
    initSelects(document)

    return {
      list: query('[data-ui-select-list]', HTMLElement),
      native: query('select', HTMLSelectElement),
      options: () => [...document.querySelectorAll<HTMLElement>('[data-ui-select-option]')],
      trigger: query('[data-ui-select-trigger]', HTMLButtonElement)
    }
  }

  it('offers options that arrive after setup by pointer and keyboard', async () => {
    const { native, options, trigger } = mount()

    native.append(new Option('Beta', 'b'), new Option('Gamma', 'c'))
    await settle()
    expect(options().map(option => option.textContent)).toEqual(['Alpha', 'Beta', 'Gamma'])

    trigger.click()
    options()[1]?.click()
    expect(native.value).toBe('b')
    expect(trigger.textContent.trim()).toBe('Beta')

    press(trigger, 'ArrowDown')
    expect(document.activeElement).toBe(options()[2])
    press(options()[2] ?? trigger, 'Enter')
    expect(native.value).toBe('c')
    expect(document.activeElement).toBe(trigger)
  })

  it('stays open on the focused option while its list is refreshed', async () => {
    const { list, native, options, trigger } = mount()

    press(trigger, 'Enter')
    expect(document.activeElement).toBe(options()[0])

    native.append(new Option('Beta', 'b'))
    await settle()
    expect(list.hidden).toBe(false)
    expect(document.activeElement).toBe(options()[0])
  })
})

describe('InputOTP', () => {
  const mount = (value: string) => {
    document.body.innerHTML = `<div data-ui-input-otp data-ui-input-otp-length="4">
      <input data-ui-input-otp-native inputmode="numeric" maxlength="4" value="${value}">
      <div data-ui-input-otp-segments hidden>${'<button data-ui-input-otp-segment type="button"><span data-ui-input-otp-char></span></button>'.repeat(4)}</div>
    </div>`
    initInputOtpFields(document)

    return {
      input: query('input', HTMLInputElement),
      root: query('[data-ui-input-otp]', HTMLElement),
      segments: [...document.querySelectorAll('button')]
    }
  }

  const selection = (input: HTMLInputElement) => [input.selectionStart, input.selectionEnd]

  it('selects a filled digit so a full code can be corrected', () => {
    const { input, segments } = mount('1234')

    segments[1]?.click()
    expect(selection(input)).toEqual([1, 2])

    input.setSelectionRange(2, 2)
    press(input, '9')
    expect(selection(input)).toEqual([2, 3])

    // A character the code can't contain must not erase a digit.
    input.setSelectionRange(2, 2)
    press(input, 'x')
    expect(selection(input)).toEqual([2, 2])
  })

  it('keeps the text of unchanged digits, so Safari reports a click on them', () => {
    const { input, segments } = mount('1234')
    const digit = segments[1]?.firstElementChild?.firstChild

    input.focus()
    input.blur()
    expect(segments[1]?.firstElementChild?.firstChild).toBe(digit)
  })

  it('leaves shortcuts and text selection to the browser', () => {
    const { input } = mount('1234')

    input.focus()
    expect(press(input, 'ArrowLeft', { shiftKey: true }).defaultPrevented).toBe(false)
    expect(press(input, 'ArrowLeft', { metaKey: true }).defaultPrevented).toBe(false)
    expect(press(input, 'ArrowLeft').defaultPrevented).toBe(true)
  })

  it('keeps the caret in place when it drops an invalid character', () => {
    const { input } = mount('12')

    input.focus()
    input.value = '1x2'
    input.setSelectionRange(2, 2)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(input.value).toBe('12')
    expect(selection(input)).toEqual([1, 1])
  })

  it('keeps the code when the pasted text has no digits', () => {
    const { input } = mount('1234')
    const paste = new Event('paste', { bubbles: true, cancelable: true })

    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => 'hello' } })
    input.dispatchEvent(paste)
    expect(paste.defaultPrevented).toBe(true)
    expect(input.value).toBe('1234')
  })

  it('shows validation and availability changes on the segments', async () => {
    const { input, root, segments } = mount('12')

    input.setAttribute('aria-invalid', 'true')
    input.disabled = true
    await settle()
    expect(root.dataset.invalid).toBe('true')
    expect(segments.every(segment => segment.disabled)).toBe(true)
  })
})

describe('PasswordField', () => {
  const mount = () => {
    document.body.innerHTML = `<form><div data-ui-password-field>
      <input type="password"><button data-ui-password-toggle type="button"></button>
    </div></form>`
    initPasswordFields(document)

    return {
      form: query('form', HTMLFormElement),
      input: query('input', HTMLInputElement),
      toggle: query('[data-ui-password-toggle]', HTMLButtonElement)
    }
  }

  it('hides the password on an accepted submission only', () => {
    const { form, input, toggle } = mount()
    const submit = () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

    toggle.click()
    form.addEventListener(
      'submit',
      event => {
        event.preventDefault()
      },
      { once: true }
    )
    submit()
    expect(input.type).toBe('text')

    submit()
    expect(input.type).toBe('password')
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
  })

  it('disables the toggle with its input', async () => {
    const { input, toggle } = mount()

    input.disabled = true
    await settle()
    expect(toggle.disabled).toBe(true)

    input.disabled = false
    await settle()
    expect(toggle.disabled).toBe(false)
  })
})

describe('Transfer', () => {
  const item = (value: string) =>
    `<li class="ui-transfer__item"><input data-ui-transfer-item type="checkbox" value="${value}"></li>`

  it('submits the selected items and restores the first arrangement on reset', async () => {
    document.body.innerHTML = `<form><div data-ui-transfer data-ui-transfer-name="team">
      <ul data-side="source" data-ui-transfer-list>${item('ana')}${item('ben')}</ul>
      <button data-ui-transfer-move="target" type="button"></button>
      <button data-ui-transfer-move="source" type="button"></button>
      <ul data-side="target" data-ui-transfer-list>${item('cho')}</ul>
    </div></form>`
    initTransfers(document)

    const form = query('form', HTMLFormElement)
    const team = () => new FormData(form).getAll('team')

    expect(team()).toEqual(['cho'])

    query('[value="ana"]', HTMLInputElement).checked = true
    query('[data-ui-transfer-move="target"]', HTMLButtonElement).click()
    expect(team()).toEqual(['cho', 'ana'])

    query('[data-side="target"]', HTMLElement).insertAdjacentHTML('beforeend', item('dee'))
    await settle()
    expect(team()).toEqual(['cho', 'ana', 'dee'])

    form.reset()
    await settle()
    expect(team()).toEqual(['cho', 'dee'])
    expect(
      [...document.querySelectorAll<HTMLInputElement>('[data-side="source"] input')].map(input => input.value)
    ).toEqual(['ana', 'ben'])
  })

  it('leaves a Transfer another adapter owns alone', () => {
    document.body.innerHTML = '<div data-ui-owner="react" data-ui-transfer></div>'
    initTransfers(document)
    expect(query('[data-ui-transfer]', HTMLElement).dataset.uiBound).toBeUndefined()
  })
})

describe('TreeSelect', () => {
  it('marks the selected item and returns to the first value on reset', async () => {
    document.body.innerHTML = `<form><div data-ui-tree-select>
      <button data-ui-trigger type="button"><span data-ui-tree-select-value>Alpha</span></button>
      <div data-ui-panel>
        <button aria-selected="true" data-active="true" data-value="a" type="button">Alpha</button>
        <button aria-selected="false" data-active="false" data-value="b" type="button">Beta</button>
      </div>
      <input data-ui-tree-select-input name="area" type="hidden" value="a">
    </div></form>`
    initTreeSelects(document)

    const form = query('form', HTMLFormElement)
    const label = query('[data-ui-tree-select-value]', HTMLElement)
    const state = () =>
      [...document.querySelectorAll<HTMLElement>('[data-value]')].map(item => [
        item.dataset.active,
        item.getAttribute('aria-selected')
      ])

    query('[data-value="b"]', HTMLButtonElement).click()
    expect(new FormData(form).get('area')).toBe('b')
    expect(state()).toEqual([
      ['false', 'false'],
      ['true', 'true']
    ])

    form.reset()
    await settle()
    expect(new FormData(form).get('area')).toBe('a')
    expect(label.textContent).toBe('Alpha')
    expect(state()).toEqual([
      ['true', 'true'],
      ['false', 'false']
    ])
  })
})

describe('TagGroup', () => {
  const tag = (value: string) =>
    `<span data-ui-tag data-value="${value}" role="listitem">${value} <button data-ui-tag-remove id="${value}" type="button">Remove</button></span>`

  it('removes tags added later and keeps keyboard focus in the group', () => {
    document.body.innerHTML = `<div class="ui-tag-group" role="list">${tag('ana')}${tag('ben')}</div>`
    initTagGroups(document)

    const root = query('.ui-tag-group', HTMLElement)
    const remove = (id: string) => {
      const button = query(`#${id}`, HTMLButtonElement)

      button.focus()
      button.click()
    }

    root.insertAdjacentHTML('beforeend', tag('cho'))
    remove('ben')
    expect(document.activeElement).toBe(query('#cho', HTMLButtonElement))
    remove('cho')
    expect(document.activeElement).toBe(query('#ana', HTMLButtonElement))
    remove('ana')
    expect(root.querySelector('[data-ui-tag]')).toBeNull()
    expect(document.activeElement).toBe(root)
  })

  it('keeps the tag when a handler cancels the click', () => {
    document.body.innerHTML = `<div class="ui-tag-group" role="list">${tag('ana')}</div>`
    initTagGroups(document)

    const button = query('#ana', HTMLButtonElement)

    button.addEventListener('click', event => {
      event.preventDefault()
    })
    button.click()
    expect(document.querySelector('[data-ui-tag]')).not.toBeNull()
  })
})

describe('Mentions', () => {
  it('suggests names in any script and ignores email addresses', () => {
    document.body.innerHTML = `<div data-ui-mentions>
      <textarea data-ui-mentions-input></textarea>
      <div data-ui-mentions-list hidden><button data-ui-mentions-option data-value="josé" type="button">José</button></div>
    </div>`
    initMentions(document)

    const input = query('textarea', HTMLTextAreaElement)
    const list = query('[data-ui-mentions-list]', HTMLElement)
    const type = (value: string) => {
      input.value = value
      input.setSelectionRange(value.length, value.length)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }

    type('write to ana@jos')
    expect(list.hidden).toBe(true)

    type('Hi @josé')
    expect(list.hidden).toBe(false)
    press(input, 'Enter')
    expect(input.value).toBe('Hi @josé ')
  })
})

describe('Rating', () => {
  const mount = (value: number, attributes = 'data-readonly="false"') => {
    document.body.innerHTML = `<form><lumen-rating data-ui-rating data-value="${value}" ${attributes}>
      ${'<button class="ui-rating__star" type="button"></button>'.repeat(5)}
      <input data-ui-rating-input name="score" type="hidden" value="${value}">
    </lumen-rating></form>`
    initRatings(document)

    const form = query('form', HTMLFormElement)
    const stars = [...document.querySelectorAll<HTMLButtonElement>('.ui-rating__star')]

    return {
      active: () => stars.filter(star => star.dataset.active === 'true').length,
      checked: () => stars.findIndex(star => star.getAttribute('aria-checked') === 'true') + 1,
      form,
      root: query('lumen-rating', HTMLElement),
      score: () => new FormData(form).get('score'),
      stars,
      tabStops: () => stars.flatMap((star, index) => (star.tabIndex === 0 ? [index + 1] : []))
    }
  }

  it('selects a star by click and submits it', () => {
    const { active, checked, root, score, stars, tabStops } = mount(0)
    const changes: unknown[] = []

    root.addEventListener('change', event => changes.push(event instanceof CustomEvent && event.detail))
    expect(root.getAttribute('role')).toBe('radiogroup')
    expect(score()).toBeNull()
    expect(tabStops()).toEqual([1])

    stars[3]?.click()
    stars[3]?.click()
    expect([active(), checked(), score()]).toEqual([4, 4, '4'])
    expect(tabStops()).toEqual([4])
    expect(changes).toEqual([{ value: 4 }])
  })

  it('moves with the keys of a radio group, following the reading direction', () => {
    const { checked, root, stars } = mount(4)

    stars[3]?.focus()
    press(stars[3] ?? root, 'ArrowRight')
    expect(checked()).toBe(5)
    expect(document.activeElement).toBe(stars[4])

    press(stars[4] ?? root, 'ArrowRight')
    expect(checked()).toBe(1)
    press(stars[0] ?? root, 'End')
    expect(checked()).toBe(5)

    root.style.direction = 'rtl'
    press(stars[4] ?? root, 'ArrowRight')
    expect(checked()).toBe(4)
    expect(press(stars[3] ?? root, 'ArrowRight', { altKey: true }).defaultPrevented).toBe(false)
  })

  it('returns to its first score on reset and follows scores set by the page', async () => {
    const { active, form, root, score, stars } = mount(2)

    stars[4]?.click()
    form.reset()
    await settle()
    expect([active(), score()]).toEqual([2, '2'])

    root.dataset.value = '3'
    await settle()
    expect([active(), score()]).toEqual([3, '3'])
  })

  it('leaves a read-only rating without behavior', () => {
    const { root, stars } = mount(4, 'data-readonly="true"')

    stars[0]?.click()
    expect(root.dataset.uiBound).toBeUndefined()
    expect(root.dataset.value).toBe('4')
  })
})
