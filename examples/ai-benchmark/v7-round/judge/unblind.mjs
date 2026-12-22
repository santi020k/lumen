// Usage: node judge/unblind.mjs <judgeDir>
// Joins the judge's scores (scores.json, from run-judge.sh) with the letter key (key.json, from prepare-judge.mjs).
// Writes <judgeDir>/unblinded.json with each app's run, arm, scores, mean, rank, issues and rationale, and prints a
// Markdown table. Run it only after the judge session has ended.
import fs from 'node:fs'
import path from 'node:path'

const judgeDir = process.argv[2]
if (!judgeDir) {
  console.error('Usage: node judge/unblind.mjs <judgeDir>')
  process.exit(1)
}
const criteria = ['visualPolish', 'layoutHierarchy', 'consistency', 'mobile', 'darkMode', 'specCompleteness']
const key = JSON.parse(fs.readFileSync(path.join(judgeDir, 'key.json'), 'utf8'))
const report = JSON.parse(fs.readFileSync(path.join(judgeDir, 'scores.json'), 'utf8'))
const verdict = report.verdict
if (!verdict) throw new Error('scores.json has no verdict')
if (!report.usable) console.error('Warning: scores.json is marked unusable; see its problems and audit')

const apps = Object.entries(key.letters).map(([letter, entry]) => {
  const scored = verdict.apps?.[letter] ?? {}
  const values = criteria.map(name => scored.scores?.[name]).filter(Number.isFinite)
  return {
    letter, run: entry.run, arm: entry.arm,
    scores: scored.scores ?? null,
    mean: values.length === criteria.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100 : null,
    rank: Array.isArray(verdict.ranking) && verdict.ranking.includes(letter) ? verdict.ranking.indexOf(letter) + 1 : null,
    best: verdict.best === letter,
    missingScreens: entry.missing,
    issues: scored.issues ?? [],
    rationale: scored.rationale ?? null
  }
}).sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))

const best = apps.find(app => app.best)
const out = {
  judge: path.basename(path.resolve(judgeDir)), seed: key.seed, runs: key.runs, usable: report.usable, problems: report.problems,
  session: report.session, audit: report.audit,
  best: best ? { letter: best.letter, run: best.run, arm: best.arm, reason: verdict.bestReason ?? null } : null,
  apps
}
fs.writeFileSync(path.join(judgeDir, 'unblinded.json'), `${JSON.stringify(out, null, 1)}\n`)

const short = { visualPolish: 'Polish', layoutHierarchy: 'Layout', consistency: 'Consistency', mobile: 'Mobile 390', darkMode: 'Dark', specCompleteness: 'Spec' }
console.log(`| Rank | Letter | Run | Arm | ${criteria.map(c => short[c]).join(' | ')} | Mean |`)
console.log(`| ---: | --- | --- | --- | ${criteria.map(() => '---:').join(' | ')} | ---: |`)
for (const app of apps) console.log(`| ${app.rank ?? ''} | ${app.letter} | ${app.run} | \`${app.arm}\` | ${criteria.map(c => app.scores?.[c] ?? '').join(' | ')} | ${app.mean ?? ''} |`)
if (best) console.log(`\nBest overall: ${best.letter} (${best.run} / ${best.arm}).`)
