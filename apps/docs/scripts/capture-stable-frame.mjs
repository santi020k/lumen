// cspell:words simctl
import { execFile } from 'node:child_process'
import { rename, rm } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'

import sharp from 'sharp'

const [device, output] = process.argv.slice(2)
const temporary = `${output}.${process.pid}.png`
const run = promisify(execFile)
const start = Date.now()
let previous
let stable = 0
try {
  // Permit small animated indicators, but never accept a blank launch frame.
  while (Date.now() - start < 20_000) {
    await delay(400)
    await run('xcrun', ['simctl', 'io', device, 'screenshot', temporary], { timeout: 10_000 })
    const frame = await sharp(temporary).resize(180, 400, { fit: 'fill' }).grayscale().raw().toBuffer()
    const content = frame.subarray(180 * 32, 180 * 380)
    let changed = 0
    let contrast = 0
    for (const [index, value] of content.entries()) {
      if (Math.abs(value - content[0]) > 24) contrast++
      if (previous && Math.abs(value - previous[index]) > 12) changed++
    }
    stable = previous && contrast > 100 && changed < content.length * 0.003 ? stable + 1 : 0
    if (stable >= 2) break
    previous = content
  }
  if (stable < 2) throw new Error(`No stable component frame for ${output}`)
  await rename(temporary, output)
} finally {
  await rm(temporary, { force: true })
}
