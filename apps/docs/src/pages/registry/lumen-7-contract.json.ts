import type { APIRoute } from 'astro'

import contract from '../../../../../registry/lumen-7-contract.json' with { type: 'json' }

// Serve the contract from the same revision as the draft migration guide.
export const GET: APIRoute = () => Response.json(contract)
