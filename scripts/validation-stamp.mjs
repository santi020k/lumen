import { beginValidation, recordValidation } from './lib/validation-stamp.mjs'

// `pnpm run validate` calls `begin` before its checks and `record` after they all pass.
const [command] = process.argv.slice(2)

if (command === 'begin') {
  if (!beginValidation(process.cwd())) {
    process.stdout.write('The checkout has local changes, so this validation will not let the pre-push hook skip.\n')
  }
} else if (command === 'record') {
  const tree = recordValidation(process.cwd())

  if (tree) process.stdout.write(`Validated tree ${tree.slice(0, 12)}: pushing it skips the pre-push checks.\n`)
} else {
  process.stderr.write('Usage: node scripts/validation-stamp.mjs begin|record\n')

  process.exitCode = 2
}
