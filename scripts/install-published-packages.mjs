import { spawnSync } from 'node:child_process'
import { setTimeout } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

// cspell:words ETARGET

// npm can take several minutes to serve a new version everywhere: the 6.0.0 predecessors needed a
// manual rerun when the window was six 20-second waits. Sixteen 30-second waits cover about 8 minutes.
const propagationAttempts = 16

const tarballNotFoundMarker = ' 404 Not Found - GET '

const installationDiagnostic = result => [result.stdout, result.stderr].filter(Boolean).join('\n')

/**
 * Whether npm failed only because a new tarball isn't served everywhere yet. The 6.0.0 release saw
 * npm list a version and then get a cached 404 for its tarball. A missing package fails on the
 * metadata request instead, which isn't a `.tgz` URL, so it still fails at once; a missing version
 * of an existing package reports ETARGET and is retried as propagation.
 *
 * @param {string} diagnostic
 * @returns {boolean}
 */
const isTarballPropagationFailure = diagnostic =>
  /^npm (?:error|ERR!) code E404$/mu.test(diagnostic) &&
  diagnostic.split('\n').some(line => {
    const markerStart = line.indexOf(tarballNotFoundMarker)

    if (markerStart === -1) return false

    const [url = ''] = line.slice(markerStart + tarballNotFoundMarker.length).split(' ', 1)

    return url.startsWith('https://') && url.endsWith('.tgz')
  })

/**
 * @param {string} diagnostic
 * @returns {boolean}
 */
const isPropagationFailure = diagnostic =>
  /^npm (?:error|ERR!) code ETARGET$/mu.test(diagnostic) || isTarballPropagationFailure(diagnostic)

export const installPublishedPackages = async (
  specs,
  {
    run = () =>
      spawnSync(
        'npm',
        [
          'install',
          '--prefer-online',
          '--ignore-scripts',
          '--legacy-peer-deps',
          '--no-audit',
          '--no-fund',
          '--',
          ...specs
        ],
        { encoding: 'utf8' }
      ),
    wait = () => setTimeout(30_000),
    report = message => process.stderr.write(message)
  } = {}
) => {
  for (let attempt = 1; attempt <= propagationAttempts; attempt++) {
    const result = run()

    if (result.error) throw result.error

    if (result.status === 0) return

    const diagnostic = installationDiagnostic(result)

    if (!isPropagationFailure(diagnostic) || attempt === propagationAttempts) {
      throw new Error(`Published package installation failed (exit ${result.status}).\n${diagnostic}`)
    }

    report(
      `Published version is not visible yet; retrying registry installation (${attempt}/${propagationAttempts}).\n`
    )

    await wait()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const specs = process.argv.slice(2)

  if (specs.length === 0) throw new Error('Provide exact published package specifications.')

  await installPublishedPackages(specs)
}
