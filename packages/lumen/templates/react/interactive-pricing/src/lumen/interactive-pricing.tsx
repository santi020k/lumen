'use client'

import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  FormattedNumber,
  Grid,
  Icon,
  Segmented,
  Stack,
  Typography,
  VisuallyHidden
} from '@santi020k/lumen-react'
import { type ReactNode, useId, useState } from 'react'

export type BillingPeriod = 'monthly' | 'annual'

export type PlanId = 'starter' | 'pro' | 'team'

export interface PlanSelection {
  billing: BillingPeriod
  plan: PlanId
}

interface Plan {
  id: PlanId
  name: string
  /** One line about who the plan is for. */
  pitch: string
  /** Price per month in whole US dollars for each billing period. Zero marks a free plan. */
  price: Readonly<Record<BillingPeriod, number>>
  features: readonly string[]
  /** Button label. The button requests a plan selection; your application owns checkout. */
  cta: string
  recommended?: boolean
}

/**
 * Illustrative plans. Change names, prices, and features here. An annual price is the per-month
 * equivalent when billed yearly: ten months of the monthly price buy the year, so annual billing
 * saves two months.
 */
const plans: readonly Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    pitch: 'For trying an idea on a side project.',
    price: { monthly: 0, annual: 0 },
    features: ['One project', '1 GB of storage', 'Community support'],
    cta: 'Start for free'
  },
  {
    id: 'pro',
    name: 'Pro',
    pitch: 'For makers shipping real work to customers.',
    price: { monthly: 12, annual: 10 },
    features: ['Unlimited projects', '50 GB of storage', 'Custom domains', 'Priority email support'],
    cta: 'Choose Pro',
    recommended: true
  },
  {
    id: 'team',
    name: 'Team',
    pitch: 'For small teams that plan and ship together.',
    price: { monthly: 48, annual: 40 },
    features: ['Everything in Pro', 'Up to 10 members', 'Shared workspaces and roles', 'Single sign-on'],
    cta: 'Choose Team'
  }
]

const billingPeriods = [
  { value: 'monthly', label: 'Monthly', status: 'Showing monthly prices in US dollars.' },
  { value: 'annual', label: 'Annual', status: 'Showing annual prices in US dollars, with 2 months free.' }
] as const satisfies readonly { value: BillingPeriod; label: string; status: string }[]

/** Whole US dollars. Screen readers hear "12 US dollars" for a visible "$12". */
const usd = { currency: 'USD', format: 'currency', maximumFractionDigits: 0, minimumFractionDigits: 0 } as const

const findBillingPeriod = (value: string) => billingPeriods.find(period => period.value === value)

const priceNote = (plan: Plan, billing: BillingPeriod): ReactNode => {
  if (plan.price.monthly === 0) return 'Free forever'

  if (billing === 'monthly') return 'Billed monthly'

  return (
    <>
      Billed annually at <FormattedNumber value={plan.price.annual * 12} {...usd} />
    </>
  )
}

export interface InteractivePricingRecipeProps {
  /** Called when a plan button is pressed. Connect it to your own checkout or sign-up flow. */
  onSelect?: (selection: PlanSelection) => void
}

/** Import `interactive-pricing.css` once in your application, next to the Lumen foundation styles. */
export const InteractivePricingRecipe = ({ onSelect }: InteractivePricingRecipeProps) => {
  const id = useId()
  const [billing, setBilling] = useState<BillingPeriod>('monthly')
  const [status, setStatus] = useState<string>(billingPeriods[0].status)

  return (
    <Stack aria-labelledby={`${id}-title`} as="section" className="lumen-interactive-pricing" gap="group">
      <Typography>
        <h2 id={`${id}-title`}>Plans that grow with your project</h2>
        <p>Start free, then upgrade when your project needs more room.</p>
      </Typography>

      <Stack align="center" direction="horizontal" gap="related" wrap>
        <Segmented
          aria-describedby={`${id}-saving`}
          aria-label="Billing period"
          name={`${id}-billing`}
          options={billingPeriods.map(({ label, value }) => ({ label, value }))}
          value={billing}
          onValueChange={value => {
            const period = findBillingPeriod(value)

            if (!period) return

            setBilling(period.value)

            setStatus(period.status)
          }}
        />
        <Badge id={`${id}-saving`} variant="success">
          <Icon decorative name="gift" size="sm" />
          <span>
            2 months free<VisuallyHidden> with annual billing</VisuallyHidden>
          </span>
        </Badge>
      </Stack>

      <Grid className="lumen-interactive-pricing__plans" columns="auto">
        {plans.map(plan => (
          <Card
            aria-labelledby={`${id}-${plan.id}-name`}
            as="article"
            className="lumen-interactive-pricing__plan"
            data-recommended={plan.recommended ? '' : undefined}
            key={plan.id}
          >
            <CardHeader>
              <Stack align="center" direction="horizontal" gap="related" justify="between" wrap>
                <CardTitle as="h3" id={`${id}-${plan.id}-name`}>
                  {plan.name}
                </CardTitle>
                {plan.recommended && <Badge>Most popular</Badge>}
              </Stack>
              <CardDescription as="p">{plan.pitch}</CardDescription>
            </CardHeader>

            <p className="lumen-interactive-pricing__price">
              <span className="lumen-interactive-pricing__figure">
                <FormattedNumber className="lumen-interactive-pricing__amount" value={plan.price[billing]} {...usd} />
                <span aria-hidden="true" className="lumen-interactive-pricing__unit">
                  / month
                </span>
              </span>
              <VisuallyHidden> per month, </VisuallyHidden>
              <span className="lumen-interactive-pricing__note">{priceNote(plan, billing)}</span>
            </p>

            <Grid
              aria-label={`${plan.name} features`}
              as="ul"
              className="lumen-interactive-pricing__features"
              columns={1}
              gap="sm"
              role="list"
            >
              {plan.features.map(feature => (
                <li className="lumen-interactive-pricing__feature" key={feature}>
                  <Icon className="lumen-interactive-pricing__check" decorative name="check" size="sm" />
                  <span>{feature}</span>
                </li>
              ))}
            </Grid>

            <CardFooter className="lumen-interactive-pricing__action">
              <Button
                className="lumen-interactive-pricing__cta"
                variant={plan.recommended ? 'default' : 'secondary'}
                onClick={() => {
                  setStatus(`Selected ${plan.name} with ${billing} billing.`)

                  onSelect?.({ billing, plan: plan.id })
                }}
              >
                {plan.cta}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </Grid>

      <p className="lumen-interactive-pricing__status" role="status">
        {status}
      </p>
      <p className="lumen-interactive-pricing__fine">
        Illustrative prices in US dollars. Connect plan selections to your own checkout.
      </p>
    </Stack>
  )
}
