// cspell:words simctl
import { execFile } from 'node:child_process'
import { rename, rm } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'

import sharp from 'sharp'

import { captureOutcome, hasContinuousMotion, isSettled } from './frame-stability.mjs'

const [device, output] = process.argv.slice(2)
// These examples animate continuously. Check layout stability on a smoothed sample
// while retaining every original pixel for the independent gallery comparison.
const animated = hasContinuousMotion(output)
const temporary = `${output}.${process.pid}.png`
const run = promisify(execFile)
// Hosted simulators occasionally stall a single `simctl io` call. Recover from a bounded
// number of timeouts only; every other failure still fails the capture immediately.
const maxTimeoutRetries = 2
// A screenshot timeout followed by exhausted retries or an expired frame deadline
// signals a stalled simulator. Ordinary frame instability never requests a reboot.
const screenshotStalledStatus = 75
const isTimeout = error => error?.killed === true || error?.code === 'ETIMEDOUT'
let deadline = Date.now() + 60_000
let timeoutRetries = 0
let stalled = false
let previous
let stable = 0
try {
  // Permit small animated indicators, but never accept a blank launch frame.
  while (Date.now() < deadline) {
    await delay(400)
    try {
      await run('xcrun', ['simctl', 'io', device, 'screenshot', temporary], { timeout: 30_000 })
    } catch (error) {
      if (!isTimeout(error)) throw error
      if (timeoutRetries >= maxTimeoutRetries) {
        stalled = true
        break
      }
      timeoutRetries += 1
      process.stderr.write(
        `simctl screenshot timed out for ${output}; retry ${timeoutRetries} of ${maxTimeoutRetries}\n`
      )
      // A stalled call may leave a partial file and breaks the consecutive-frame sequence.
      await rm(temporary, { force: true })
      previous = undefined
      stable = 0
      deadline = Date.now() + 60_000
      continue
    }
    const sample = sharp(temporary).resize(180, 400, { fit: 'fill' }).removeAlpha().grayscale()
    if (animated) sample.blur(3)
    const frame = await sample.raw().toBuffer()
    const content = frame.subarray(180 * 32, 180 * 380)
    stable = isSettled(content, previous, animated) ? stable + 1 : 0
    if (stable >= 2) break
    previous = content
  }
  const outcome = captureOutcome({ stable, stalled, timeoutRetries })
  if (outcome === 'stalled') {
    process.stderr.write(`simctl screenshot kept timing out for ${output} after ${maxTimeoutRetries} retries\n`)
    process.exitCode = screenshotStalledStatus
  } else if (outcome === 'stalled-deadline') {
    process.stderr.write(
      `No stable component frame for ${output} before the deadline. Simulator stalled after a screenshot timeout.\n`
    )
    process.exitCode = screenshotStalledStatus
  } else if (outcome === 'unstable') {
    throw new Error(`No stable component frame for ${output}`)
  } else {
    await rename(temporary, output)
  }
} finally {
  await rm(temporary, { force: true })
}
