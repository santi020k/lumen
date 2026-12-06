// @vitest-environment jsdom
import { act, createRef, Fragment, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Popconfirm, type PopconfirmProps } from './components.js'

let container: HTMLDivElement
let root: Root

const run = async (action: () => void): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
    action()
  })
}

const element = (selector: string): HTMLElement => {
  const found = container.querySelector<HTMLElement>(selector)

  if (!found) throw new Error(`Missing ${selector}`)

  return found
}

const render = (
  props: PopconfirmProps = {},
  child: ReactNode = (
    <button id="trigger" type="button">
      Delete
    </button>
  )
) =>
  run(() => {
    root.render(<Popconfirm {...props}>{child}</Popconfirm>)
  })

const click = (selector: string) =>
  run(() => {
    element(selector).click()
  })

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
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('opens a named dialog from the real trigger, composes its ref and handler, and restores focus after confirmation', async () => {
  const triggerRef = createRef<HTMLButtonElement>()
  const onClick = vi.fn()
  const onConfirm = vi.fn()

  await render(
    { onConfirm, title: 'Delete this record?' },
    <button id="trigger" onClick={onClick} ref={triggerRef} type="button">
      Delete
    </button>
  )

  expect(triggerRef.current).toBe(element('#trigger'))
  expect(element('[role="dialog"]').hidden).toBe(true)
  expect(element('#trigger').getAttribute('aria-haspopup')).toBe('dialog')
  expect(element('#trigger').getAttribute('aria-controls')).toBe(element('[role="dialog"]').id)

  await click('#trigger')

  expect(onClick).toHaveBeenCalledOnce()
  expect(element('[role="dialog"]').hidden).toBe(false)
  expect(element('#trigger').getAttribute('aria-expanded')).toBe('true')
  expect(element('p').id).toBe(element('[role="dialog"]').getAttribute('aria-labelledby'))
  expect(document.activeElement).toBe(element('[data-ui-popconfirm-cancel]'))

  await click('[data-ui-popconfirm-confirm]')

  expect(onConfirm).toHaveBeenCalledOnce()
  expect(element('[role="dialog"]').hidden).toBe(true)
  expect(document.activeElement).toBe(element('#trigger'))
})

test('cancel and confirm callbacks can prevent closing without invoking the other action', async () => {
  const onCancel = vi.fn<NonNullable<PopconfirmProps['onCancel']>>(event => {
    event.preventDefault()
  })
  const onConfirm = vi.fn<NonNullable<PopconfirmProps['onConfirm']>>(event => {
    event.preventDefault()
  })

  await render({ defaultOpen: true, onCancel, onConfirm })
  await click('[data-ui-popconfirm-cancel]')

  expect(onCancel).toHaveBeenCalledOnce()
  expect(onConfirm).not.toHaveBeenCalled()
  expect(element('[role="dialog"]').hidden).toBe(false)

  await click('[data-ui-popconfirm-confirm]')

  expect(onConfirm).toHaveBeenCalledOnce()
  expect(element('[role="dialog"]').hidden).toBe(false)
})

test('controlled open state requests changes and only closes when the owner updates it', async () => {
  const onOpenChange = vi.fn()
  const onCancel = vi.fn()

  await render({ onCancel, onOpenChange, open: false })
  await click('#trigger')

  expect(onOpenChange).toHaveBeenCalledWith(true)
  expect(element('[role="dialog"]').hidden).toBe(true)

  await render({ onCancel, onOpenChange, open: true })
  await click('[data-ui-popconfirm-cancel]')

  expect(onCancel).toHaveBeenCalledOnce()
  expect(onOpenChange).toHaveBeenLastCalledWith(false)
  expect(element('[role="dialog"]').hidden).toBe(false)

  await render({ onCancel, onOpenChange, open: false })

  expect(element('[role="dialog"]').hidden).toBe(true)
  expect(document.activeElement).toBe(element('#trigger'))
})

test('Escape and outside presses dismiss without invoking cancel or confirm actions', async () => {
  const onCancel = vi.fn()
  const onConfirm = vi.fn()

  await render({ defaultOpen: true, onCancel, onConfirm })
  await run(() => {
    element('[data-ui-popconfirm-cancel]').dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })
    )
  })

  expect(element('[role="dialog"]').hidden).toBe(true)
  expect(document.activeElement).toBe(element('#trigger'))

  await click('#trigger')
  await run(() => {
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
  })

  expect(element('[role="dialog"]').hidden).toBe(true)
  expect(document.activeElement).toBe(element('#trigger'))
  expect(onCancel).not.toHaveBeenCalled()
  expect(onConfirm).not.toHaveBeenCalled()
})

test.each(['native', 'aria', 'root'] as const)(
  'ignores disabled %s triggers on click and keyboard activation',
  async mode => {
    await render(
      { disabled: mode === 'root' },
      <button aria-disabled={mode === 'aria' || undefined} disabled={mode === 'native'} id="trigger" type="button">
        Delete
      </button>
    )
    await click('#trigger')
    await run(() => {
      element('#trigger').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' }))
    })

    expect(element('[role="dialog"]').hidden).toBe(true)
  }
)

test.each([false, true])(
  'respects canceled trigger events and unwraps a single Fragment child (array: %s)',
  async wrapped => {
    const trigger = (
      <Fragment key="trigger">
        <button
          id="trigger"
          onClick={event => {
            event.preventDefault()
          }}
          onKeyDown={event => {
            event.preventDefault()
          }}
          type="button"
        >
          Delete
        </button>
      </Fragment>
    )

    await render({}, wrapped ? [trigger] : trigger)
    await click('#trigger')
    await run(() => {
      element('#trigger').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' }))
    })

    expect(element('[role="dialog"]').hidden).toBe(true)
    expect(element('#trigger').getAttribute('aria-haspopup')).toBe('dialog')
  }
)

test('wraps a text trigger in a native button', async () => {
  await run(() => {
    root.render(<Popconfirm>Delete record</Popconfirm>)
  })
  await click('[data-ui-trigger]')

  expect(element('[data-ui-trigger]').tagName).toBe('BUTTON')
  expect(element('[role="dialog"]').hidden).toBe(false)
})

test('wraps noninteractive trigger content in a keyboard-usable button', async () => {
  await render({}, <span>Delete record</span>)

  expect(element('[data-ui-trigger]').tagName).toBe('BUTTON')

  await run(() => {
    element('[data-ui-trigger]').dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' })
    )
  })

  expect(element('[role="dialog"]').hidden).toBe(false)
})

test('ignores same-line whitespace around a single trigger element', async () => {
  await run(() => {
    root.render(
      <Popconfirm>
        {' '}
        <button type="button">Delete</button>{' '}
      </Popconfirm>
    )
  })
  await click('[data-ui-trigger]')

  expect(element('[data-ui-trigger]').tagName).toBe('BUTTON')
  expect(element('[data-ui-trigger]').textContent).toBe('Delete')
  expect(element('[role="dialog"]').hidden).toBe(false)
})

test('joins interpolated text into one trigger label that opens and confirms', async () => {
  const name = 'record'
  const onConfirm = vi.fn()

  await run(() => {
    root.render(<Popconfirm onConfirm={onConfirm}>Delete {name}</Popconfirm>)
  })

  expect(container.querySelectorAll('[data-ui-trigger]')).toHaveLength(1)
  expect(element('[data-ui-trigger]').tagName).toBe('BUTTON')
  expect(element('[data-ui-trigger]').textContent).toBe('Delete record')

  await click('[data-ui-trigger]')

  expect(element('[role="dialog"]').hidden).toBe(false)

  await click('[data-ui-popconfirm-confirm]')

  expect(onConfirm).toHaveBeenCalledOnce()
  expect(element('[role="dialog"]').hidden).toBe(true)
  expect(document.activeElement).toBe(element('[data-ui-trigger]'))
})

test.each([0, 3])('labels the trigger with a number child and with text around it (%i)', async count => {
  await run(() => {
    root.render(<Popconfirm>{count}</Popconfirm>)
  })

  expect(element('[data-ui-trigger]').textContent).toBe(String(count))

  await run(() => {
    root.render(<Popconfirm>Delete {count} records</Popconfirm>)
  })

  expect(container.querySelectorAll('[data-ui-trigger]')).toHaveLength(1)
  expect(element('[data-ui-trigger]').textContent).toBe(`Delete ${count} records`)

  await click('[data-ui-trigger]')

  expect(element('[role="dialog"]').hidden).toBe(false)
})

test.each([null, undefined, false, true])('ignores %s siblings of text and element triggers', async empty => {
  const name = 'record'

  await run(() => {
    root.render(
      <Popconfirm>
        {empty}Delete {name}
        {empty}
      </Popconfirm>
    )
  })

  expect(container.querySelectorAll('[data-ui-trigger]')).toHaveLength(1)
  expect(element('[data-ui-trigger]').textContent).toBe('Delete record')

  await run(() => {
    root.render(
      <Popconfirm>
        {empty}
        <button id="trigger" type="button">
          Delete
        </button>
        {empty}
      </Popconfirm>
    )
  })

  expect(container.querySelectorAll('[data-ui-trigger]')).toHaveLength(1)
  expect(element('#trigger').getAttribute('aria-haspopup')).toBe('dialog')

  await click('#trigger')

  expect(element('[role="dialog"]').hidden).toBe(false)
})

test('rejects several element children and elements mixed with text', async () => {
  const name = 'record'
  const message = 'Popconfirm accepts one trigger element, or text and number children only.'

  await expect(
    run(() => {
      root.render(
        <Popconfirm>
          <button type="button">Delete</button>
          <button type="button">Archive</button>
        </Popconfirm>
      )
    })
  ).rejects.toThrow(message)

  await expect(
    run(() => {
      root.render(
        <Popconfirm>
          Delete <strong>{name}</strong>
        </Popconfirm>
      )
    })
  ).rejects.toThrow(message)
})

test('restores recorded panel focus if the browser moves focus to body as the dialog becomes hidden', async () => {
  await render({ open: true })

  expect(document.activeElement).toBe(element('[data-ui-popconfirm-cancel]'))

  await run(() => {
    element('[data-ui-popconfirm-cancel]').blur()
    root.render(
      <Popconfirm open={false}>
        <button id="trigger" type="button">
          Delete
        </button>
      </Popconfirm>
    )
  })

  expect(document.activeElement).toBe(element('#trigger'))
})

test('preserves focus deliberately moved outside by an action callback', async () => {
  const outside = document.createElement('button')

  document.body.append(outside)
  try {
    await render({
      defaultOpen: true,
      onConfirm: () => {
        outside.focus()
      }
    })
    await click('[data-ui-popconfirm-confirm]')

    expect(document.activeElement).toBe(outside)
  } finally {
    outside.remove()
  }
})
