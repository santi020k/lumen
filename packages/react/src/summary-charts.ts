import {
  type LumenSummaryName,
  type LumenSummaryNode,
  type LumenSummaryProps,
  lumenSummaryViews
} from '@santi020k/lumen-core/summary-charts'
import { createElement, type ReactElement, type ReactNode } from 'react'

function render(tree: LumenSummaryNode, className?: string, children?: ReactNode): ReactElement {
  const { class: base, ...attrs } = tree.attrs
  const props: Record<string, unknown> = { ...attrs }
  if (base || className) props.className = [base, className].filter(Boolean).join(' ')
  if (attrs['data-gradient']) props.style = { backgroundImage: attrs['data-gradient'] }
  const content: ReactNode[] = tree.children.map(child => (typeof child === 'string' ? child : render(child)))
  if (children !== undefined) content.push(children)
  return createElement(tree.tag, props, ...content)
}

type SummaryComponent<Name extends LumenSummaryName> = (
  props: LumenSummaryProps<Name> & { className?: string }
) => ReactElement
function component<Name extends LumenSummaryName>(
  view: (props: LumenSummaryProps<Name>) => LumenSummaryNode
): SummaryComponent<Name> {
  return props => render(view(props), props.className)
}

export const WaffleChart = component<'WaffleChart'>(lumenSummaryViews.WaffleChart)
export const SlopeChart = component<'SlopeChart'>(lumenSummaryViews.SlopeChart)
export const DataLegend = component<'DataLegend'>(lumenSummaryViews.DataLegend)
export const RadarChart = component<'RadarChart'>(lumenSummaryViews.RadarChart)
export const Treemap = component<'Treemap'>(lumenSummaryViews.Treemap)
export const ColorScale = component<'ColorScale'>(lumenSummaryViews.ColorScale)
export const GaugeChart = component<'GaugeChart'>(lumenSummaryViews.GaugeChart)
export const ProgressRing = component<'ProgressRing'>(lumenSummaryViews.ProgressRing)
export function MetricComparisonCard(
  props: LumenSummaryProps<'MetricComparisonCard'> & { className?: string; children?: ReactNode }
) {
  return render(lumenSummaryViews.MetricComparisonCard(props), props.className, props.children)
}
