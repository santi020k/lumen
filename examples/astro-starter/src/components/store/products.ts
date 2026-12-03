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

export type ProductCategory = (typeof categories)[number]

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
