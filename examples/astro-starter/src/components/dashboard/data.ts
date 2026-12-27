/**
 * Illustrative numbers for "form", the fictional store in this starter. Every figure on the dashboard
 * comes from this file, so replace it with your own data source and the page follows.
 */

export type PeriodId = '7' | '30' | '90'

export type OrderStatus = 'Delivered' | 'Processing' | 'Shipped'

export interface DashboardPeriod {
  id: PeriodId
  label: string
  /** Size of each chart step, read in chart descriptions. */
  interval: 'Daily' | 'Monthly' | 'Weekly'
  /** One label per chart step. */
  labels: readonly string[]
  /** Revenue in US dollars per step. Their sum is the period total. */
  revenue: readonly number[]
  /** Revenue per step in the period before, for the comparison line and trends. */
  previousRevenue: readonly number[]
  /** Orders per step. Their sum is the period total. */
  orders: readonly number[]
  previousOrders: number
  /** Share of store visits that ended in an order, in percent, per step. */
  conversion: readonly number[]
  /** Average conversion rate of the period before, in percent. */
  previousConversion: number
  /** Revenue by product category, in US dollars. */
  categories: readonly { label: string; value: number }[]
}

export const periods = [
  {
    id: '7',
    label: 'Last 7 days',
    interval: 'Daily',
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    revenue: [420, 610, 580, 720, 690, 840, 960],
    previousRevenue: [400, 520, 560, 640, 650, 780, 905],
    orders: [4, 5, 5, 6, 6, 7, 9],
    previousOrders: 39,
    conversion: [2.9, 3.1, 3.0, 3.3, 3.4, 3.6, 3.9],
    previousConversion: 3.2,
    categories: [
      { label: 'Seating', value: 1990 },
      { label: 'Lighting', value: 1335 },
      { label: 'Tables', value: 1030 },
      { label: 'Ceramics', value: 465 }
    ]
  },
  {
    id: '30',
    label: 'Last 30 days',
    interval: 'Weekly',
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    revenue: [3800, 4220, 4800, 5820],
    previousRevenue: [3700, 3960, 4180, 4744],
    orders: [34, 38, 42, 50],
    previousOrders: 149,
    conversion: [3.0, 3.2, 3.4, 3.6],
    previousConversion: 3.0,
    categories: [
      { label: 'Seating', value: 7470 },
      { label: 'Lighting', value: 5160 },
      { label: 'Tables', value: 3870 },
      { label: 'Ceramics', value: 2140 }
    ]
  },
  {
    id: '90',
    label: 'Last 90 days',
    interval: 'Monthly',
    labels: ['Month 1', 'Month 2', 'Month 3'],
    revenue: [15200, 17440, 18640],
    previousRevenue: [13600, 14540, 15764],
    orders: [138, 154, 164],
    previousOrders: 406,
    conversion: [2.9, 3.1, 3.3],
    previousConversion: 2.8,
    categories: [
      { label: 'Seating', value: 20420 },
      { label: 'Lighting', value: 14240 },
      { label: 'Tables', value: 10860 },
      { label: 'Ceramics', value: 5760 }
    ]
  }
] as const satisfies readonly DashboardPeriod[]

export const defaultPeriod: PeriodId = '30'

export interface DashboardOrder {
  id: string
  item: string
  channel: 'Online store' | 'Studio shop'
  /** ISO date for the `<time>` element. */
  date: string
  amount: number
  status: OrderStatus
}

export const orders = [
  {
    id: 'FM-1053',
    item: 'Column side table',
    channel: 'Online store',
    date: '2026-11-08',
    amount: 129,
    status: 'Processing'
  },
  {
    id: 'FM-1052',
    item: 'Arc table lamp',
    channel: 'Studio shop',
    date: '2026-11-08',
    amount: 89,
    status: 'Processing'
  },
  {
    id: 'FM-1051',
    item: 'Form lounge chair',
    channel: 'Online store',
    date: '2026-11-07',
    amount: 249,
    status: 'Shipped'
  },
  {
    id: 'FM-1050',
    item: 'Still ceramic vase × 2',
    channel: 'Online store',
    date: '2026-11-07',
    amount: 90,
    status: 'Delivered'
  },
  {
    id: 'FM-1049',
    item: 'Arc table lamp',
    channel: 'Studio shop',
    date: '2026-11-06',
    amount: 89,
    status: 'Delivered'
  },
  {
    id: 'FM-1048',
    item: 'Column side table',
    channel: 'Online store',
    date: '2026-11-05',
    amount: 129,
    status: 'Delivered'
  }
] as const satisfies readonly DashboardOrder[]

export const orderStatuses = ['Delivered', 'Shipped', 'Processing'] as const satisfies readonly OrderStatus[]

export interface DashboardGoal {
  id: string
  label: string
  value: number
  target: number
  format: 'count' | 'percent' | 'usd'
}

/** Quarter-to-date progress. Goals stay fixed while the reporting period changes. */
export const goals = [
  { id: 'revenue', label: 'Revenue', value: 51280, target: 60000, format: 'usd' },
  { id: 'orders', label: 'Orders', value: 456, target: 520, format: 'count' },
  { id: 'returning', label: 'Returning customers', value: 31, target: 35, format: 'percent' },
  { id: 'reviews', label: 'New product reviews', value: 42, target: 50, format: 'count' }
] as const satisfies readonly DashboardGoal[]

export interface DashboardActivity {
  title: string
  detail: string
  /** ISO date and time for the `<time>` element. */
  dateTime: string
  /** Visible time, written for people. */
  time: string
  /** Whether the event still needs work. The Dots theme shows it as a dot status indicator. */
  state: 'done' | 'in-progress'
  /** Short visible description of `state`. */
  stateLabel: string
}

export const activity = [
  {
    title: 'Order FM-1053 placed',
    detail: 'Column side table, paid online.',
    dateTime: '2026-11-08T16:42',
    time: 'Nov 8, 4:42 PM',
    state: 'in-progress',
    stateLabel: 'Awaiting fulfillment'
  },
  {
    title: 'Order FM-1051 shipped',
    detail: 'Form lounge chair, out with the courier.',
    dateTime: '2026-11-08T10:15',
    time: 'Nov 8, 10:15 AM',
    state: 'in-progress',
    stateLabel: 'In transit'
  },
  {
    title: 'New five-star review',
    detail: '“Warm light, beautifully made.” on the Arc table lamp.',
    dateTime: '2026-11-07T18:05',
    time: 'Nov 7, 6:05 PM',
    state: 'done',
    stateLabel: 'Published'
  },
  {
    title: 'Restock received',
    detail: '24 Still ceramic vases added to inventory.',
    dateTime: '2026-11-07T09:30',
    time: 'Nov 7, 9:30 AM',
    state: 'done',
    stateLabel: 'In stock'
  }
] as const satisfies readonly DashboardActivity[]

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

/** Totals and changes for one period, derived from its series so edits stay consistent. */
export const summarizePeriod = (period: DashboardPeriod) => {
  const revenue = sum(period.revenue)
  const previousRevenue = sum(period.previousRevenue)
  const orderCount = sum(period.orders)
  const conversion = sum(period.conversion) / Math.max(1, period.conversion.length)

  return {
    revenue,
    revenueChange: revenue / previousRevenue - 1,
    orders: orderCount,
    ordersChange: orderCount / period.previousOrders - 1,
    averageOrder: revenue / orderCount,
    averageOrderChange: revenue / orderCount / (previousRevenue / period.previousOrders) - 1,
    conversion,
    conversionChange: conversion - period.previousConversion
  }
}
