# D-Bus dependency checks

The D-Bus checks cover [RUSTSEC-2026-0724](https://rustsec.org/advisories/RUSTSEC-2026-0724.html)
and the two records for [GHSA-v9rf-3vmw-55xv](https://github.com/advisories/GHSA-v9rf-3vmw-55xv),
[RUSTSEC-2026-0740](https://rustsec.org/advisories/RUSTSEC-2026-0740.html) for zbus and
[RUSTSEC-2026-0741](https://rustsec.org/advisories/RUSTSEC-2026-0741.html) for zvariant.
They also cover [RUSTSEC-2026-0752](https://rustsec.org/advisories/RUSTSEC-2026-0752.html) for
zbus and [RUSTSEC-2026-0751](https://rustsec.org/advisories/RUSTSEC-2026-0751.html) for
zgvariant, the separate GVariant crate in the zbus project.
Lumen's tracked lockfiles use zbus 5.19.3 or 6.12.0 and zvariant 5.15.2. Lockfiles that include
zgvariant use 2.1.0. The zvariant and zgvariant versions are independent.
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
`cargo tree --target all -i zbus`, `cargo tree --target all -i zvariant` and
`cargo tree --target all -i zgvariant`.

- Update zbus 5 to at least 5.19.3 with `cargo update -p zbus@5` and zbus 6 to at least 6.12.0
  with `cargo update -p zbus@6`.
- Update zvariant 5 to at least 5.15.2 with `cargo update -p zvariant@5`.
- If zgvariant is in your tree, update it to at least 2.1.0 with `cargo update -p zgvariant@2`.
- No fixed zbus 4 release exists. If your renderer still needs it through AccessKit, add the same
  four `[patch.crates-io]` entries for the AccessKit commit above to
  your root Cargo.toml, or move to a release that drops zbus 4.
- Run your app's tests, confirm screen reader access still works, and run `cargo audit`.

## Reviewing the checks

Run `bash scripts/pre-push-rust.sh preflight` from the repository root. It audits the registry
dependencies in every tracked lockfile. The D-Bus check then runs three steps.

- Compare the `crates/zbus`, `crates/zvariant` and `crates/zgvariant` directories in the freshly
  fetched RustSec database with reviewed Git trees, so a new or edited advisory stops the check.
- Require exactly the zbus, zvariant and zgvariant versions above in each lockfile that contains
  them, reject unused patches,
  and require six of the Dioxus gallery's AccessKit crates (`accesskit`,
  `accesskit_atspi_common`, `accesskit_consumer`, `accesskit_macos`, `accesskit_unix`,
  `accesskit_windows`) to come from the reviewed commit. Check the Winit adapter version too.
- Run the header decoder tests in `checks` against both zbus versions.

Review any advisory change and resolve new exposure before updating a tree reference.
