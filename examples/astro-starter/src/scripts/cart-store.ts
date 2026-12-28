/**
 * The sample bag's browser storage, shared by the storefront (`cart.ts`) and product pages (`product.ts`).
 * It maps bag keys from `cartLineId` in `components/store/products.ts` to whole quantities.
 */
export const cartStorageKey = 'lumen-starter-cart'
export const maxCartQuantity = 99

export const isCartQuantity = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= maxCartQuantity

/** Saved quantities whose keys pass `isKnownLine`. Invalid or unavailable storage reads as an empty bag. */
export const readCart = (isKnownLine: (id: string) => boolean): Map<string, number> => {
  const quantities = new Map<string, number>()

  try {
    const stored: unknown = JSON.parse(localStorage.getItem(cartStorageKey) ?? '{}')

    if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) return quantities

    for (const [id, quantity] of Object.entries(stored)) {
      if (isCartQuantity(quantity) && isKnownLine(id)) quantities.set(id, quantity)
    }
  } catch {
    /* Invalid or unavailable storage starts a fresh bag. */
  }

  return quantities
}

export const writeCart = (quantities: ReadonlyMap<string, number>): void => {
  try {
    localStorage.setItem(cartStorageKey, JSON.stringify(Object.fromEntries(quantities)))
  } catch {
    /* The bag remains usable in memory. */
  }
}

/** Total items in a bag. */
export const countCart = (quantities: ReadonlyMap<string, number>): number =>
  [...quantities.values()].reduce((total, quantity) => total + quantity, 0)

/** The fields of Lumen's `ui:toast` event that the bag uses. */
export interface CartToast {
  id: string
  title: string
  description: string
  variant?: 'default' | 'warning'
  action?: { label: string; onClick: () => void } | undefined
}

/** Lumen's runtime renders the toast from this event, so pages need no toast markup of their own. */
export const showCartToast = (detail: CartToast): void => {
  document.dispatchEvent(new CustomEvent<CartToast>('ui:toast', { detail }))
}
