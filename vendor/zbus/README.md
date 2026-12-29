# D-Bus dependency checks

The D-Bus checks cover [RUSTSEC-2026-0724](https://rustsec.org/advisories/RUSTSEC-2026-0724.html)
and the two records for [GHSA-v9rf-3vmw-55xv](https://github.com/advisories/GHSA-v9rf-3vmw-55xv),
[RUSTSEC-2026-0740](https://rustsec.org/advisories/RUSTSEC-2026-0740.html) for zbus and
[RUSTSEC-2026-0741](https://rustsec.org/advisories/RUSTSEC-2026-0741.html) for zvariant.
Lumen's tracked lockfiles use zbus 5.19.2 or 6.10.0 and zvariant 5.15.2.
The local zbus 4 backport is gone.

The Dioxus gallery uses Blitz and the AccessKit AT-SPI backend for screen readers.
Its [workspace manifest](../../packages/dioxus/Cargo.toml) pins AccessKit and the Unix, macOS
and Windows adapters to [the upstream revision that supports zbus 5](https://github.com/AccessKit/accesskit/commit/9dfad9796f71563a78bc6a7d5f01b111d80e63e6).
This keeps the adapters compatible with the shared types. The gallery uses the published
`accesskit_winit` 0.23.1 because Blitz calls its two-argument event loop API.
Remove the patches once Blitz uses a compatible release with the D-Bus fixes.

## Building an app

Cargo applies patches only from the root workspace. Installing a Lumen crate does not change
your app's renderer or desktop backend. On Linux and FreeBSD, check your app with
`cargo tree --target all -i zbus` and `cargo tree --target all -i zvariant`.

- Update zbus 5 to at least 5.19.2 with `cargo update -p zbus@5`, zbus 6 to at least 6.10.0, and
  zvariant 5 to at least 5.15.2 with `cargo update -p zvariant@5`.
- No fixed zbus 4 release exists. If your renderer still needs it through AccessKit, add the same
  four `[patch.crates-io]` entries for the AccessKit commit above to
  your root Cargo.toml, or move to a release that drops zbus 4.
- Run your app's tests, confirm screen reader access still works, and run `cargo audit`.

## Reviewing the checks

Run `bash scripts/pre-push-rust.sh preflight` from the repository root. It audits the registry
dependencies in every tracked lockfile. The D-Bus check then runs three steps.

- Compare the `crates/zbus` and `crates/zvariant` directories in the freshly fetched RustSec
  database with reviewed Git trees, so a new or edited advisory stops the check.
- Require exactly the zbus and zvariant versions above in each lockfile, reject unused patches,
  and require six of the Dioxus gallery's AccessKit crates (`accesskit`,
  `accesskit_atspi_common`, `accesskit_consumer`, `accesskit_macos`, `accesskit_unix`,
  `accesskit_windows`) to come from the reviewed commit. Check the Winit adapter version too.
- Run the header decoder tests in `checks` against both zbus versions.

Review any advisory change and resolve new exposure before updating a tree reference.
