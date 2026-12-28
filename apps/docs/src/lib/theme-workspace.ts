export const bindThemeWorkspace = (preview: HTMLElement): void => {
  const list = preview.querySelector<HTMLElement>('[data-task-list]')
  const input = preview.querySelector<HTMLInputElement>('#preview-task')
  const count = preview.querySelector<HTMLElement>('[data-task-count]')
  const status = preview.querySelector<HTMLElement>('[data-task-status]')
  const sample = list?.querySelector('label')

  if (!list || !input || !count || !status || !sample) return

  const initial = Array.from(list.children, child => child.cloneNode(true))

  const update = (message: string) => {
    const done = list.querySelectorAll('input:checked').length
    const total = list.querySelectorAll('input').length

    count.textContent = `${done} of ${total} done`
    status.textContent = message || count.textContent
  }

  const add = () => {
    const title = input.value.trim()

    if (!title) {
      status.textContent = 'Enter a task name.'
      input.focus()
      return
    }

    const item = sample.cloneNode(true)

    if (!(item instanceof HTMLLabelElement)) return

    const checkbox = item.querySelector('input')
    const text = item.querySelector('span')

    if (!checkbox || !text) return

    checkbox.defaultChecked = false
    checkbox.checked = false
    text.textContent = title
    list.append(item)
    input.value = ''
    input.focus()
    update(`Added ${title}.`)
  }

  list.addEventListener('change', () => {
    update('')
  })

  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return

    event.preventDefault()
    add()
  })

  preview.querySelector('[data-add-task]')?.addEventListener('click', add)
  preview.querySelector('[data-reset-tasks]')?.addEventListener('click', () => {
    list.replaceChildren(...initial.map(item => item.cloneNode(true)))
    input.value = ''
    update('Original tasks restored.')
  })
}
