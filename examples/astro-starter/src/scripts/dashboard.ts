/**
 * Dashboard filters. The period select shows one results panel and the status select filters the
 * orders table. Without script, the default period and every order stay visible.
 */

const periodSelect = document.querySelector<HTMLSelectElement>('#starter-period')

periodSelect?.addEventListener('change', () => {
  const panels = [...document.querySelectorAll<HTMLElement>('[data-period-panel]')]
  const selected = panels.find(panel => panel.dataset.periodPanel === periodSelect.value)

  if (!selected) return

  for (const panel of panels) {
    const isSelected = panel === selected

    panel.hidden = !isSelected

    // Sidebar links always reach the sections of the visible panel.
    for (const anchor of panel.querySelectorAll<HTMLElement>('[data-period-anchor]')) {
      if (isSelected) anchor.id = anchor.dataset.periodAnchor ?? ''
      else anchor.removeAttribute('id')
    }
  }

  const label = selected.dataset.periodLabel?.toLowerCase() ?? `last ${periodSelect.value} days`

  document
    .querySelector('[data-period-status]')
    ?.replaceChildren(`Illustrative results for the ${label}, compared with the period before.`)
})

const orderStatus = document.querySelector<HTMLSelectElement>('#starter-order-status')

orderStatus?.addEventListener('change', () => {
  const status = orderStatus.value
  let count = 0

  for (const row of document.querySelectorAll<HTMLTableRowElement>('tr[data-order-status]')) {
    row.hidden = status !== 'all' && row.dataset.orderStatus !== status

    if (!row.hidden) count += 1
  }

  const noun = count === 1 ? 'order' : 'orders'
  const filter = status === 'all' ? 'sample' : status.toLowerCase()

  document.querySelector('[data-order-status-message]')?.replaceChildren(`Showing ${count} ${filter} ${noun}.`)
})
