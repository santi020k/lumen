/**
 * Sample cart. It keeps product ids, finishes, and quantities in this browser only; connect a commerce
 * provider for real prices, stock, shipping, tax, and checkout. Product pages add to the same bag through
 * `cart-store.ts`.
 */
import { cartLineId, findProduct, finishLabel, isProductFinish, parseCartLineId } from '../components/store/products'
import { maxCartQuantity, readCart, showCartToast, writeCart } from './cart-store'
import { flyStarterToken } from './shared-motion'

/** One server-rendered row per product, in its default finish. Other finishes clone it on demand. */
const baseRows = new Map(
  Array.from(document.querySelectorAll<HTMLElement>('[data-cart-row]')).map(row => [row.dataset.cartRow ?? '', row])
)

const rows = new Map(baseRows)
const toastId = 'starter-bag-toast'
const cartStatus = document.querySelector<HTMLElement>('[data-cart-status]')

const checkout = document.querySelector<HTMLButtonElement>('[data-demo-checkout]')

const bag = document.querySelector<HTMLElement>('#bag')

const shipping = document.querySelector<HTMLElement>('[data-shipping]')

const shippingThreshold = Number(shipping?.dataset.threshold)

let dollars: Intl.NumberFormat | undefined
const formatPrice = (amount: number): string => {
  dollars ??= new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  })
  return dollars.format(amount)
}

const announce = (message: string) => {
  cartStatus?.replaceChildren(message)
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

/** The row for a bag key: the product's own row, or a clone of it labelled with another finish. */
const rowFor = (lineId: string): HTMLElement | undefined => {
  const existing = rows.get(lineId)

  if (existing) return existing

  const line = parseCartLineId(lineId)
  const base = line?.finish ? baseRows.get(line.productId) : undefined
  const copy = base?.cloneNode(true)

  if (!line?.finish || !base || !(copy instanceof HTMLElement)) return undefined

  const name = `${base.dataset.name ?? 'Item'}, ${finishLabel(line.finish)}`

  copy.dataset.cartRow = lineId
  copy.dataset.name = name
  copy.hidden = true
  copy.querySelector('[data-cart-name]')?.replaceChildren(name)

  const art = copy.querySelector<HTMLElement>('[data-finish]')

  if (art) art.dataset.finish = line.finish

  copy.querySelector('[data-cart-quantity]')?.setAttribute('aria-label', `Quantity, ${name}`)

  const remove = copy.querySelector<HTMLElement>('[data-remove-product]')

  if (remove) {
    remove.dataset.removeProduct = lineId
    remove.setAttribute('aria-label', `Remove ${name}`)
  }

  // Keep every finish of a product together in the bag.
  const sameProduct = (row: HTMLElement) => parseCartLineId(row.dataset.cartRow ?? '')?.productId === line.productId
  const lastOfProduct = Array.from(rows.values()).filter(sameProduct).at(-1)

  lastOfProduct?.after(copy)
  rows.set(lineId, copy)

  return copy
}

const loadBag = () => readCart(id => rowFor(id) !== undefined)
let quantities = loadBag()

const renderShipping = (total: number) => {
  if (!shipping || !Number.isFinite(shippingThreshold) || shippingThreshold <= 0) return

  const remaining = shippingThreshold - total
  const progressValue = Math.min(total, shippingThreshold)
  const progress = shipping.querySelector<HTMLElement>('[data-shipping-progress]')

  let message = 'Your order qualifies for free shipping.'

  if (total === 0)
    message = `Free shipping on orders over ${shippingThreshold.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}.`
  else if (remaining > 0) message = `Add ${formatPrice(remaining)} more for free shipping.`

  shipping.querySelector('[data-shipping-message]')?.replaceChildren(message)

  progress?.setAttribute('aria-valuenow', String(progressValue))

  progress?.setAttribute('aria-valuetext', `${formatPrice(progressValue)} of ${formatPrice(shippingThreshold)}`)

  const indicator = progress?.querySelector<HTMLElement>('[data-slot="progress-indicator"]')

  if (indicator) indicator.style.width = `${(progressValue / shippingThreshold) * 100}%`
}

/** Updates every bag surface from `quantities` and returns the subtotal. */
const renderCart = (): number => {
  let count = 0
  let total = 0

  for (const [id, row] of rows) {
    const quantity = quantities.get(id) ?? 0
    const lineTotal = quantity * Number(row.dataset.price)

    row.hidden = quantity === 0

    const input = row.querySelector<HTMLInputElement>('[data-cart-quantity]')

    if (input) input.value = String(Math.max(quantity, 1))

    row.querySelector('[data-cart-line-total]')?.replaceChildren(formatPrice(lineTotal))

    count += quantity

    total += lineTotal
  }

  document.querySelector('[data-cart-count]')?.replaceChildren(String(count))

  document.querySelector('[data-cart-total] [data-slot="stat-value"]')?.replaceChildren(formatPrice(total))

  const empty = document.querySelector<HTMLElement>('[data-cart-empty]')

  if (empty) empty.hidden = count > 0

  if (checkout) checkout.disabled = count === 0

  renderShipping(total)

  writeCart(quantities)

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

/** Add buttons name their product, and the finish when a quick view picker set one. */
const addLine = (button: HTMLElement) => {
  const productId = button.dataset.addProduct
  const finish = button.dataset.addFinish

  if (!productId) return

  const product = findProduct(productId)
  if (!product) return

  const id = cartLineId(product, isProductFinish(finish) ? finish : product.finish)
  const row = rowFor(id)

  if (!row) return

  const name = row.dataset.name ?? 'Item'
  const current = quantities.get(id) ?? 0
  // A quick view stays open and confirms inside the dialog, where its View bag action is reachable.
  const quickViewStatus = button.closest('[data-quick-view]')?.querySelector('[data-quick-view-status]')

  if (current >= maxCartQuantity) {
    const limit = `The sample cart supports up to ${maxCartQuantity} of each item.`

    if (quickViewStatus) {
      quickViewStatus.replaceChildren(limit)

      return
    }

    announce(limit)

    showCartToast({ id: toastId, title: 'Bag limit reached', description: limit, variant: 'warning', action: viewBag })

    return
  }

  quantities.set(id, current + 1)

  const total = renderCart()

  // The toast or quick view status announces the addition. Clearing the bag status keeps an older message from lingering.
  announce('')

  if (quickViewStatus) {
    flyToBag(button)
    quickViewStatus.replaceChildren(`Added. ${current + 1} in your bag, subtotal ${formatPrice(total)}.`)

    return
  }

  showCartToast({
    id: toastId,
    title: 'Added to your bag',
    description: `${name}. Subtotal ${formatPrice(total)}.`,
    variant: 'default',
    action: viewBag
  })

  // Fly after the toast renders, so its View bag action can be the target.
  requestAnimationFrame(() => {
    flyToBag(button)
  })
}

document.addEventListener('click', event => {
  const target = event.target instanceof Element ? event.target : null
  const add = target?.closest<HTMLElement>('[data-add-product]')

  if (add) {
    addLine(add)

    return
  }

  const remove = target?.closest<HTMLElement>('[data-remove-product]')
  const id = remove?.dataset.removeProduct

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

document.addEventListener('change', event => {
  const input = event.target

  if (!(input instanceof HTMLInputElement) || !input.matches('[data-cart-quantity]')) return

  const id = input.closest<HTMLElement>('[data-cart-row]')?.dataset.cartRow

  if (!id) return

  const requested = Number(input.value)

  if (input.value.trim() === '' || !Number.isFinite(requested)) {
    renderCart()

    announce(`Enter a quantity from 1 to ${maxCartQuantity}, or remove the item.`)

    return
  }

  const quantity = Math.min(Math.max(Math.round(requested), 1), maxCartQuantity)

  quantities.set(id, quantity)

  renderCart()

  announce(
    requested > maxCartQuantity
      ? `The sample cart supports up to ${maxCartQuantity} of each item.`
      : 'Quantity changed. Your subtotal has been updated.'
  )
})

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

// The server already renders an empty bag. Restore only saved items on first load.
if (quantities.size > 0) renderCart()

// Back from a product page, a cached storefront still holds the old quantities.
window.addEventListener('pageshow', event => {
  if (!event.persisted) return
  quantities = loadBag()
  renderCart()
})
