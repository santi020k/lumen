import releaseManifest from '../../../../registry/release-manifest.json' with { type: 'json' }

const { package: repository, tag } = releaseManifest.release.swift

export const swiftPackageUrl = repository.replace(/\.git$/u, '')
export const swiftPackageIdentity = swiftPackageUrl.slice(swiftPackageUrl.lastIndexOf('/') + 1)
export const swiftPackageVersion = tag.slice(1)
