# D-Bus dependency checks

Two advisories affect zbus message handling on Linux and FreeBSD. See
[RUSTSEC-2026-0724](https://rustsec.org/advisories/RUSTSEC-2026-0724.html) and
[GHSA-v9rf-3vmw-55xv](https://github.com/advisories/GHSA-v9rf-3vmw-55xv). Lumen's tracked
lockfiles resolve only registry releases that include both fixes. They use zbus 5.19.2 or 6.10.0 and
zvariant 5.15.2. The local zbus 4 backport is gone.

The Dioxus gallery reached zbus 4 through Blitz and its AccessKit AT-SPI backend. Its root
Cargo.toml now patches `accesskit`, `accesskit_consumer` and `accesskit_unix` to upstream AccessKit
commit `9dfad9796f71563a78bc6a7d5f01b111d80e63e6`. That commit moves AT-SPI to zbus 5, so the
gallery keeps its screen reader support. The patch is temporary and applies only to Lumen's own
gallery workspace. Remove it when Blitz depends on an AccessKit release that includes the change.

## Building an app

Cargo applies patches only from the root workspace. Installing a Lumen crate does not change
your app's renderer or desktop backend. On Linux and FreeBSD, check your app with
`cargo tree --target all -i zbus` and `cargo tree --target all -i zvariant`.

- Update zbus 5 to at least 5.19.2 with `cargo update -p zbus@5`, zbus 6 to at least 6.10.0, and
  zvariant 5 to at least 5.15.2 with `cargo update -p zvariant@5`.
- No fixed zbus 4 release exists. If your renderer still needs it through AccessKit, add the same
  `[patch.crates-io]` entries for the AccessKit commit above to your root Cargo.toml, or move to a
  release that drops zbus 4.
- Run your app's tests, confirm screen reader access still works, and run `cargo audit`.

## Reviewing the checks

Run `bash scripts/pre-push-rust.sh preflight` from the repository root. It audits the registry
dependencies in every tracked lockfile. The D-Bus check then runs three steps.

- Compare the `crates/zbus` and `crates/zvariant` directories in the freshly fetched RustSec
  database with reviewed Git trees, so a new or edited advisory stops the check.
- Require exactly the zbus and zvariant versions above in each lockfile, reject unused patches,
  and require the Dioxus gallery's AccessKit crates to come from the reviewed commit.
- Run the header decoder tests in `checks` against both zbus versions.

Review any advisory change and resolve new exposure before updating a tree reference.
