const productRows = Array.from(document.querySelectorAll<HTMLElement>('[data-cart-row]'))

const maxQuantity = 99
const quantities = new Map<string, number>()
const storageKey = 'lumen-starter-cart'
const cartStatus = document.querySelector<HTMLElement>('[data-cart-status]')

const checkout = document.querySelector<HTMLButtonElement>('[data-demo-checkout]')

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
})

const isQuantity = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= maxQuantity

const announce = (message: string) => {
  cartStatus?.replaceChildren(message)
}

try {
  const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')

  if (typeof stored === 'object' && stored !== null) {
    for (const row of productRows) {
      const id = row.dataset.cartRow
      const quantity: unknown = id ? Reflect.get(stored, id) : undefined

      if (id && isQuantity(quantity)) quantities.set(id, quantity)
    }
  }
} catch {
  /* Invalid or unavailable storage starts a fresh cart. */
}

const renderCart = () => {
  let count = 0
  let total = 0

  for (const row of productRows) {
    const quantity = quantities.get(row.dataset.cartRow ?? '') ?? 0
    const lineTotal = quantity * Number(row.dataset.price)

    row.hidden = quantity === 0

    const input = row.querySelector<HTMLInputElement>('[data-cart-quantity]')

    if (input) input.value = String(Math.max(quantity, 1))

    row.querySelector('[data-cart-line-total]')?.replaceChildren(currency.format(lineTotal))

    count += quantity

    total += lineTotal
  }

  document.querySelector('[data-cart-count]')?.replaceChildren(String(count))

  document.querySelector('[data-cart-total] [data-slot="stat-value"]')?.replaceChildren(currency.format(total))

  const empty = document.querySelector<HTMLElement>('[data-cart-empty]')

  if (empty) empty.hidden = count > 0

  if (checkout) checkout.disabled = count === 0

  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(quantities)))
  } catch {
    /* The cart remains usable in memory. */
  }
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-add-product]')) {
  button.addEventListener('click', () => {
    const id = button.dataset.addProduct

    if (!id) return

    const current = quantities.get(id) ?? 0

    if (current >= maxQuantity) {
      announce(`The sample cart supports up to ${maxQuantity} of each item.`)

      return
    }

    quantities.set(id, current + 1)

    renderCart()

    announce('Added to your bag. Your subtotal has been updated.')
  })
}

for (const input of document.querySelectorAll<HTMLInputElement>('[data-cart-quantity]')) {
  input.addEventListener('change', () => {
    const id = input.closest<HTMLElement>('[data-cart-row]')?.dataset.cartRow

    if (!id) return

    const requested = Number(input.value)

    if (input.value.trim() === '' || !Number.isFinite(requested)) {
      renderCart()

      announce(`Enter a quantity from 1 to ${maxQuantity}, or remove the item.`)

      return
    }

    const quantity = Math.min(Math.max(Math.round(requested), 1), maxQuantity)

    quantities.set(id, quantity)

    renderCart()

    announce(
      requested > maxQuantity
        ? `The sample cart supports up to ${maxQuantity} of each item.`
        : 'Quantity changed. Your subtotal has been updated.'
    )
  })
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-remove-product]')) {
  button.addEventListener('click', () => {
    const id = button.dataset.removeProduct

    if (!id) return

    quantities.delete(id)

    renderCart()

    announce('Item removed from your bag.')

    // The removed row is hidden, so return focus to the next useful control.
    const nextControl =
      document.querySelector<HTMLElement>('[data-cart-row]:not([hidden]) [data-cart-quantity]') ??
      document.querySelector<HTMLElement>('[data-cart-empty] a[href]') ??
      document.querySelector<HTMLElement>('[data-add-product]')

    nextControl?.focus()
  })
}

checkout?.addEventListener('click', () => {
  announce('This is a demo checkout. Your bag is ready to connect to a commerce provider. No order has been placed.')
})

renderCart()
