import { lumenButtonPresets as buttons, lumenActionGroups as groups } from '@santi020k/lumen-core'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Empty,
  Form,
  Label,
  RadioGroup,
  Stack
} from '@santi020k/lumen-react'
import { FieldRow, SelectField, TextField } from '@santi020k/lumen-react/form-controls'
import { type SubmitEvent, useRef, useState } from 'react'

interface Variant {
  id: string
  label: string
  stock: number
}

interface Product {
  category: string
  description: string
  id: string
  name: string
  /** Integer cents keep every total exact. */
  price: number
  variants: Variant[]
}

interface CartLine {
  productId: string
  quantity: number
  variantId: string
}

type Stage = 'shop' | 'checkout' | 'confirmed'

const products: Product[] = [
  {
    category: 'Apparel',
    description: 'Heavyweight organic cotton.',
    id: 'tee',
    name: 'Studio tee',
    price: 3200,
    variants: [
      { id: 'tee-s', label: 'Small', stock: 4 },
      { id: 'tee-m', label: 'Medium', stock: 0 },
      { id: 'tee-l', label: 'Large', stock: 6 }
    ]
  },
  {
    category: 'Apparel',
    description: 'Brushed fleece with a zip.',
    id: 'hoodie',
    name: 'Field hoodie',
    price: 6800,
    variants: [
      { id: 'hoodie-sand', label: 'Sand', stock: 3 },
      { id: 'hoodie-ink', label: 'Ink', stock: 5 }
    ]
  },
  {
    category: 'Home',
    description: 'Stoneware, 350 ml.',
    id: 'mug',
    name: 'Morning mug',
    price: 1850,
    variants: [
      { id: 'mug-white', label: 'White', stock: 12 },
      { id: 'mug-clay', label: 'Clay', stock: 2 }
    ]
  },
  {
    category: 'Stationery',
    description: 'Dot grid, 160 pages.',
    id: 'notebook',
    name: 'Grid notebook',
    price: 1400,
    variants: [{ id: 'notebook-a5', label: 'A5', stock: 9 }]
  }
]

const categoryOptions = [
  { label: 'All categories', value: 'all' },
  ...[...new Set(products.map(product => product.category))].map(value => ({ label: value, value }))
]

const shippingOptions = [
  { cost: 500, id: 'standard', label: 'Standard, 4–6 days' },
  { cost: 1200, id: 'express', label: 'Express, 1–2 days' }
] as const

type ShippingId = (typeof shippingOptions)[number]['id']

const taxRate = 8 // percent
const freeShippingFrom = 7500

/** Standard shipping is free from the threshold; every other case pays the listed rate. */
const shippingCostFor = (id: ShippingId, subtotal: number): number =>
  id === 'standard' && subtotal >= freeShippingFrom ? 0 : (shippingOptions.find(option => option.id === id)?.cost ?? 0)
const money = new Intl.NumberFormat('en-US', { currency: 'USD', style: 'currency' })
const formatCents = (cents: number) => money.format(cents / 100)

const findProduct = (id: string) => products.find(product => product.id === id)
const findVariant = (product: Product | undefined, id: string) => product?.variants.find(variant => variant.id === id)

const emptyCustomer = { address: '', city: '', email: '', name: '', postal: '' }
type Customer = typeof emptyCustomer
type CustomerErrors = Partial<Record<keyof Customer, string>>

const maxEmailLength = 254

/**
 * Accepts `local@domain.tld`: one `@`, no whitespace, a non-empty local part, and a domain
 * with a dot that is neither its first nor its last character. Rejects over-long input
 * first, then checks it with linear scans so adversarial input cannot cause backtracking.
 */
const isReceiptEmail = (input: string): boolean => {
  if (input.length > maxEmailLength) return false

  const value = input.trim()
  const at = value.indexOf('@')

  if (at < 1 || at !== value.lastIndexOf('@') || /\s/u.test(value)) return false

  const domain = value.slice(at + 1)
  const dot = domain.indexOf('.', 1)

  return dot !== -1 && dot < domain.length - 1
}

const validateCustomer = (customer: Customer): CustomerErrors => {
  const errors: CustomerErrors = {}

  if (customer.name.trim().length < 2) errors.name = 'Enter the recipient’s full name.'

  if (!isReceiptEmail(customer.email)) errors.email = 'Enter an email address for the receipt.'

  if (customer.address.trim().length < 5) errors.address = 'Enter a street address.'

  if (!customer.city.trim()) errors.city = 'Enter a city.'

  if (!/^[0-9]{5}$/u.test(customer.postal.trim())) errors.postal = 'Enter a five-digit postal code.'

  return errors
}

const fieldLabels: Record<keyof Customer, string> = {
  address: 'Street address',
  city: 'City',
  email: 'Email',
  name: 'Full name',
  postal: 'Postal code'
}

export const StarterApp = () => {
  const [stage, setStage] = useState<Stage>('shop')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [selected, setSelected] = useState<Record<string, string>>({})
  const [cart, setCart] = useState<CartLine[]>([])
  const [customer, setCustomer] = useState<Customer>(emptyCustomer)
  const [errors, setErrors] = useState<CustomerErrors>({})
  const [shipping, setShipping] = useState<ShippingId>('standard')
  const [submitError, setSubmitError] = useState('')
  const [order, setOrder] = useState<{ id: string; total: number } | undefined>()
  const [status, setStatus] = useState('')
  const summaryRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const orderCount = useRef(1040)

  const focusHeading = () => requestAnimationFrame(() => headingRef.current?.focus())

  const visible = products.filter(
    product =>
      (category === 'all' || product.category === category) &&
      product.name.toLowerCase().includes(query.trim().toLowerCase())
  )

  const lines = cart.flatMap(line => {
    const product = findProduct(line.productId)
    const variant = findVariant(product, line.variantId)

    return product && variant ? [{ ...line, product, variant }] : []
  })

  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0)
  const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0)
  const shippingCost = shippingCostFor(shipping, subtotal)
  const tax = Math.round((subtotal * taxRate) / 100)
  const total = subtotal + shippingCost + tax

  const variantFor = (product: Product) =>
    selected[product.id] ?? product.variants.find(variant => variant.stock > 0)?.id ?? product.variants[0]?.id ?? ''

  const setQuantity = (variantId: string, quantity: number) => {
    const line = lines.find(item => item.variantId === variantId)

    if (!line) return

    const next = Math.min(Math.max(quantity, 0), line.variant.stock)

    setCart(current =>
      next === 0
        ? current.filter(item => item.variantId !== variantId)
        : current.map(item => (item.variantId === variantId ? { ...item, quantity: next } : item))
    )
    const name = `${line.product.name} (${line.variant.label})`
    let message = `${name} quantity is ${next}.`

    if (next === 0) {
      message = `Removed ${name} from the cart.`

      // The focused line is gone; move to an adjacent line, or to the cart heading when it empties.
      const index = lines.indexOf(line)
      const adjacent = lines[index + 1] ?? lines[index - 1]
      const targetId = adjacent ? `commerce-remove-${adjacent.variantId}` : 'commerce-cart'

      requestAnimationFrame(() => document.getElementById(targetId)?.focus())
    } else if (quantity > line.variant.stock) message = `Only ${line.variant.stock} of ${name} in stock.`

    setStatus(message)
  }

  const addToCart = (product: Product) => {
    const variant = findVariant(product, variantFor(product))

    if (!variant || variant.stock === 0) {
      setStatus(`${product.name} in that option is sold out. Choose another option.`)

      return
    }

    const inCart = cart.find(line => line.variantId === variant.id)?.quantity ?? 0

    if (inCart >= variant.stock) {
      setStatus(`All ${variant.stock} of ${product.name} (${variant.label}) are already in your cart.`)

      return
    }

    setCart(current =>
      inCart
        ? current.map(line => (line.variantId === variant.id ? { ...line, quantity: line.quantity + 1 } : line))
        : [...current, { productId: product.id, quantity: 1, variantId: variant.id }]
    )
    setStatus(`Added ${product.name} (${variant.label}) to the cart.`)
  }

  const reset = () => {
    setStage('shop')
    setQuery('')
    setCategory('all')
    setSelected({})
    setCart([])
    setCustomer(emptyCustomer)
    setErrors({})
    setShipping('standard')
    setSubmitError('')
    setOrder(undefined)
    setStatus('Demo reset. The cart is empty.')
    focusHeading()
  }

  const placeOrder = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors = validateCustomer(customer)

    setErrors(nextErrors)
    setSubmitError('')

    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => summaryRef.current?.focus())

      return
    }

    if (lines.length === 0) {
      setSubmitError('Your cart is empty. Return to the shop to add items.')

      return
    }

    // Local rule standing in for a carrier check, so the recoverable path can be tried.
    if (customer.postal.trim().startsWith('00')) {
      setSubmitError('We can’t deliver to postal codes starting with 00 yet. Change the postal code and try again.')

      return
    }

    orderCount.current += 1
    setOrder({ id: `NW-${orderCount.current}`, total })
    setCart([])
    setStage('confirmed')
    focusHeading()
  }

  const errorEntries = Object.entries(errors) as [keyof Customer, string][]

  return (
    <div className="starter-app" data-starter="commerce">
      <header className="starter-app__header">
        <strong>Northwind Goods</strong>
        <Badge variant="secondary">{`${itemCount} ${itemCount === 1 ? 'item' : 'items'} in cart`}</Badge>
        <Button onClick={reset} variant="ghost">
          Reset demo
        </Button>
      </header>
      <p aria-live="polite" className="starter-app__status" role="status">
        {status}
      </p>

      <main className="starter-app__main">
        {stage === 'shop' && (
          <>
            <section aria-labelledby="commerce-heading" className="starter-app__catalog">
              <h1 id="commerce-heading" ref={headingRef} tabIndex={-1}>
                Shop
              </h1>
              <FieldRow>
                <TextField
                  label="Search products"
                  name="query"
                  onChange={event => {
                    setQuery(event.currentTarget.value)
                  }}
                  type="search"
                  value={query}
                />
                <SelectField
                  label="Category"
                  name="category"
                  onValueChange={setCategory}
                  options={categoryOptions}
                  value={category}
                />
              </FieldRow>
              {visible.length === 0 ? (
                <Empty>
                  <h2>No products match</h2>
                  <p>Try another search or category.</p>
                  <Button
                    onClick={() => {
                      setQuery('')
                      setCategory('all')
                    }}
                    variant="outline"
                  >
                    Clear filters
                  </Button>
                </Empty>
              ) : (
                <ul className="starter-app__grid">
                  {visible.map(product => {
                    const variantId = variantFor(product)
                    const variant = findVariant(product, variantId)

                    return (
                      <li key={product.id}>
                        <Card as="article" aria-labelledby={`${product.id}-name`}>
                          <CardHeader>
                            <CardTitle as="h2" id={`${product.id}-name`}>
                              {product.name}
                            </CardTitle>
                            <CardDescription>{product.description}</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <strong>{formatCents(product.price)}</strong>
                            <SelectField
                              label="Option"
                              name="option"
                              onValueChange={value => {
                                setSelected(current => ({ ...current, [product.id]: value }))
                              }}
                              options={product.variants.map(item => ({
                                label: item.stock > 0 ? item.label : `${item.label} (sold out)`,
                                value: item.id
                              }))}
                              value={variantId}
                            />
                            {variant && variant.stock > 0 && variant.stock <= 3 && (
                              <Badge variant="warning">Only {variant.stock} left</Badge>
                            )}
                          </CardContent>
                          <CardFooter>
                            <Button
                              disabled={!variant || variant.stock === 0}
                              onClick={() => {
                                addToCart(product)
                              }}
                            >
                              {variant && variant.stock > 0 ? 'Add to cart' : 'Sold out'}
                            </Button>
                          </CardFooter>
                        </Card>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            <Card as="aside" aria-labelledby="commerce-cart" className="starter-app__cart">
              <CardHeader>
                <CardTitle as="h2" id="commerce-cart" tabIndex={-1}>
                  Cart
                </CardTitle>
              </CardHeader>
              <CardContent>
                {lines.length === 0 ? (
                  <p>Your cart is empty.</p>
                ) : (
                  <ul className="starter-app__lines">
                    {lines.map(line => {
                      const name = `${line.product.name} (${line.variant.label})`

                      return (
                        <li key={line.variantId}>
                          <span>
                            {name}
                            <span className="starter-app__meta">{formatCents(line.product.price * line.quantity)}</span>
                          </span>
                          <span className="starter-app__stepper">
                            <Button
                              aria-label={`Decrease ${name}`}
                              onClick={() => {
                                setQuantity(line.variantId, line.quantity - 1)
                              }}
                              {...buttons.iconOutline}
                            >
                              −
                            </Button>
                            <output aria-label={`${name} quantity`}>{line.quantity}</output>
                            <Button
                              aria-label={`Increase ${name}`}
                              onClick={() => {
                                setQuantity(line.variantId, line.quantity + 1)
                              }}
                              {...buttons.iconOutline}
                            >
                              +
                            </Button>
                            <Button
                              aria-label={`Remove ${name}`}
                              id={`commerce-remove-${line.variantId}`}
                              onClick={() => {
                                setQuantity(line.variantId, 0)
                              }}
                              {...buttons.compactGhost}
                            >
                              Remove
                            </Button>
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                )}
                <dl className="starter-app__totals">
                  <dt>Subtotal</dt>
                  <dd>{formatCents(subtotal)}</dd>
                </dl>
                {subtotal > 0 && subtotal < freeShippingFrom && (
                  <p className="starter-app__meta">
                    Add {formatCents(freeShippingFrom - subtotal)} more for free standard shipping.
                  </p>
                )}
              </CardContent>
              <CardFooter>
                <Button
                  disabled={lines.length === 0}
                  onClick={() => {
                    setStage('checkout')
                    focusHeading()
                  }}
                >
                  Check out
                </Button>
              </CardFooter>
            </Card>
          </>
        )}

        {stage === 'checkout' && (
          <Form
            preset="elevated"
            aria-labelledby="commerce-heading"
            className="starter-app__checkout"
            noValidate
            onSubmit={placeOrder}
          >
            <h1 id="commerce-heading" ref={headingRef} tabIndex={-1}>
              Checkout
            </h1>
            <p>Demo checkout: no payment details are collected. You pay on delivery.</p>
            {errorEntries.length > 0 && (
              <Alert
                aria-labelledby="commerce-errors"
                ref={summaryRef}
                role="alert"
                tabIndex={-1}
                variant="destructive"
              >
                <strong id="commerce-errors">Check {errorEntries.length} fields</strong>
                <ul>
                  {errorEntries.map(([key, message]) => (
                    <li key={key}>
                      <a href={`#commerce-${key}`}>
                        {fieldLabels[key]}: {message}
                      </a>
                    </li>
                  ))}
                </ul>
              </Alert>
            )}
            {submitError && (
              <Alert role="alert" variant="destructive">
                <strong>Order not placed</strong>
                <p>{submitError}</p>
              </Alert>
            )}
            {(Object.keys(fieldLabels) as (keyof Customer)[]).map(key => (
              <TextField
                error={errors[key]}
                key={key}
                label={fieldLabels[key]}
                required
                name={key}
                autoComplete={
                  {
                    address: 'street-address',
                    city: 'address-level2',
                    email: 'email',
                    name: 'name',
                    postal: 'postal-code'
                  }[key]
                }
                id={`commerce-${key}`}
                inputMode={key === 'postal' ? 'numeric' : undefined}
                onChange={event => {
                  const value = event.currentTarget.value

                  setCustomer(current => ({ ...current, [key]: value }))

                  if (errors[key]) setErrors(current => ({ ...current, [key]: undefined }))
                }}
                type={key === 'email' ? 'email' : 'text'}
                value={customer[key]}
              />
            ))}
            <RadioGroup>
              <legend>Shipping</legend>
              {shippingOptions.map(option => {
                const cost = shippingCostFor(option.id, subtotal)

                return (
                  <Label key={option.id}>
                    <input
                      checked={shipping === option.id}
                      name="shipping"
                      onChange={() => {
                        setShipping(option.id)
                      }}
                      type="radio"
                      value={option.id}
                    />
                    {option.label} · {cost === 0 ? 'Free' : formatCents(cost)}
                  </Label>
                )
              })}
            </RadioGroup>
            <dl className="starter-app__totals">
              <dt>Subtotal</dt>
              <dd>{formatCents(subtotal)}</dd>
              <dt>Shipping</dt>
              <dd>{shippingCost === 0 ? 'Free' : formatCents(shippingCost)}</dd>
              <dt>Tax ({taxRate}%)</dt>
              <dd>{formatCents(tax)}</dd>
              <dt>Total</dt>
              <dd>
                <strong>{formatCents(total)}</strong>
              </dd>
            </dl>
            <Stack {...groups.steps.layout}>
              <Button
                onClick={() => {
                  setStage('shop')
                  focusHeading()
                }}
                {...groups.steps.back}
              >
                Back to cart
              </Button>
              <Button {...groups.steps.next}>Place order</Button>
            </Stack>
          </Form>
        )}

        {stage === 'confirmed' && order && (
          <Card as="section" aria-labelledby="commerce-heading">
            <CardHeader>
              <CardTitle as="h1" id="commerce-heading" ref={headingRef} tabIndex={-1}>
                Order {order.id} confirmed
              </CardTitle>
              <CardDescription>
                Thanks, {customer.name.trim()}. A receipt would go to {customer.email.trim()}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p>
                Total due on delivery: <strong>{formatCents(order.total)}</strong>
              </p>
            </CardContent>
            <CardFooter>
              <Button onClick={reset}>Start a new order</Button>
            </CardFooter>
          </Card>
        )}
      </main>
    </div>
  )
}
