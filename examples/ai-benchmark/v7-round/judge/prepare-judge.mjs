// Usage: node judge/prepare-judge.mjs <BENCH_ROOT> <run>...
// Builds the blind review folder from each run's verify-<arm>/screens:
//   <BENCH_ROOT>/<JUDGE_NAME>/blind/spec.md     the app spec, with nothing about approaches or libraries
//   <BENCH_ROOT>/<JUDGE_NAME>/blind/<letter>/   one app's screenshots, renamed to <view>-<width>-<theme>.png
//   <BENCH_ROOT>/<JUDGE_NAME>/key.json          letter -> run and arm, readable only by the owner, outside blind/
// Letters are assigned in a shuffled order; JUDGE_SEED repeats a shuffle. ARMS limits the arms (default: every
// verify-<arm> folder in each run). JUDGE_NAME defaults to judge. The folder must not exist yet.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const [root, ...runs] = process.argv.slice(2)
if (!root || runs.length === 0) {
  console.error('Usage: node judge/prepare-judge.mjs <BENCH_ROOT> <run>...')
  process.exit(1)
}
const benchRoot = path.resolve(root)
const judgeDir = path.join(benchRoot, process.env.JUDGE_NAME ?? 'judge')
const blindDir = path.join(judgeDir, 'blind')
if (fs.existsSync(judgeDir)) {
  console.error(`${judgeDir} exists; set JUDGE_NAME for a new review or remove it`)
  process.exit(1)
}

// The 12 screenshots verify.mjs settles before capturing. All are full pages except the dialog, which is the viewport.
const screens = [
  ['overview', 1440], ['fleet', 1440], ['settings', 1440], ['schedule-dialog', 1440], ['overview', 390], ['fleet', 390]
].flatMap(([view, width]) => ['light', 'dark'].map(theme => `${view}-${width}-${theme}.png`))

const armFilter = process.env.ARMS?.split(/\s+/u).filter(Boolean)
const entries = runs.flatMap(run => {
  const runDir = path.join(benchRoot, run)
  if (!fs.existsSync(runDir)) throw new Error(`No run folder ${runDir}`)
  return fs.readdirSync(runDir).filter(name => /^verify-[\w-]+$/u.test(name) && fs.statSync(path.join(runDir, name)).isDirectory())
    .map(name => ({ run, arm: name.slice('verify-'.length), source: path.join(runDir, name) }))
    .filter(entry => !armFilter || armFilter.includes(entry.arm))
})
if (entries.length < 2) throw new Error(`Found ${entries.length} verified apps; the review needs at least two`)
if (entries.length > 26) throw new Error('At most 26 apps per review; split the runs across reviews')

// Seeded Fisher-Yates shuffle (mulberry32), so a recorded seed reproduces the letters.
const seed = process.env.JUDGE_SEED ? Number(process.env.JUDGE_SEED) : crypto.randomInt(2 ** 31)
let state = seed >>> 0
const random = () => {
  state = (state + 0x6d2b79f5) >>> 0
  let t = state
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const order = [...entries]
for (let i = order.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1))
  ;[order[i], order[j]] = [order[j], order[i]]
}

// Copies get one fixed timestamp, so file times don't reveal which app was verified first.
const fixedTime = new Date('2026-01-01T00:00:00Z')
const sha256 = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
fs.mkdirSync(blindDir, { recursive: true })
const key = { createdAt: new Date().toISOString(), seed, runs, blindDir, letters: {} }
order.forEach((entry, index) => {
  const letter = String.fromCharCode(65 + index)
  const out = path.join(blindDir, letter)
  fs.mkdirSync(out)
  const present = []
  const missing = []
  for (const name of screens) {
    const from = path.join(entry.source, 'screens', name)
    if (!fs.existsSync(from)) {
      missing.push(name)
      continue
    }
    // Re-encoding isn't needed: Playwright writes PNGs without text chunks, so the bytes carry no app or arm name.
    fs.copyFileSync(from, path.join(out, name))
    fs.utimesSync(path.join(out, name), fixedTime, fixedTime)
    present.push({ name, sha256: sha256(from) })
  }
  if (missing.length) {
    const why = present.length === 0 ? 'No screenshots: this app could not be rendered.' : 'These screenshots could not be captured:'
    fs.writeFileSync(path.join(out, 'missing.txt'), `${why}\n${missing.map(name => `- ${name}`).join('\n')}\n`)
    fs.utimesSync(path.join(out, 'missing.txt'), fixedTime, fixedTime)
  }
  fs.utimesSync(out, fixedTime, fixedTime)
  key.letters[letter] = { run: entry.run, arm: entry.arm, source: entry.source, screens: present, missing }
})

// The spec is the agents' requirements list plus the seed facts a reviewer can check on screen. It must not name an
// approach, a library or the benchmark; the check below fails the preparation if it does.
const requirements = fs.readFileSync(path.join(here, '..', 'requirements.txt'), 'utf8').trim()
const spec = `# Orbit: app spec for the review

Orbit is a ground-station console for a small satellite fleet: a web app built with React and TypeScript. Several
builders received the same written spec and seed data, and each folder here holds screenshots of one builder's app.

## Requirements given to every builder

${requirements}

Keyboard behavior, focus handling and TypeScript (parts of items 1, 3, 4, 5 and 6) can't be seen in screenshots and
are checked elsewhere. Judge only what the screenshots show.

## Seed data every app shows

- 8 satellites: Kestrel-1, Lyra, Meridian, Nimbus-4, Osprey, Pallas, Quill and Rigel-2. Pallas is offline, so 7 are
  online. Nimbus-4 and Quill are in safe mode; Lyra and Rigel-2 are degraded.
- Average battery 54%. Battery levels run from 8% (Pallas) to 92% (Kestrel-1).
- 4 ground stations, 8 passes (5 in the next 24 hours), 4 operators, and 6 alerts, 4 of them open.

## Screenshots in each folder

Each folder is one app. File names are \`<view>-<width>-<theme>.png\`:

| File | What it shows |
| --- | --- |
${screens.map(name => {
  const [, view, width, theme] = /^(.+)-(\d+)-(light|dark)\.png$/u.exec(name) ?? []
  const what = view === 'schedule-dialog' ? 'The Fleet page with the Schedule command dialog open (visible viewport only)' : `The ${view[0].toUpperCase()}${view.slice(1)} page, full length`
  return `| \`${name}\` | ${what}, ${width} px wide, ${theme} theme |`
}).join('\n')}

A \`missing.txt\` file lists any screenshot that could not be captured for that app.
`
const leak = /lumen|vanilla|shadcn|\bmui\b|mantine|antd|benchmark|\barm\b/iu.exec(spec)
if (leak) throw new Error(`spec.md names "${leak[0]}"; remove it before the review`)
fs.writeFileSync(path.join(blindDir, 'spec.md'), spec)
fs.utimesSync(path.join(blindDir, 'spec.md'), fixedTime, fixedTime)
fs.writeFileSync(path.join(judgeDir, 'key.json'), `${JSON.stringify(key, null, 1)}\n`, { mode: 0o600 })
console.log(`${order.length} apps in ${blindDir} (seed ${seed}); key in ${path.join(judgeDir, 'key.json')}`)
