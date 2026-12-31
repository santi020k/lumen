/**
 * Sample catalog for the storefront. Every product, price, and policy here is fictional. Replace this
 * file with data from your commerce provider; the page, quick views, and bag all read from it.
 */

/** Artwork drawn by `ProductArt.astro`. */
export type ProductArtKind = 'chair' | 'lamp' | 'mugs' | 'pendant' | 'table' | 'vase'

/** Finish tones map to semantic theme colors, so each one follows the active theme. */
export type ProductFinish = 'gallery' | 'stone' | 'studio'

export const finishes = [
  { value: 'studio', label: 'Studio' },
  { value: 'gallery', label: 'Gallery' },
  { value: 'stone', label: 'Stone' }
] as const satisfies readonly { value: ProductFinish; label: string }[]

export const categories = ['Lighting', 'Furniture', 'Ceramics'] as const

type ProductCategory = (typeof categories)[number]

export interface Product {
  /** Saved in the bag. Keep ids stable once customers have items in their bags. */
  id: string
  name: string
  category: ProductCategory
  /** Whole US dollars. Your commerce provider should own real prices. */
  price: number
  description: string
  /** Longer copy for the quick view. */
  story: string
  art: ProductArtKind
  finish: ProductFinish
  /** Short marker shown on the artwork, such as "New". */
  tag?: string
  details: readonly { label: string; value: string }[]
}

/** Keep the first product first: the starter's tests add it to the bag. */
export const products: readonly Product[] = [
  {
    id: 'arc',
    name: 'Arc table lamp',
    category: 'Lighting',
    price: 89,
    description: 'A softer light for slower evenings.',
    story: 'A frosted glass dome on a slim stem. It throws a low, warm pool of light across a desk or bedside table.',
    art: 'lamp',
    finish: 'studio',
    tag: 'Featured',
    details: [
      { label: 'Materials', value: 'Steel, frosted glass' },
      { label: 'Size', value: '38 × 30 cm' },
      { label: 'Care', value: 'Dust with a dry cloth' }
    ]
  },
  {
    id: 'form',
    name: 'Form lounge chair',
    category: 'Furniture',
    price: 249,
    description: 'A quiet corner, comfortably yours.',
    story: 'A low, deep seat with a curved back that holds you without fuss. Made for long reads and short naps.',
    art: 'chair',
    finish: 'gallery',
    tag: 'Most loved',
    details: [
      { label: 'Materials', value: 'Oak, wool upholstery' },
      { label: 'Size', value: '72 × 78 × 80 cm' },
      { label: 'Care', value: 'Vacuum gently, spot clean' }
    ]
  },
  {
    id: 'column',
    name: 'Column side table',
    category: 'Furniture',
    price: 129,
    description: 'A little space for your everyday rituals.',
    story: 'A round top on a single turned column. Room for a cup, a book, and the lamp you read by.',
    art: 'table',
    finish: 'stone',
    details: [
      { label: 'Materials', value: 'Ash, matte lacquer' },
      { label: 'Size', value: '45 cm wide, 52 cm tall' },
      { label: 'Care', value: 'Wipe with a damp cloth' }
    ]
  },
  {
    id: 'still',
    name: 'Still ceramic vase',
    category: 'Ceramics',
    price: 45,
    description: 'A sculptural home for a single stem.',
    story: 'Thrown by hand and glazed inside, so it holds water. Each piece varies a little in shape and tone.',
    art: 'vase',
    finish: 'gallery',
    details: [
      { label: 'Materials', value: 'Stoneware, satin glaze' },
      { label: 'Size', value: '24 cm tall' },
      { label: 'Care', value: 'Hand wash only' }
    ]
  },
  {
    id: 'halo',
    name: 'Halo pendant',
    category: 'Lighting',
    price: 159,
    description: 'An opal globe with a ring of light.',
    story: 'A glowing globe circled by a thin brushed ring. Hang one over a table or a few at different heights.',
    art: 'pendant',
    finish: 'stone',
    tag: 'New',
    details: [
      { label: 'Materials', value: 'Opal glass, brushed metal' },
      { label: 'Size', value: '30 cm globe, 2 m cord' },
      { label: 'Care', value: 'Switch off before cleaning' }
    ]
  },
  {
    id: 'tide',
    name: 'Tide mug pair',
    category: 'Ceramics',
    price: 38,
    description: 'Two dipped mugs for the first coffee.',
    story: 'A pair of mugs dipped by hand, so the glaze line is different on every one. Each holds 300 ml.',
    art: 'mugs',
    finish: 'studio',
    tag: 'Set of 2',
    details: [
      { label: 'Materials', value: 'Stoneware, dipped glaze' },
      { label: 'Size', value: '300 ml each' },
      { label: 'Care', value: 'Dishwasher safe' }
    ]
  }
]

/** Sample store policy. The bag shows progress toward it; your provider should calculate shipping. */
export const freeShippingThreshold = 150

export const findProduct = (id: string): Product | undefined => products.find(product => product.id === id)

const finishValues: ReadonlySet<string> = new Set(finishes.map(finish => finish.value))

export const isProductFinish = (value: unknown): value is ProductFinish =>
  typeof value === 'string' && finishValues.has(value)

export const finishLabel = (finish: ProductFinish): string =>
  finishes.find(item => item.value === finish)?.label ?? finish

/**
 * The bag's key for one product in one finish. The default finish keeps the bare product id, so bags saved
 * before finishes were variants still open; other finishes add `:finish`, such as `arc:gallery`.
 */
export const cartLineId = (product: Pick<Product, 'finish' | 'id'>, finish: ProductFinish = product.finish): string =>
  finish === product.finish ? product.id : `${product.id}:${finish}`

/** Splits a bag key into its product id and finish. Returns `undefined` for anything else. */
export const parseCartLineId = (
  value: string
): { productId: string; finish: ProductFinish | undefined } | undefined => {
  const separator = value.indexOf(':')

  if (separator < 0) return value === '' ? undefined : { productId: value, finish: undefined }

  const productId = value.slice(0, separator)
  const finish = value.slice(separator + 1)

  return productId !== '' && isProductFinish(finish) ? { productId, finish } : undefined
}

/** Up to `limit` other products: the same category first, then the rest of the catalog in order. */
export const relatedProducts = (product: Product, limit = 3, catalog: readonly Product[] = products): Product[] => {
  const others = catalog.filter(item => item.id !== product.id)

  return [
    ...others.filter(item => item.category === product.category),
    ...others.filter(item => item.category !== product.category)
  ].slice(0, limit)
}

/** One frame of a product page's gallery, drawn with `ProductArt`. */
export interface ProductGalleryFrame {
  id: string
  art: ProductArtKind
  /** `detail` crops in on the object; `full` shows the whole scene. */
  view: 'detail' | 'full'
  /** Frames of the product follow the chosen finish. A companion piece keeps its own. */
  follows: boolean
  finish: ProductFinish
  /** Caption under the frame. */
  label: string
  /** Short name of the thumbnail button that shows the frame. */
  thumbLabel: string
}

/** The product in full, a close crop, and the first related piece it pairs with. */
export const productGallery = (product: Product, catalog: readonly Product[] = products): ProductGalleryFrame[] => {
  const name = product.name.toLowerCase()
  const companion = relatedProducts(product, 1, catalog)[0]

  return [
    {
      id: 'full',
      art: product.art,
      view: 'full',
      follows: true,
      finish: product.finish,
      label: `The ${name}`,
      thumbLabel: 'Whole piece'
    },
    {
      id: 'detail',
      art: product.art,
      view: 'detail',
      follows: true,
      finish: product.finish,
      label: `A closer look at the ${name}`,
      thumbLabel: 'Close-up'
    },
    ...(companion
      ? [
          {
            id: 'pair',
            art: companion.art,
            view: 'full',
            follows: false,
            finish: companion.finish,
            label: `${product.name} with ${companion.name}. Only ${product.name} goes in your bag.`,
            thumbLabel: 'Pairing'
          } as const
        ]
      : [])
  ]
}
