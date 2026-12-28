import { describe, expect, test as it } from 'vitest'

import {
  cartLineId,
  findProduct,
  isProductFinish,
  parseCartLineId,
  productGallery,
  products,
  relatedProducts
} from '../../../../examples/astro-starter/src/components/store/products'

const product = (id: string) => {
  const found = findProduct(id)

  if (!found) throw new Error(`The sample catalog has no product "${id}".`)

  return found
}

describe('Astro starter product catalog', () => {
  it('keeps the first product first and every id unique and URL-safe', () => {
    expect(products[0]?.id).toBe('arc')
    expect(new Set(products.map(item => item.id)).size).toBe(products.length)

    for (const item of products) expect(item.id).toMatch(/^[a-z\d-]+$/u)
  })

  it('keys the default finish by the bare id so saved bags still open', () => {
    const arc = product('arc')

    expect(cartLineId(arc)).toBe('arc')
    expect(cartLineId(arc, arc.finish)).toBe('arc')
    expect(cartLineId(arc, 'gallery')).toBe('arc:gallery')
    expect(parseCartLineId('arc')).toEqual({ productId: 'arc', finish: undefined })
    expect(parseCartLineId('arc:gallery')).toEqual({ productId: 'arc', finish: 'gallery' })
  })

  it('rejects malformed bag keys, including long adversarial input', () => {
    for (const value of ['', ':gallery', 'arc:', 'arc:velvet', 'arc:gallery:stone']) {
      expect(parseCartLineId(value)).toBeUndefined()
    }

    expect(parseCartLineId(`arc:${':'.repeat(100_000)}`)).toBeUndefined()
    expect(isProductFinish('stone')).toBe(true)
    expect(isProductFinish(1)).toBe(false)
  })

  it('suggests related products from the same category first, without the product itself', () => {
    const arc = product('arc')
    const related = relatedProducts(arc)

    expect(related).toHaveLength(3)
    expect(related.map(item => item.id)).not.toContain('arc')
    expect(related[0]?.category).toBe(arc.category)
    expect(relatedProducts(arc, 10)).toHaveLength(products.length - 1)
    expect(relatedProducts(arc, 3, [arc])).toEqual([])
  })

  it('builds a gallery of the product, a close crop, and a companion piece', () => {
    const arc = product('arc')
    const gallery = productGallery(arc)

    expect(gallery.map(frame => frame.view)).toEqual(['full', 'detail', 'full'])
    expect(gallery.slice(0, 2).every(frame => frame.follows && frame.art === arc.art)).toBe(true)
    expect(gallery[2]?.follows).toBe(false)
    expect(productGallery(arc, [arc])).toHaveLength(2)
  })
})
