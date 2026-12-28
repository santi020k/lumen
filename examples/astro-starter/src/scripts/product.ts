/**
 * Product page. The finish picker recolors the gallery and chooses the bag line; add buttons, including
 * those on related products, write to the same bag the storefront reads (`cart-store.ts`).
 */
import { cartLineId, findProduct, finishLabel, isProductFinish, parseCartLineId } from '../components/store/products'
import { countCart, maxCartQuantity, readCart, showCartToast, writeCart } from './cart-store'

const toastId = 'starter-bag-toast'
const isKnownLine = (id: string) => {
  const line = parseCartLineId(id)

  return line !== undefined && findProduct(line.productId) !== undefined
}

const bagLink = document.querySelector<HTMLAnchorElement>('[data-product-bag]')
const finishStatus = document.querySelector<HTMLElement>('[data-product-finish-status]')

const renderCount = (count: number) => {
  for (const badge of document.querySelectorAll('[data-cart-count]')) badge.replaceChildren(String(count))
}

const viewBag = bagLink
  ? {
      label: 'View bag',
      onClick: () => {
        window.location.assign(bagLink.href)
      }
    }
  : undefined

document.addEventListener('click', event => {
  const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-add-product]') : null
  const product = findProduct(button?.dataset.addProduct ?? '')

  if (!button || !product) return

  const chosen = button.dataset.addFinish
  const finish = isProductFinish(chosen) ? chosen : product.finish
  const id = cartLineId(product, finish)
  const name = finish === product.finish ? product.name : `${product.name}, ${finishLabel(finish)}`
  // Read again on every click, so additions from another tab are kept.
  const quantities = readCart(isKnownLine)
  const current = quantities.get(id) ?? 0

  if (current >= maxCartQuantity) {
    showCartToast({
      id: toastId,
      title: 'Bag limit reached',
      description: `The sample cart supports up to ${maxCartQuantity} of each item.`,
      variant: 'warning',
      action: viewBag
    })

    return
  }

  quantities.set(id, current + 1)
  writeCart(quantities)

  const count = countCart(quantities)

  renderCount(count)
  showCartToast({
    id: toastId,
    title: 'Added to your bag',
    description: `${name}. ${count === 1 ? '1 item' : `${count} items`} in your bag.`,
    variant: 'default',
    action: viewBag
  })
})

for (const picker of document.querySelectorAll<HTMLElement>('[data-product-finish-picker]')) {
  picker.addEventListener('change', event => {
    const input = event.target

    if (!(input instanceof HTMLInputElement) || !isProductFinish(input.value)) return

    for (const frame of document.querySelectorAll<HTMLElement>('[data-follow-finish]')) {
      frame.dataset.finish = input.value
    }

    const add = document.querySelector<HTMLElement>('[data-product-add]')

    if (add) add.dataset.addFinish = input.value

    finishStatus?.replaceChildren(`${finishLabel(input.value)} finish selected.`)
  })
}

/**
 * Gallery thumbnails. Without this script every picture stays visible in a list. With it, one picture shows at a
 * time and the thumbnails, a native radio group, choose it with a click, a tap, or the arrow keys.
 */
const galleryRoot = document.querySelector<HTMLElement>('[data-product-gallery]')
const thumbs = galleryRoot?.querySelector<HTMLFieldSetElement>('[data-product-thumbs]')
const frames = Array.from(galleryRoot?.querySelectorAll<HTMLElement>('[data-product-frame]') ?? [])

const showFrame = (id: string) => {
  if (!frames.some(frame => frame.dataset.productFrame === id)) return

  for (const frame of frames) frame.hidden = frame.dataset.productFrame !== id
}

if (galleryRoot && thumbs && frames.length > 1) {
  const checked = thumbs.querySelector<HTMLInputElement>('input[type="radio"]:checked')

  showFrame(checked?.value ?? frames[0]?.dataset.productFrame ?? '')
  thumbs.addEventListener('change', event => {
    const input = event.target

    if (input instanceof HTMLInputElement && input.checked) showFrame(input.value)
  })
  thumbs.hidden = false
  galleryRoot.dataset.gallery = 'single'
}

renderCount(countCart(readCart(isKnownLine)))

// Back from the storefront, a cached product page still shows the old count.
window.addEventListener('pageshow', event => {
  if (event.persisted) renderCount(countCart(readCart(isKnownLine)))
})
