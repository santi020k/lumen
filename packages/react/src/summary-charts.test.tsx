import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

import {
  ColorScale,
  DataLegend,
  GaugeChart,
  MetricComparisonCard,
  ProgressRing,
  RadarChart,
  SlopeChart,
  Treemap,
  WaffleChart
} from './summary-charts.js'

test('renders all nine summaries and exact values on the server', () => {
  const data = [
    { label: 'Team <A>', value: 3 },
    { label: 'B', value: 5 },
    { label: 'C', value: 2 }
  ]
  const html = renderToStaticMarkup(
    <>
      <WaffleChart label="Share" data={data} total={20} />
      <SlopeChart label="Change" data={[{ label: 'Team', before: null, after: 2 }]} />
      <RadarChart label="Profile" data={data} max={5} />
      <Treemap label="Area" data={data} />
      <ColorScale
        label="Load"
        stops={[
          { label: 'Low', color: '#fff' },
          { label: 'High', color: '#000' }
        ]}
      />
      <GaugeChart label="Gauge" value={120} />
      <ProgressRing label="Steps" value={1} max={4} />
      <MetricComparisonCard label="Cost" previousLabel="Last week" value={3} previous={4} better="lower">
        <DataLegend label="Teams" data={data} />
      </MetricComparisonCard>
    </>
  )
  expect(html).toContain('Team &lt;A&gt;')
  expect(html).toContain('10 (50%)')
  expect(html).toContain('Not available → 2')
  expect(html).toContain('linear-gradient')
  expect(html).toContain('aria-valuenow="100"')
  expect(html).toContain('25%')
  expect(html).toContain('data-change="success"')
  expect(html).toContain('aria-label="Teams"')
})
