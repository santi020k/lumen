import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

import { targets } from './deployment-guard.mjs'

export const planRetries = ({ revision, head, target, repository, read, report }) => {
  if (!/^[a-f0-9]{40}$/u.test(revision) || revision !== head || read('commits/main').sha !== head)
    throw new Error('Retry requires the current main revision')
  if (target !== 'all' && !targets.includes(target)) throw new Error('Unknown deployment target')

  const matrix = []
  for (const name of target === 'all' ? targets : [target]) {
    const file = `deploy-${name}.yml`
    const { workflow_runs: runs } = read(`actions/workflows/${file}/runs?branch=main&head_sha=${head}&per_page=1`)
    if (!Array.isArray(runs)) throw new Error('Missing workflow history')
    const run = runs[0]
    if (run?.status !== 'completed' || run.conclusion !== 'failure') {
      report(`${name} skipped (${run?.conclusion ?? run?.status ?? 'no run'})`)
      continue
    }
    if (
      run.head_sha !== head ||
      run.head_branch !== 'main' ||
      run.head_repository?.full_name !== repository ||
      run.path !== `.github/workflows/${file}` ||
      !Number.isSafeInteger(run.id) ||
      run.id < 1 ||
      !Number.isSafeInteger(run.run_attempt) ||
      run.run_attempt < 1
    )
      throw new Error(`Invalid deployment evidence for ${name}`)
    matrix.push({ target: name, id: run.id, attempt: run.run_attempt })
    report(`${name} selected (failed run ${run.id}, attempt ${run.run_attempt})`)
  }
  return matrix
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_SHA: head, GITHUB_REPOSITORY: repository, TARGET: target, REVISION: revision } = process.env
  const matrix = planRetries({
    head,
    repository,
    target,
    revision,
    read: path => JSON.parse(execFileSync('gh', ['api', `repos/${repository}/${path}`], { encoding: 'utf8' })),
    report: line => appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${line}\n`)
  })
  appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${JSON.stringify(matrix)}\n`)
}
