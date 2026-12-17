import {
  buildReleasePackages,
  readReleasePackageNamesFromEnvironment,
  resolveReleasePackageNames,
  runReleaseCommand,
  validateReleasePackages
} from './release-scope.mjs'

// Quality runs this script as `release.before_publish`, once, before it publishes the npm packages. The release
// workflow builds and validates the same scope in earlier steps and sets LUMEN_RELEASE_PREPARED to skip the repeat.
if (process.env.LUMEN_RELEASE_PREPARED === 'true') {
  process.stdout.write('The release workflow already built and validated the publication scope.\n')
} else {
  const names = process.env.LUMEN_RELEASE_PACKAGES
    ? readReleasePackageNamesFromEnvironment()
    : await resolveReleasePackageNames()

  buildReleasePackages(names)

  validateReleasePackages(names)

  runReleaseCommand('pnpm', ['run', 'check:publish-dry-run'], {
    environment: { ...process.env, LUMEN_RELEASE_PACKAGES: JSON.stringify(names) }
  })
}
