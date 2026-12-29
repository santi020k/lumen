# D-Bus header compatibility

[RUSTSEC-2026-0724](https://rustsec.org/advisories/RUSTSEC-2026-0724.html) affects D-Bus connections
when a sender uses a header extension. The advisory lists zbus `^5.19.1` and `>=6.9.0` as patched.
Lumen uses zbus 6.9.0 where the Linux desktop dependencies accept it. The GPUI applications and
tests use the fixed zbus 5.19.1 registry release through their platform backends. The Dioxus
gallery still needs zbus 4 through Blitz, so this directory keeps a local zbus 4.4.0 backport.

## Building an app

Cargo applies patches only from the root workspace. Installing a Lumen library does not apply
this backport to your app's own renderer. On Linux and FreeBSD, check your app with
`cargo tree --target all -i zbus@5` and `cargo tree --target all -i zbus@4`.

Update any zbus 5 dependency to at least 5.19.1 with `cargo update -p zbus@5`, and any zbus 6
dependency to at least 6.9.0. No fixed zbus 4 release exists. If your renderer requires zbus 4,
copy the `zbus-4.4.0` directory, including its MIT license, from the Lumen release into your
workspace's `vendor/zbus` directory and add this entry to the root Cargo.toml.

```toml
[patch.crates-io]
zbus4 = { package = "zbus", path = "vendor/zbus/zbus-4.4.0" }
```

Run `cargo update -p zbus@4`. Run the tree command again and confirm the dependency points to
your local directory with `+lumen.1`. Run your app's tests and `cargo audit`. Track new
[zbus advisories](https://github.com/RustSec/advisory-db/tree/main/crates/zbus) while using
local sources.

## Reviewing the backport

The library sources come from the crates.io archive below. The directory keeps its upstream
MIT license. The normalized manifest retains the library dependencies and features, omits
development targets, disables publication and identifies the local build with `+lumen.1`.

| Upstream archive                                                    | SHA-256                                                            |
| ------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [zbus 4.4.0](https://static.crates.io/crates/zbus/zbus-4.4.0.crate) | `bb97012beadd29e654708a0fdb4c84bc046f537aecfde2c3ee0a9e4b4d48c725` |

The decoder changes are in `src/message`. Other changes fix spelling in comments and one
error message, and trim trailing whitespace.
Following the [upstream fix](https://github.com/z-galaxy/zbus/pull/2251), the decoder consumes
unknown fields without storing them and still rejects field zero and invalid known values.
This older version also needed changes to flag decoding. It keeps the known bits and drops
unknown bits because its public flag type can represent only known bits.

Run `bash scripts/pre-push-rust.sh preflight` from the repository root. It audits the registry
dependencies in every tracked lockfile and runs the shared decoder tests, which still cover
both zbus 4 and zbus 5. Cargo Audit doesn't match local sources against registry advisories.
The additional check compares the entire `crates/zbus` directory in the freshly fetched RustSec
database with the reviewed Git tree. A new or edited advisory stops the check. Review the changes
and resolve any new exposure before updating the tree reference. Remove the patch when Blitz uses
a fixed registry release, then remove the extra check.
