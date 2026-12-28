/**
 * Sample cart. It keeps product ids and quantities in this browser only; connect a commerce provider
 * for real prices, stock, shipping, tax, and checkout.
 */
import { flyStarterToken } from './shared-motion'

const productRows = Array.from(document.querySelectorAll<HTMLElement>('[data-cart-row]'))

const maxQuantity = 99
const quantities = new Map<string, number>()
const storageKey = 'lumen-starter-cart'
const toastId = 'starter-bag-toast'
const cartStatus = document.querySelector<HTMLElement>('[data-cart-status]')

const checkout = document.querySelector<HTMLButtonElement>('[data-demo-checkout]')

const bag = document.querySelector<HTMLElement>('#bag')

const shipping = document.querySelector<HTMLElement>('[data-shipping]')

const shippingThreshold = Number(shipping?.dataset.threshold)

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
})

const wholeCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

/** The fields of Lumen's `ui:toast` event that this page uses. */
interface ToastDetail {
  id: string
  title: string
  description: string
  variant?: 'default' | 'warning'
  action?: { label: string; onClick: () => void }
}

const isQuantity = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= maxQuantity

const announce = (message: string) => {
  cartStatus?.replaceChildren(message)
}

// Lumen's runtime renders the toast from this event, so the page needs no toast markup of its own.
const showToast = (detail: ToastDetail) => {
  document.dispatchEvent(new CustomEvent<ToastDetail>('ui:toast', { detail }))
}

const viewBag = {
  label: 'View bag',
  onClick: () => {
    const reduceMotion =
      document.documentElement.dataset.uiMotion === 'reduce' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    bag?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })

    bag?.focus({ preventScroll: true })
  }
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

const renderShipping = (total: number) => {
  if (!shipping || !Number.isFinite(shippingThreshold) || shippingThreshold <= 0) return

  const remaining = shippingThreshold - total
  const progressValue = Math.min(total, shippingThreshold)
  const progress = shipping.querySelector<HTMLElement>('[data-shipping-progress]')

  let message = 'Your order qualifies for free shipping.'

  if (total === 0) message = `Free shipping on orders over ${wholeCurrency.format(shippingThreshold)}.`
  else if (remaining > 0) message = `Add ${currency.format(remaining)} more for free shipping.`

  shipping.querySelector('[data-shipping-message]')?.replaceChildren(message)

  progress?.setAttribute('aria-valuenow', String(progressValue))

  progress?.setAttribute('aria-valuetext', `${currency.format(progressValue)} of ${currency.format(shippingThreshold)}`)

  const indicator = progress?.querySelector<HTMLElement>('[data-slot="progress-indicator"]')

  if (indicator) indicator.style.width = `${(progressValue / shippingThreshold) * 100}%`
}

/** Updates every bag surface from `quantities` and returns the subtotal. */
const renderCart = (): number => {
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

  renderShipping(total)

  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(quantities)))
  } catch {
    /* The cart remains usable in memory. */
  }

  return total
}

/** Aim at the visible bag action, even when the store header is far above the collection. */
const flyToBag = (button: HTMLElement) => {
  const dialog = button.closest('[data-quick-view]')
  const art = (dialog ?? button.closest('.starter-product-card'))?.querySelector('.starter-product-art')
  const target =
    dialog?.querySelector('[data-view-bag]') ??
    document.getElementById(toastId)?.querySelector('.ui-toast__action') ??
    document.querySelector('[data-store-bag]')

  if (art && target) flyStarterToken(art, button, target)
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-add-product]')) {
  button.addEventListener('click', () => {
    const id = button.dataset.addProduct

    if (!id) return

    const name = productRows.find(row => row.dataset.cartRow === id)?.dataset.name ?? 'Item'
    const current = quantities.get(id) ?? 0
    // A quick view stays open and confirms inside the dialog, where its View bag action is reachable.
    const quickViewStatus = button.closest('[data-quick-view]')?.querySelector('[data-quick-view-status]')

    if (current >= maxQuantity) {
      const limit = `The sample cart supports up to ${maxQuantity} of each item.`

      if (quickViewStatus) {
        quickViewStatus.replaceChildren(limit)

        return
      }

      announce(limit)

      showToast({ id: toastId, title: 'Bag limit reached', description: limit, variant: 'warning', action: viewBag })

      return
    }

    quantities.set(id, current + 1)

    const total = renderCart()

    // Clearing the bag status keeps an older message from lingering.
    announce('')

    if (quickViewStatus) {
      const count = quantities.get(id) ?? 0

      flyToBag(button)
      quickViewStatus.replaceChildren(`Added. ${count} in your bag, subtotal ${currency.format(total)}.`)

      return
    }

    showToast({
      id: toastId,
      title: 'Added to your bag',
      description: `${name}. Subtotal ${currency.format(total)}.`,
      variant: 'default',
      action: viewBag
    })
    requestAnimationFrame(() => {
      flyToBag(button)
    })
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

for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[data-quick-view]')) {
  let showBag = false

  dialog.querySelector('[data-view-bag]')?.addEventListener('click', () => {
    showBag = true
  })

  // Wait for the dialog to close and restore focus, then move to the bag.
  dialog.addEventListener('close', () => {
    dialog.querySelector('[data-quick-view-status]')?.replaceChildren()

    if (showBag) requestAnimationFrame(viewBag.onClick)

    showBag = false
  })
}

checkout?.addEventListener('click', () => {
  announce('This is a demo checkout. Your bag is ready to connect to a commerce provider. No order has been placed.')
})

renderCart()
