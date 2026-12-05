// Usage: node compare-consistency.mjs <fieldnote verify.json> <ledger verify.json>
// Cross-project consistency: the share of Ledger's computed style values that Fieldnote, built in an
// earlier session with the same approach, already uses. 1 means Ledger introduced no new value.
import fs from 'node:fs'

const [fieldnotePath, ledgerPath] = process.argv.slice(2)
const fieldnote = JSON.parse(fs.readFileSync(fieldnotePath, 'utf8')).consistencyValues
const ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8')).consistencyValues
const out = {}
for (const key of Object.keys(ledger)) {
  const known = new Set(fieldnote[key] ?? [])
  const values = ledger[key]
  const shared = values.filter(value => known.has(value)).length
  out[key] = { ledger: values.length, shared, containment: values.length ? Number((shared / values.length).toFixed(2)) : 1 }
}
console.log(JSON.stringify(out, null, 1))
