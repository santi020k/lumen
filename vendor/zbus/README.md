# D-Bus header compatibility

[RUSTSEC-2026-0724](https://rustsec.org/advisories/RUSTSEC-2026-0724.html) affects D-Bus connections
when a sender uses a header extension. Lumen uses zbus 6.9.0 where the Linux desktop dependencies
accept it. The Dioxus gallery still needs zbus 4 through Blitz. The GPUI applications and tests
still need zbus 5 through their platform backends.

## Building an app

Cargo applies patches only from the root workspace. Installing a Lumen library does not apply
these backports to your app's own renderer. On Linux and FreeBSD, check your app with
`cargo tree --target all -i zbus@5` and `cargo tree --target all -i zbus@4`. If your renderer
requires an affected major, copy the corresponding directory below, including its MIT license,
from the Lumen release into your workspace's `vendor/zbus` directory. Add the matching entry
to the root Cargo.toml. If both majors are present, keep both entries.

```toml
[patch.crates-io]
zbus4 = { package = "zbus", path = "vendor/zbus/zbus-4.4.0" }
zbus5 = { package = "zbus", path = "vendor/zbus/zbus-5.19.0" }
```

Update the affected version with `cargo update -p zbus@4` or `cargo update -p zbus@5`.
Run the tree command again and confirm the dependency points to your local directory with
`+lumen.1`. Update any zbus 6 dependency to at least 6.9.0. Run your app's tests and
`cargo audit`. Track new [zbus advisories](https://github.com/RustSec/advisory-db/tree/main/crates/zbus)
while using local sources.

## Reviewing the backports

The library sources come from the crates.io archives below. Each directory keeps its upstream
MIT license. The normalized manifests retain the library dependencies and features, omit
development targets, disable publication and identify the local build with `+lumen.1`.

| Upstream archive                                                      | SHA-256                                                            |
| --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [zbus 4.4.0](https://static.crates.io/crates/zbus/zbus-4.4.0.crate)   | `bb97012beadd29e654708a0fdb4c84bc046f537aecfde2c3ee0a9e4b4d48c725` |
| [zbus 5.19.0](https://static.crates.io/crates/zbus/zbus-5.19.0.crate) | `5db4be7c075cb421e4b7ee645541604239bd243ba7c357511f4ff3a74b555907` |

The decoder changes are in `src/message`. Other changes fix spelling in comments and one
error message, and trim trailing whitespace.
Following the [upstream fix](https://github.com/z-galaxy/zbus/pull/2251), both decoders consume
unknown fields without storing them and still reject field zero and invalid known values.
These older versions also needed changes to flag decoding. They keep the known bits and drop
unknown bits because their public flag type can represent only known bits.

Run `bash scripts/pre-push-rust.sh preflight` from the repository root. It audits the registry
dependencies in every tracked lockfile and runs the shared decoder tests. Cargo Audit doesn't
match local sources against registry advisories. The additional check compares the entire
`crates/zbus` directory in the freshly fetched RustSec database with the reviewed Git tree.
A new or edited advisory stops the check. Review the changes and resolve any new exposure before
updating the tree reference. Remove each patch when the corresponding renderer uses a fixed
registry release, then remove the extra check when both patches are gone.
