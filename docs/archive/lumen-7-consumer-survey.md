# Lumen 7 consumer survey

On December 18, 2026, read-only audits covered 32 sibling projects in the santi020k workspace for
UI that they build themselves. The audits compared each local component with the Lumen catalog on
`release/v7.0.0` (239 web components, 55 recipes and the native catalog). Consumer repositories
were left unchanged.

The [open backlog](../feature-roadmap.md#lumen-7-consumer-survey) holds the resulting work. This
file keeps the evidence. Paths are relative to each project root.

## Scope and method

- **Projects:** aaronmgz, astro-doctor, auth, betweencontractions, commitprompt, coolstead,
  cult-archive, dep-beacon, doppel, edge, el-culto, eslint-config-basic, fenix, file-manager, kinjar,
  komori, memudo, nomad-counter, observatory, og, pawl, post-lens, quality, roadscore,
  santi020k-theme, site, snake, stickers, tilde, unsaid, website and workspace-organizer.
- **Counted once:** el-culto and cult-archive have identical `apps/web/src` trees.
- **Not Lumen code:** komori's `work/DerivedData` holds Lumen's own SwiftPM checkout. Its files are
  not komori components.
- **Installed versions:**
  - Almost every consumer pins Lumen 6.1.0. The native apps pin it exactly.
  - observatory is on 4.0.0 and memudo on `lumen-react` 4.1.0.
  - workspace-organizer (archived) is on ^1.1.0.
  - `site/packages/site-astro` declares `@santi020k/lumen-astro` `>=6.0.0 <7`, which blocks
    Lumen 7.

## Summary

| Candidate                                          | Projects | Shape                                          |
| -------------------------------------------------- | -------: | ---------------------------------------------- |
| Hand-built site header instead of `SiteHeader`     |       24 | SiteHeader features, then adoption             |
| Hand-built site footer instead of `SiteFooter`     |       25 | `SiteFooterGroup` and a colophon slot          |
| Pre-paint theme script                             |       18 | `ThemeScript` and a core script builder        |
| Hand-built 404 page                                |       14 | `ErrorState kind="not-found"`, recipe          |
| Legal page (privacy, terms)                        |       11 | `legal-page` recipe                            |
| Route-based language links with `hreflang`         |       10 | LanguageToggle link mode                       |
| Package-manager install tabs                       |        8 | InstallCommand `managers` mode                 |
| Announcement or archive banner                     |        8 | Web `Banner` (native parity)                   |
| Native settings, about and version screens         |        6 | Native settings kit                            |
| Turnstile captcha wired by hand                    |        5 | `captcha-field` for Astro and Elements         |
| Support feedback form (10 implementations)         |        4 | `support-feedback` recipe, web and native      |
| Section help button or inline help                 |        4 | `SectionHeader` help, web and native           |
| Static JSON search provider for SearchDialog       |        4 | Provider helper                                |
| Raw `ui-*` markup that Lumen documents or requires |        6 | Public parts for Table cells, panels, Markdown |
| Email code sign-in                                 |        3 | `auth-onboarding` recipe update                |

## Raw class contracts that Lumen publishes

These fit the Lumen 7 cleanup. Lumen's own documentation or missing parts lead consumers to write
private `ui-*` classes, which breaks the rule to always use the public component.

- **Table records cells.** `packages/astro/components/Table.astro` tells consumers to add
  `ui-table__cell--wide` and `ui-table__cell--actions` by hand. auth (`apps/website/src/pages/packages.astro`,
  `multi-user.astro`) and aaronmgz (`apps/web/src/components/sections/RexFieldCard.astro`) do so.
- **Workspace panel.** `@santi020k/lumen-react/styles/workspace-panel.css` ships CSS without a
  component, and the React README documents raw `ui-workspace-panel` markup. fenix patches
  `lumen-react` 6.1.0 to get the file (`patches/@santi020k__lumen-react@6.1.0.patch`), and cuentas
  `components/common.tsx` `Panel` writes the classes in 59 places. cartera repeats the pattern with
  `CollapsiblePanel` and `HelpHeading`.
- **Markdown output.** website `src/plugins/rehype-lumen-code.ts`, `rehype-readable-tables.ts`,
  `lumen-scroll-cue.ts` and `remark-admonitions.ts` write about 20 private Code, CodeTabs, Table and
  Callout classes because Markdown can't render Astro components. `apps/v5/src/plugins` repeats
  them.
- **Client-rendered rows.**
  - roadscore `apps/web/src/scripts/deck-admin.ts` builds `ui-badge` and `ui-alert` class strings.
  - eslint-config-basic `apps/docs/src/components/DoctorReportViewer.astro` builds `ui-button` and
    `ui-badge` classes in JavaScript.
  - auth `integrations/auth-lumen-web/src/register.ts` builds `ui-input` and `ui-button` classes in
    JavaScript.
  - fenix `packages/ui/src/searchable-select.tsx` builds a combobox from 15 private classes.

## Web findings

### Site header

- **Usage:** auth, edge, commitprompt and site use `SiteHeader`. The other 24 projects build their
  own header, and so does Lumen's docs site. The largest are website `src/components/layout/SiteHeader.astro`
  (740 lines) and santi020k-theme `apps/website/src/components/SharedHeader.astro` (1,369 lines).
- **Features that consumers rebuild:**
  - A dropdown or submenu nav item with Escape, outside click and focus-out handling.
    - el-culto `components/SiteHeader.astro` (about 75 lines of script).
    - santi020k-theme `SharedHeader.astro`.
    - betweencontractions `apps/website/src/components/SiteNavigation.astro` (store links).
  - Different links in the collapsed menu than in the desktop nav: quality, astro-doctor,
    dep-beacon and pawl.
  - `aria-current` matching by exact path or prefix, written by hand in every header.
  - A measured header height: astro-doctor sets `--site-header-height` from a ResizeObserver, and
    aaronmgz offsets its fixed header below a banner.
  - Closing the menu on an Astro view-transition swap, and a scrolled state (aaronmgz,
    santi020k-theme).
  - A badge beside the brand (pawl version, Lumen docs).

### Site footer

- **Usage:** commitprompt is the only `SiteFooter` user, and it writes the internal
  `data-slot="site-footer-group"` attribute by hand. 25 projects build their own footer.
- **Titled link groups:** el-culto, roadscore, doppel, auth, edge, pawl, website, fenix,
  nomad-counter and betweencontractions.
- **Credit row:** 16 projects repeat one. It holds some of: made by, built with Lumen, license and
  © year.
- **Copy-paste pair:** auth and edge `components/SiteFooter.astro` share class names, an install
  row and the credit row. astro-doctor's footer hard-codes "Lumen 6".

### Theme before first paint

18 projects write their own pre-paint script.

- **Projects:** astro-doctor, auth, betweencontractions, commitprompt, coolstead, dep-beacon,
  edge, eslint-config-basic, nomad-counter, observatory, og, pawl, quality, roadscore, site,
  santi020k-theme, tilde and website.
- **Lumen today:** only a snippet in [AI usage](../ai-usage.md#theme-bootstrap-and-generated-command-output).
- **Storage keys:** each project uses its own key, such as `auth-theme`, `tilde-theme`,
  `starlight-theme` or `website-v5-theme`.
- **What the copies add:**
  - Toggling the `dark` class alongside `data-theme`.
  - Syncing `meta[name="theme-color"]`: og, dep-beacon, astro-doctor, quality, eslint-config-basic
    and fenix cuentas.
  - Following the system until the visitor picks: eslint-config-basic and pawl `ThemeSelect`,
    nomad-counter.
  - Restoring the theme after `astro:after-swap`: astro-doctor, dep-beacon, commitprompt and
    nomad-counter.
  - Mapping a legacy key or value: roadscore `apps/web/public/theme.js`.
- **Runtime hooks:** website `src/components/shared/ThemeProvider.astro` writes
  `data-ui-theme-toggle` attributes because Lumen has no public sync event.
- **A second theme runtime:** santi020k-theme also ships one in `packages/theme-core/site.js`.

### Language links

10 projects link to each locale's route with `hreflang` instead of using `LanguageToggle`.

- **Projects:** el-culto, roadscore, komori, unsaid, website, stickers, aaronmgz, memudo, fenix
  and nomad-counter.
- **Why not `LanguageToggle`:** `LumenLocaleOption` in `packages/core/src/language.ts` is
  `{label, value}` and switches through storage, so it can't link to localized routes.
- **Repeated copies:** fenix has three switchers (web, cartera and cuentas), and memudo writes the
  switcher inline in three pages.

### Legal, not-found and download pages

- **Legal pages:** 11 projects share one structure: title, last-updated date, contents, prose
  sections and a contact block.
  - unsaid `components/molecules/LegalPageShell.astro`
  - roadscore `pages/privacy.astro`
  - post-lens and betweencontractions `LegalPage.astro`
  - coolstead `layouts/InfoLayout.astro`
  - fenix `apps/web/src/components/LegalPage.astro`
  - nomad-counter `layouts/LegalPage.astro`
  - file-manager `src/app/privacy/page.tsx`
  - aaronmgz `components/legal/SiteLegalPage.astro`
  - website `pages/contact/LegalPage.astro`
  - site `packages/site-astro/components/LegalShell.astro`
  - Lumen's docs keep an internal `apps/docs/src/components/LegalPage.astro`.
- **Not-found pages:** 14 projects build their own 404 from an eyebrow, a heading and actions. auth
  is the only `ErrorState` user, and `ErrorState` has no not-found kind.
- **Store and download calls to action:**
  - roadscore `components/HomePage.astro` (download chooser dialog)
  - doppel (Homebrew and zip)
  - el-culto (store links per platform)
  - betweencontractions (store dropdown)
  - post-lens `launch-cta.astro`

  Keep these as a recipe, because store badge artwork carries its own usage rules.

### Install commands and terminal demos

- **Package-manager tabs:** 8 projects build them (astro-doctor, eslint-config-basic, pawl,
  commitprompt, og, edge, auth and website), and so does Lumen's docs (`InstallCommandList.astro`).
  - They need: a pnpm, npm, yarn and bun choice; add, dev and exec forms; and one choice shared
    across the page.
  - Five more projects hand-build an install row from `<code>` and `CopyButton`.
- **Terminal:** pawl `components/Terminal.astro` needs a color per text segment, while
  `LumenTerminalLine` takes one tone per line.
- **Window chrome:** dep-beacon and santi020k-theme draw window dots by hand.
- **Agent replay fork:** pawl `components/AgentReplay.astro` and quality
  `components/RunReplay.astro` share about 1,350 lines.

### Feedback and captcha

- **Shared backend:** four projects post to the same `/api/feedback/projects/{id}/items` endpoint.
  `site/packages/site-feedback` is its client.
- **Implementations:**
  - Web: roadscore (`FeedbackPage.astro`, `scripts/feedback-page.ts`), doppel (`src/feedback.js`),
    post-lens (`FeedbackPage.astro`) and betweencontractions (`scripts/feedback.ts`, 737 lines).
  - Native: listed under [native findings](#native-findings).
- **Lumen today:** `feedback-board` ships only as an Astro starter, and roadscore rebuilt it.
  `captcha-field` ships only for React, so roadscore, doppel, post-lens, betweencontractions and
  aaronmgz each wire Turnstile by hand.

### Forms and inputs

- **Combobox options.** React `Combobox` accepts only `string[]`, while Astro accepts
  `{value, label, disabled}`.
  - fenix `packages/ui/src/searchable-select.tsx` (639 lines) and nomad-counter
    `CountryCombobox.tsx` (217 lines) rebuild it.
  - Both need object options, a form value, clear, and a no-match message.
- **Single-project gaps (fenix):**
  - NumberField stepper buttons (`NumberStepperField`).
  - A currency prefix inside `AmountField` (`MoneyField`, 35 uses).
  - Typed date entry in `DatePicker` (cartera `components/DateField.tsx`, 344 lines).
  - A web IconButton with a tooltip (`IconAction`, 14 uses).
  - A row action menu that a scrolling table can't clip (two copies of about 180 lines).
- **Email code sign-in.** memudo builds it three times, aaronmgz twice, and auth's web integration
  uses raw classes for the code field. The `auth-onboarding` recipe uses a plain Input where these
  flows need InputOTP, resend, OAuth buttons and a captcha slot.

### Banners, loading and token bridges

- **Banner.** 8 projects build a top banner: aaronmgz, memudo, fenix cuentas `AssistBar`,
  nomad-counter, file-manager, unsaid, workspace-organizer and website.
  - Four of them are the same archive notice.
  - aaronmgz `scripts/era-site/EraArchiveBanner.astro` measures its height to offset the fixed
    header.
  - The native catalog already has `banner`.
- **Skeleton presets.** aaronmgz `apps/admin/src/components/loading/admin-page-skeletons.tsx` (303
  lines) composes page, stat, list and progress skeletons inside an `aria-busy` region.
- **shadcn token names.** memudo and aaronmgz keep a full shadcn token set beside Lumen's tokens.
  - Lumen's `tailwind.css` bridge exposes only Lumen token names.
  - memudo's `packages/ui` holds 63 unused shadcn copies, and aaronmgz still uses 15 in its admin.

### Search and editorial

- **SearchDialog providers.** astro-doctor `utils/search-docs.ts`, commitprompt
  `lib/docs-search.ts`, quality `scripts/search.ts` and website `components/search/*` each fetch a
  static JSON index and rank results.
- **Website and santi020k-theme.**
  - `RollText` (65 importing files, plus about 36 uses in the theme) does what `TextRoll` does, but
    with slot content and a parent hover trigger.
  - `MonoHeading` (19 uses) and `MonoStage` (21 uses) are display variants of `SectionHeader` and
    `PageHeader`. santi020k-theme copies both.
  - About 12 near-identical index rows.
- **Blog parts.** website builds a newsletter signup, series navigation, related posts, lazy
  comments, webmentions, reading time and a print action. None is in the catalog.

## Native findings

- **Settings kit (6 apps).**
  - **Screen and section scaffold.** betweencontractions builds the same one on iOS, macOS and
    Android: `AppForm` and `AppFormSection`, `SettingsPage`, and `MacSettingsSection`. post-lens
    and coolstead do too. React Native has `LumenScreen`; SwiftUI and Compose don't.
  - **External-link settings row.** doppel, roadscore and post-lens.
  - **SwiftUI `NavigationLink` label for settings rows.** komori `apps/ios/SettingsView.swift`
    needs one, because `LumenSettingsRow(action:)` takes only a closure.
  - **About section with version and build.** komori, doppel, post-lens, betweencontractions and
    roadscore.
  - **Diagnostics panel.** post-lens and betweencontractions (iOS, macOS and Android) share about
    70% of the code.
  - **The app asks for it.** `betweencontractions/LUMEN_IMPROVEMENTS.md` requests a settings
    screen recipe.
- **Support feedback (10 implementations).**
  - post-lens and betweencontractions share about 85% of the logic across iOS, macOS and Android:
    the same limits, email check, 429 handling and payload.
  - roadscore's React Native app adds `app/feedback.tsx`.
- **Section help (5 copies).** post-lens `Views/OnDeviceDisclosure.swift`, betweencontractions iOS
  `Views/SectionInfo.swift` and Android `ProductInfoHeader.kt`, its macOS `MacInfoButton`, and
  coolstead `InfoTip`.
  - Two behaviors: a popover, and inline expansion.
  - Compose `LumenTooltip` is text-only.
- **Appearance and language.** post-lens and betweencontractions (iOS and Android) offer system,
  light and dark, but `LumenColorScheme` has no system value. Four localization helpers each
  override the device language.
- **React Native foundations.** kinjar and roadscore each build:
  - A stack from a transparent `LumenSurface`.
  - Safe-area wrappers for Screen, Sheet, AlertDialog and TextField, because `LumenProvider` has no
    insets.
  - A heading font scale, because `LumenTextVariant` stops at `title`.
  - A page header with a back action (roadscore `PageHeader`; komori builds `GameTitle` on iOS).
- **Smaller native items.**
  - Haptics and semantic motion helpers: post-lens and betweencontractions, about 80% alike.
  - A macOS sidebar and menu bar panel: coolstead, and betweencontractions on macOS.
  - Widget accessory-family templates: komori.
  - Android Glance widgets: betweencontractions.
  - A Godot token export: komori `apps/godot/ui/ui_kit.gd`.

## Adoption that needs no new Lumen API

- **Upgrades:**
  - observatory from 4.0.0, memudo from 4.1.0, and every native app from 6.1.0.
  - Widen the `site-astro` peer range.
- **Native palettes:** post-lens, betweencontractions and coolstead copy palettes into
  `LumenColors` by hand, and betweencontractions' iOS and Android values have drifted. Use theme
  packs instead.
- **Components that already ship:**
  - **komori:** `LumenSettingsGroup`, `LumenSectionHeader`, `LumenCard`, `LumenRating`,
    `.lumenAlertDialog`, `LumenEmptyState` and `LumenShareButton`. Its website: `SkipLink`,
    `StatusDot`, `Eyebrow` and `Marquee`.
  - **doppel:** `LumenTooltip`, `LumenColorPicker(palette:)`, `SearchField`, `FilterBar`, `Empty`,
    `Terminal`, `InstallCommand` and `BackToTop`.
  - **betweencontractions:** `LumenSettingsRow`, `LumenDisclosure`,
    `LumenAdaptiveNavigationScaffold` and the `LumenWatch*` components.
  - **post-lens:** `LumenEmptyState`, `LumenToast`, `LumenSelectionBar` and
    `LumenImageComparison`.
  - **fenix:** `ErrorBoundary`, `SecretValue`, `PhoneNumber`, `CopyButton`, Table records,
    `SidebarItem`, `SidebarTrigger`, `DialogForm`, `SplitText`, `Marquee`, `AnimatedNumber`,
    `PageHeader` and `TestimonialGroup`.
  - **website:** `Testimonial`, `Timeline`, `Stat`, `Accordion`, `RouteProgress`, `HeadingAnchor`
    and `ShareLinks`.
  - **santi020k-theme:** the `docs-shell` recipe with `PageNav` and `Anchor`.
  - **roadscore:** the React Native `SettingsRow onPress` and the `feedback-board` recipe.
- **Outside Lumen:**
  - Head, Open Graph and JSON-LD markup belongs in `@santi020k/og`. Most projects depend on it but
    still write tags by hand.
  - Brand lockups and the animated Parallel mark belong in each product or in `@santi020k/theme`.

## Lumen issues to check

- `Code` copy buttons are 2rem. doppel `pages/guide.astro` raises them to 44px for touch.
- website `atoms/ThemeToggle.astro` corrects an icon offset in `ThemeToggle`.

## 7.2 follow-up

A read-only scan of 31 sibling Git checkouts found direct Astro or React imports in 30.
The set differs from the original survey. Count each repository once per import, including
subpaths. Scan tracked Astro, TS, TSX and JSX files up to 500,000 bytes, skipping tests, specs,
fixtures, vendor, dist, generated and node_modules directories. This misses indirect imports
through wrappers and does not establish which pages are deployed.

| Direct import            | Repositories | Examples                                              |
| ------------------------ | -----------: | ----------------------------------------------------- |
| SiteHeader               |            6 | auth, commitprompt, edge, react-js-colombia, site     |
| SiteFooter               |            3 | commitprompt, react-js-colombia                       |
| SearchDialog             |            3 | astro-doctor, commitprompt, quality                   |
| DialogForm or InlineEdit |            0 | Check re-exports before drawing adoption conclusions. |
| Particles                |            2 | aaronmgz, website                                     |
| DotField                 |            1 | website                                               |

The local manifests in `auth/integrations/auth-lumen-astro`, `fenix/packages/ui` and
`site/packages/site` declare `^6.1.0 || ^7.0.0`, `7.0.0` and `>=6.0.0 <8` respectively.

Three local implementations give concrete comparisons for the shared controls.

- `fenix/packages/ui/src/money-input.ts` displays whole pesos with period separators, submits
  plain digits, limits input to 15 digits and restores the caret by counting digits.
- `fenix/packages/ui/src/searchable-select.tsx` keeps a native select reference, accepts controlled
  and initial values and distinguishes an empty list from a search with no matches.
- `website/src/components/search/SearchDialog.astro` composes Dialog and SearchField. Its
  sibling SiteSearch owns the keyboard trigger and recovery UI. Compare against the shared
  trigger and controller in `astro-doctor/apps/docs/src/components/Nav.astro`.

### Browser comparison for 7.2

The local docs preview at `8c9398c83` with the consumer compatibility example added used synthetic
data in Chrome at 390 and 1440 CSS pixels. These observations cover the Lumen controls. The
consumer projects were inspected separately and were unchanged.

- **Whole pesos.** Inserting 9 after the second digit in 1.234.567 displayed 12.934.567. The caret
  followed the 9 and the form contained 12934567. Typing stopped at 15 digits. Filling a 16-digit
  amount produced the configured range error.
- **Searchable selection.** Typing an unaccented query for Medellín and using Arrow Down and
  Enter submitted `mde`. Escape after an unmatched query restored the chosen city. Clearing
  submitted an empty value. Reset restored Bogotá and `bog` after the control handled reset.
  The empty catalog had its own status message.
- **Search.** The SearchDialog preview returned zero links for an unknown query. Searching again
  for dialog and pressing Arrow Down focused the Dialog link. Escape restored trigger focus.
  The docs header search also recovered without closing, keeping focus in the search box and
  moving its active option with the arrow keys.

Reproduce the form checks on the [consumer workflows page](https://lumen.santi020k.com/docs/web/consumer-workflows)
after deployment. The comparison does not cover production requests, physical keyboards on phones,
or screen reader announcements.
