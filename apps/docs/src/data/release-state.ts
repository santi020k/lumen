import contract from '../../../../registry/lumen-7-contract.json' with { type: 'json' }

// Record the stable tag here only after the package-family audit and GitHub release.
// The version in the manifest and the approval of a candidate both precede publication.
const verifiedTags = new Set<string>(['v7.0.0'])

// The 7.0 branch includes the 6.2 changelog while that release is still in review.
export const lumen62Published = verifiedTags.has('v6.2.0')

// The 7.1 documentation is reviewed on its release branch before the packages are published.
export const lumen71Published = verifiedTags.has('v7.1.0')

export const resolveReleaseState = (
  candidate: { status: string; targetVersion: string },
  publishedTags: ReadonlySet<string>
) => {
  const version = candidate.targetVersion
  const published = publishedTags.has(`v${version}`)

  if (published) {
    return {
      label: 'Released',
      notice: 'Check the registry for each adapter before upgrading.',
      published,
      title: 'Lumen 7',
      version
    }
  }

  const approved = candidate.status === 'approved'
  const label = approved ? 'Approved candidate' : 'Preview'
  const title = `Lumen 7 · ${label}`
  const notice = approved
    ? 'The release candidate is approved. Wait for published packages before upgrading production.'
    : 'Lumen 7 is in preview. Keep production on its published version while you plan the upgrade.'

  return { label, notice, published, title, version }
}

export const lumen7 = resolveReleaseState(contract, verifiedTags)
