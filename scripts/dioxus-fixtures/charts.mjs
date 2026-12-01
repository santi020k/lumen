// Parity cases for the lumen-dioxus charts group. Rendered by scripts/generate-dioxus-fixtures.mjs
// into packages/dioxus/tests/fixtures/charts.json and checked by tests/parity_charts.rs.
const currency = value => `$${value}`

const calendarData = [
  { date: '2024-02-26', value: 2 },
  { date: '2024-02-28', value: 7 },
  { date: '2024-02-29', value: null },
  { date: '2024-03-02', value: 4.5 },
  { date: '2024-03-04', value: 0 }
]

const comparisonData = [
  { id: 'north', label: 'North', reference: 40, value: 64 },
  { id: 'south', label: 'South', reference: 52, tone: 'danger', value: 31 },
  { id: 'west', label: 'West', reference: null, value: 12 },
  { id: 'east', label: 'East', reference: 18, value: null }
]

const waterfallData = [
  { id: 'start', kind: 'total', label: 'Opening', value: 120 },
  { id: 'sales', label: 'Sales', value: 45 },
  { id: 'refunds', label: 'Refunds', value: -18 },
  { id: 'fees', label: 'Fees', tone: 'warning', value: -7.5 },
  { id: 'close', kind: 'total', label: 'Closing', value: 139.5 }
]

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']

const revenue = {
  data: months.map((x, index) => ({ x, y: [42, 58, 51, 73, 66, 88][index] })),
  id: 'revenue',
  label: 'Revenue'
}

const costs = {
  data: [
    { x: 'Jan', y: 30 },
    { x: 'Feb', y: null },
    { x: 'Mar', y: 44 },
    { id: 'apr-costs', x: 'Apr', y: 39 },
    { x: 'Jul', y: 12 }
  ],
  id: 'costs',
  label: 'Costs'
}

const noop = () => undefined

export default ({ h, L }) => ({
  'bar-chart': h(L.BarChart, { description: 'Monthly, in thousands', heading: 'Revenue', series: [revenue] }),
  'bar-chart-activation': h(L.BarChart, { onDatumActivate: noop, series: [revenue, costs] }),
  'bar-chart-empty': h(L.BarChart, { emptyLabel: 'Nothing to show', series: [] }),
  'bar-chart-format': h(L.BarChart, {
    formatCategory: category => `Month ${category}`,
    formatValue: currency,
    series: [revenue],
    showTable: true
  }),
  'bar-chart-grouped': h(L.BarChart, { series: [revenue, costs], value: '$420k' }),
  'bar-chart-horizontal': h(L.BarChart, {
    orientation: 'horizontal',
    series: [{
      data: [
        { x: 'ops', xLabel: 'Customer success and onboarding', y: 12 },
        { x: 'eng', xLabel: 'Engineering', y: 31 },
        { x: 'mkt', xLabel: 'Marketing', y: -4 }
      ],
      id: 'headcount',
      label: 'Headcount'
    }],
    showLegend: true
  }),
  'bar-chart-stacked': h(L.BarChart, {
    layout: 'stacked',
    series: [
      { data: [{ x: 1, y: 5 }, { x: 2, y: -3 }, { x: 3, y: 8 }], id: 'a', label: 'A', tone: 'success' },
      { data: [{ x: 1, y: 2 }, { x: 2, y: -6 }, { x: 3, y: 1.5 }], id: 'b', label: 'B', tone: 'danger' }
    ],
    showTable: false
  }),
  'box-plot': h(L.BoxPlot, {
    data: [
      { id: 'api', label: 'API', max: 410, median: 180, min: 40, outliers: [520, 520, 610], q1: 120, q3: 260 },
      { id: 'web', label: 'Web', max: 300, median: 150, min: 90, q1: 110, q3: 210, tone: 'accent' },
      { id: 'jobs', label: 'Jobs', max: null, median: null, min: null, q1: null, q3: null }
    ],
    heading: 'Latency'
  }),
  'box-plot-custom': h(L.BoxPlot, {
    data: [{ id: 'a', label: 'Batch', max: 9, median: 5, min: -2, q1: 3, q3: 7 }],
    domain: { max: 10, min: -5 },
    formatValue: currency,
    showTable: false,
    statisticLabels: { median: 'Middle', outliers: 'Extremes' }
  }),
  'box-plot-empty': h(L.BoxPlot, { data: [] }),
  'box-plot-invalid': h(L.BoxPlot, {
    data: [{ id: 'a', label: 'Bad', max: 3, median: 5, min: 1, q1: 2, q3: 4 }],
    summary: 'Custom summary'
  }),
  'bullet-chart': h(L.BulletChart, {
    heading: 'Quarterly revenue',
    ranges: [
      { end: 100, label: 'Good', tone: 'success' },
      { end: 50, label: 'Poor' },
      { end: 75, label: 'Fair' }
    ],
    target: 80,
    value: 72
  }),
  'bullet-chart-custom': h(L.BulletChart, {
    formatValue: currency,
    showTable: false,
    target: 10,
    targetLabel: 'Goal',
    tone: 'brand',
    value: -20,
    valueLabel: 'Margin'
  }),
  'bullet-chart-invalid': h(L.BulletChart, { domain: { max: 100, min: 10 }, target: 50, value: 30 }),
  'bullet-chart-missing': h(L.BulletChart, { ranges: [{ end: 40, label: 'Low' }], target: 30, value: null }),
  'calendar-heatmap': h(L.CalendarHeatmap, {
    data: calendarData,
    endDate: '2024-03-05',
    heading: 'Deployments',
    startDate: '2024-01-29'
  }),
  'calendar-heatmap-empty': h(L.CalendarHeatmap, { endDate: '2024-01-03', startDate: '2024-01-01' }),
  'calendar-heatmap-invalid': h(L.CalendarHeatmap, {
    data: [{ date: '2024-04-01', value: 3 }],
    endDate: '2024-03-05',
    startDate: '2024-03-01'
  }),
  'calendar-heatmap-monday': h(L.CalendarHeatmap, {
    data: calendarData,
    domain: { max: 10, min: 0 },
    endDate: '2024-03-05',
    formatValue: currency,
    showTable: false,
    startDate: '2024-02-26',
    weekStartsOn: 1,
    weekdayLabels: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  }),
  'chart-motion': h(L.ChartMotion, null, h(L.FunnelChart, { data: [{ id: 'a', label: 'Visits', value: 10 }] })),
  'chart-motion-class': h(L.ChartMotion, { className: 'extra', duration: 'fast', id: 'motion' }, 'Content'),
  'dumbbell-chart': h(L.DumbbellChart, { data: comparisonData, heading: 'Regional change', valueLabel: 'After' }),
  'dumbbell-chart-custom': h(L.DumbbellChart, {
    data: comparisonData.slice(0, 2),
    domain: { max: 100, min: 0 },
    formatValue: currency,
    referenceLabel: 'Q1',
    showTable: false
  }),
  'dumbbell-chart-invalid': h(L.DumbbellChart, { data: comparisonData, domain: { max: 50, min: 0 } }),
  'funnel-chart': h(L.FunnelChart, {
    data: [
      { id: 'visits', label: 'Visits', value: 1200 },
      { id: 'leads', label: 'Sign-ups', value: 300 },
      { id: 'trials', label: 'Trials', value: null },
      { id: 'paid', label: 'Paid', tone: 'success', value: 45 }
    ],
    heading: 'Conversion'
  }),
  'funnel-chart-empty': h(L.FunnelChart, { data: [] }),
  'funnel-chart-invalid': h(L.FunnelChart, { data: [{ id: 'a', label: 'A', value: -1 }] }),
  'funnel-chart-zero': h(L.FunnelChart, {
    data: [{ id: 'a', label: 'A', value: 0 }, { id: 'b', label: 'B', value: 0 }],
    formatValue: currency,
    showTable: false
  }),
  histogram: h(L.Histogram, {
    bins: [
      { count: 4, end: 20, start: 10 },
      { count: 9, end: 30, start: 20 },
      { count: 2, end: 10, start: 0 },
      { count: 0, end: 40, label: 'Long tail', start: 30 }
    ],
    heading: 'Response times'
  }),
  'histogram-density': h(L.Histogram, {
    bins: [{ count: 10, end: 5, start: 0 }, { count: 6, end: 20, start: 5 }],
    formatBoundary: value => `${value}ms`,
    frequency: 'density',
    tone: 'accent'
  }),
  'histogram-empty': h(L.Histogram, { bins: [] }),
  'histogram-invalid': h(L.Histogram, {
    bins: [{ count: 10, end: 5, start: 0 }, { count: 6, end: 20, start: 5 }],
    valueLabel: 'Requests'
  }),
  'lollipop-chart': h(L.LollipopChart, { data: comparisonData, heading: 'Scores' }),
  'lollipop-chart-empty': h(L.LollipopChart, { data: [] }),
  'lollipop-chart-negative': h(L.LollipopChart, {
    'aria-label': 'Change',
    data: [{ id: 'a', label: 'Alpha', value: -12.5 }, { id: 'b', label: 'Beta', value: 30 }],
    showTable: false
  }),
  'lollipop-chart-invalid': h(L.LollipopChart, { data: [{ id: 'a', label: 'A', value: 1 }, { id: 'a', label: 'B', value: 2 }] }),
  'waterfall-chart': h(L.WaterfallChart, { data: waterfallData, heading: 'Cash flow' }),
  'waterfall-chart-currency': h(L.WaterfallChart, { data: waterfallData.slice(0, 3), formatValue: currency, showTable: false }),
  'waterfall-chart-empty': h(L.WaterfallChart, { data: [] }),
  'waterfall-chart-invalid': h(L.WaterfallChart, { data: [{ id: 'a', label: 'A', value: 1 }, { id: 'a', label: 'B', value: 2 }] }),
  sparkline: h(L.Sparkline, { values: [3, 7, 4, 9, 6] }),
  'sparkline-area-tone': h(L.Sparkline, { area: true, label: 'Revenue', tone: 'success', values: [1, Number.NaN, 4, 2, 8] }),
  'sparkline-empty': h(L.Sparkline),
  'sparkline-no-endpoint': h(L.Sparkline, { className: 'extra', showEndpoint: false, values: [-2, -5, -1] })
})
