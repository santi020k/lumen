// cspell:words simctl
import { execFile } from 'node:child_process'
import { rename, rm } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'

import sharp from 'sharp'

import { hasContinuousMotion, isSettled } from './frame-stability.mjs'

const [device, output] = process.argv.slice(2)
// These examples animate continuously. Check layout stability on a smoothed sample
// while retaining every original pixel for the independent gallery comparison.
const animated = hasContinuousMotion(output)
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
    const sample = sharp(temporary).resize(180, 400, { fit: 'fill' }).removeAlpha().grayscale()
    if (animated) sample.blur(3)
    const frame = await sample.raw().toBuffer()
    const content = frame.subarray(180 * 32, 180 * 380)
    stable = isSettled(content, previous, animated) ? stable + 1 : 0
    if (stable >= 2) break
    previous = content
  }
  if (stable < 2) throw new Error(`No stable component frame for ${output}`)
  await rename(temporary, output)
} finally {
  await rm(temporary, { force: true })
}
