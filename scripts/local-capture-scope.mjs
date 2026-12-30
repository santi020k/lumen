import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

import { captureOwners, visualExamples } from './capture-references.mjs'
import { changedPaths } from './classify-workflow-paths.mjs'

export function selectLocalCaptures(platform, paths) {
  if (platform === 'visual') return visualExamples(paths)
  const selected = captureOwners(platform, paths)
  if (selected || !paths.length) return selected
  // A change confined to another renderer's examples cannot alter this phone's screenshots.
  if (visualExamples(paths) || ['apple', 'android', 'react-native'].some(other => captureOwners(other, paths)))
    return 'unaffected'
  return ''
}

// The push base may already contain unverified changes. Compare the entire topic against main.
// An empty selection always means full coverage.
export function localCaptureScope(platform, env = process.env, cwd = process.cwd()) {
  if (env.QUALITY_HOOK !== 'pre-push' || !env.QUALITY_PUSH_HEAD || !env.QUALITY_PUSH_BASE) return ''
  const git = (...args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  try {
    if (git('rev-parse', 'HEAD') !== env.QUALITY_PUSH_HEAD || git('status', '--porcelain', '--untracked-files=all'))
      return ''
    const paths = changedPaths('refs/remotes/origin/main', env.QUALITY_PUSH_HEAD, cwd)
    return selectLocalCaptures(platform, paths)
  } catch {
    return ''
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.stdout.write(localCaptureScope(process.argv[2]))
