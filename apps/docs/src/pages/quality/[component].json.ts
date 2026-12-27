import type { APIRoute } from 'astro'

import { qualityDashboard } from '../../data/quality-dashboard'
import { qualityReport } from '../../data/quality-report'

export const getStaticPaths = () =>
  qualityDashboard.rows.map(row => ({
    params: { component: row.name },
    props: { report: qualityReport(row) }
  }))

export const GET: APIRoute = ({ props }) => Response.json(props.report)
