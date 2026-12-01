# Migrating from Lumen 5 to 6

Lumen 6 removes compatibility aliases and tooling kept for earlier majors. Every removal has a
direct replacement, and `lumen doctor` finds most of them. Component APIs, token names and adapter
setup otherwise stay the same. The [Lumen 6 release notes](releases/v6.0.0.md) cover the full scope,
including new components and themes.

Applications still on Lumen 4 should finish the [v4 → v5 guide](migrating-v4-to-v5.md) first.
`lumen migrate v5` remains available in the Lumen 6 CLI.

## Find affected code

Start from a clean consumer revision and record the installed versions. Install the Lumen 6 CLI as a
development dependency with your application's package manager, then run the doctor. For pnpm:

```sh
pnpm add -D @santi020k/lumen@6
pnpm exec lumen doctor --json
```

Use the [release manifest](../registry/release-manifest.json) for each package's version; companion
packages may keep independent version numbers. Update only the adapters your application uses.

| Doctor id | What it finds | Fix |
| --- | --- | --- |
| `removed-icon-export` | Static icon imports that no longer exist | [Static icon exports](#static-icon-exports) |
| `removed-icon-name` | String icon names that no longer resolve | [Icon names](#icon-names) |
| `removed-core-export` | Imports of removed core aliases | [Core exports](#core-exports) |
| `removed-card-glass-variant` | Card `variant="glass"` | [Card](#card) |
| `removed-phone-countries` | PhoneInput `countries` | [PhoneInput](#phoneinput) |

The doctor reads source text. It can't follow dynamic values, spreads or names built at runtime, so
review those by hand.

## Components

### Card

Card no longer accepts `variant="glass"` in Astro, React, Elements or Dioxus (`CardVariant::Glass`).
Use the `glass` prop instead: `glass`, `glass="subtle"` or `glass="strong"`. `Stat variant="glass"`
is unchanged.

```tsx
<Card glass="subtle">…</Card>
```

### PhoneInput

React and Astro PhoneInput no longer accept `countries`. Pass `countryOptions` with
`LumenPhoneCountry[]` instead, and drop per-option `disabled` values:

```tsx
const countryOptions = ['CO', 'MX', 'US']
  .map(code => getLumenPhoneCountry(code, { locale: 'en-US' }))
  .filter(country => country !== undefined)

<PhoneInput countryOptions={countryOptions} value={phone} onValueChange={setPhone} />
```

When `countryOptions` stops offering the selected country, React PhoneInput falls back to the
default country, else the first option, and reports the change through `onValueChange`.

### React Popconfirm

React Popconfirm is now interactive, and its trigger contract is stricter:

- Pass exactly one trigger element or a text label. A fragment with a single child also works.
  Custom trigger components must forward their ref and DOM event and ARIA props.
- `onCancel` handles the Cancel button. It no longer receives a native `cancel` event from the root.
- Run the confirmed operation in `onConfirm`. Escape, outside presses and other dismissals don't
  call either callback.

React HoverCard now accepts `PopoverTrigger` and `PopoverPanel` children with controlled or
uncontrolled visibility. Existing static children keep working.

## Core exports

These aliases are removed from `@santi020k/lumen-core`. Each replacement has the same value, except
`exportThemeFigmaVariables`, whose replacement has a different signature (see its row).

| Removed | Replacement |
| --- | --- |
| `lumenColors` | `lumenCssColorTokens.light` |
| `lumenDarkColors` | `lumenCssColorTokens.dark` |
| `lumenChart` | `lumenChartCssColorTokens.light` |
| `lumenDarkChart` | `lumenChartCssColorTokens.dark` |
| `lumenDateLocales` | `lumenLocales` |
| `LumenDateLocale` | `LumenLocale` |
| `resolveLumenDateLocale` | `resolveLumenLocale` |
| `exportThemeFigmaVariables` | `exportLumenThemePackFigma(pack)` from `@santi020k/lumen-core`, which takes a `LumenThemePack` and returns light and dark modes; for single-mode theme builder output use `exportThemeBuilderValue(tokens, scheme, 'figma')` |

## Icons

Lumen 6 drops the old names kept for icons that Lucide renamed. The artwork is unchanged; only the
names move.

### Static icon exports

These static exports are removed from `@santi020k/lumen-core/icon-data` and
`@santi020k/lumen-react/icons`. `removed-icon-export` reports each import with its replacement.

<details>
<summary>Static icon export renames</summary>

| Removed export | Current export |
| --- | --- |
| `Album` | `SquareBookmark` |
| `ArchiveRestore` | `ArchiveArrowUp` |
| `BadgeAlert` | `BadgeExclamationPoint` |
| `BatteryWarning` | `BatteryExclamationPoint` |
| `Bold` | `LetterB` |
| `BookAlert` | `BookExclamationPoint` |
| `BookMarked` | `BookBookmark` |
| `Building2` | `BuildingComplex` |
| `CircleAlert` | `CircleExclamationPoint` |
| `CircleArrowOutDownLeft` | `CircleArrowDownLeftExit` |
| `CircleArrowOutDownRight` | `CircleArrowDownRightExit` |
| `CircleArrowOutUpLeft` | `CircleArrowUpLeftExit` |
| `CircleArrowOutUpRight` | `CircleArrowUpRightExit` |
| `CircleParking` | `CircleLetterP` |
| `CircleParkingOff` | `CircleLetterPOff` |
| `ClockAlert` | `ClockExclamationPoint` |
| `CloudAlert` | `CloudExclamationPoint` |
| `Copyright` | `CircleLetterC` |
| `FlipHorizontal2` | `CaretsToAxisDashedHorizontal` |
| `FlipVertical2` | `CaretsToAxisDashedVertical` |
| `FoldHorizontal` | `ArrowsToAxisDashedVertical` |
| `FoldVertical` | `ArrowsToAxisDashedHorizontal` |
| `Heading` | `LetterH` |
| `MailWarning` | `MailExclamationPoint` |
| `MessageCircleWarning` | `MessageCircleExclamationPoint` |
| `MessageSquareWarning` | `MessageSquareExclamationPoint` |
| `Music` | `EighthNotes` |
| `Music2` | `EighthNote` |
| `Music3` | `HalfNote` |
| `Music4` | `SixteenthNotes` |
| `OctagonAlert` | `OctagonExclamationPoint` |
| `SearchAlert` | `SearchExclamationPoint` |
| `ShieldAlert` | `ShieldExclamationPoint` |
| `SquareArrowOutDownLeft` | `SquareArrowDownLeftExit` |
| `SquareArrowOutDownRight` | `SquareArrowDownRightExit` |
| `SquareArrowOutUpLeft` | `SquareArrowUpLeftExit` |
| `SquareArrowOutUpRight` | `SquareArrowUpRightExit` |
| `SquareCenterlineDashedHorizontal` | `SquareAxisDashedVertical` |
| `SquareCenterlineDashedVertical` | `SquareAxisDashedHorizontal` |
| `SquareM` | `SquareLetterM` |
| `SquareParking` | `SquareLetterP` |
| `SquareParkingOff` | `SquareLetterPOff` |
| `Trash2` | `Trash` |
| `TriangleAlert` | `TriangleExclamationPoint` |
| `TrianglesCenterlineDashedHorizontal` | `CaretsToAxisDashedHorizontal` |
| `TrianglesCenterlineDashedVertical` | `CaretsToAxisDashedVertical` |
| `UnfoldHorizontal` | `ArrowsFromAxisDashedVertical` |
| `UnfoldVertical` | `ArrowsFromAxisDashedHorizontal` |

</details>

### Icon names

Web icon names passed as strings, such as `icon="…"` or `name="…"`, now resolve only canonical
Lucide kebab-case names. Older Lucide alias names no longer resolve. For example, use `house`
instead of `home` and `circle-x` instead of `x-circle`. The 48 renamed icons follow the same rule, so
`trash-2` becomes `trash`. Check a name against the [Lucide catalog](https://lucide.dev/icons/), or
let `removed-icon-name` report it.

The native catalogs drop the same 48 names plus the brand `x` alias. Swift `LumenIconName` cases,
Compose `LumenIconName` values, React Native icon names, and React Native static graphics
(`Lumen<Name>IconGraphic`, using the Compose name) all move to the current name. Review exhaustive
Swift `switch` statements over `LumenIconName`.

<details>
<summary>Native icon name renames</summary>

| Removed name | Current name | Swift `LumenIconName` | Compose `LumenIconName` |
| --- | --- | --- | --- |
| `album` | `square-bookmark` | `.album` → `.squareBookmark` | `Album` → `SquareBookmark` |
| `archive-restore` | `archive-arrow-up` | `.archiveRestore` → `.archiveArrowUp` | `ArchiveRestore` → `ArchiveArrowUp` |
| `badge-alert` | `badge-exclamation-point` | `.badgeAlert` → `.badgeExclamationPoint` | `BadgeAlert` → `BadgeExclamationPoint` |
| `battery-warning` | `battery-exclamation-point` | `.batteryWarning` → `.batteryExclamationPoint` | `BatteryWarning` → `BatteryExclamationPoint` |
| `bold` | `letter-b` | `.bold` → `.letterB` | `Bold` → `LetterB` |
| `book-alert` | `book-exclamation-point` | `.bookAlert` → `.bookExclamationPoint` | `BookAlert` → `BookExclamationPoint` |
| `book-marked` | `book-bookmark` | `.bookMarked` → `.bookBookmark` | `BookMarked` → `BookBookmark` |
| `building-2` | `building-complex` | `.building2` → `.buildingComplex` | `Building2` → `BuildingComplex` |
| `circle-alert` | `circle-exclamation-point` | `.circleAlert` → `.circleExclamationPoint` | `CircleAlert` → `CircleExclamationPoint` |
| `circle-arrow-out-down-left` | `circle-arrow-down-left-exit` | `.circleArrowOutDownLeft` → `.circleArrowDownLeftExit` | `CircleArrowOutDownLeft` → `CircleArrowDownLeftExit` |
| `circle-arrow-out-down-right` | `circle-arrow-down-right-exit` | `.circleArrowOutDownRight` → `.circleArrowDownRightExit` | `CircleArrowOutDownRight` → `CircleArrowDownRightExit` |
| `circle-arrow-out-up-left` | `circle-arrow-up-left-exit` | `.circleArrowOutUpLeft` → `.circleArrowUpLeftExit` | `CircleArrowOutUpLeft` → `CircleArrowUpLeftExit` |
| `circle-arrow-out-up-right` | `circle-arrow-up-right-exit` | `.circleArrowOutUpRight` → `.circleArrowUpRightExit` | `CircleArrowOutUpRight` → `CircleArrowUpRightExit` |
| `circle-parking` | `circle-letter-p` | `.circleParking` → `.circleLetterP` | `CircleParking` → `CircleLetterP` |
| `circle-parking-off` | `circle-letter-p-off` | `.circleParkingOff` → `.circleLetterPOff` | `CircleParkingOff` → `CircleLetterPOff` |
| `clock-alert` | `clock-exclamation-point` | `.clockAlert` → `.clockExclamationPoint` | `ClockAlert` → `ClockExclamationPoint` |
| `cloud-alert` | `cloud-exclamation-point` | `.cloudAlert` → `.cloudExclamationPoint` | `CloudAlert` → `CloudExclamationPoint` |
| `copyright` | `circle-letter-c` | `.copyright` → `.circleLetterC` | `Copyright` → `CircleLetterC` |
| `flip-horizontal-2` | `carets-to-axis-dashed-horizontal` | `.flipHorizontal2` → `.caretsToAxisDashedHorizontal` | `FlipHorizontal2` → `CaretsToAxisDashedHorizontal` |
| `flip-vertical-2` | `carets-to-axis-dashed-vertical` | `.flipVertical2` → `.caretsToAxisDashedVertical` | `FlipVertical2` → `CaretsToAxisDashedVertical` |
| `fold-horizontal` | `arrows-to-axis-dashed-vertical` | `.foldHorizontal` → `.arrowsToAxisDashedVertical` | `FoldHorizontal` → `ArrowsToAxisDashedVertical` |
| `fold-vertical` | `arrows-to-axis-dashed-horizontal` | `.foldVertical` → `.arrowsToAxisDashedHorizontal` | `FoldVertical` → `ArrowsToAxisDashedHorizontal` |
| `heading` | `letter-h` | `.heading` → `.letterH` | `Heading` → `LetterH` |
| `mail-warning` | `mail-exclamation-point` | `.mailWarning` → `.mailExclamationPoint` | `MailWarning` → `MailExclamationPoint` |
| `message-circle-warning` | `message-circle-exclamation-point` | `.messageCircleWarning` → `.messageCircleExclamationPoint` | `MessageCircleWarning` → `MessageCircleExclamationPoint` |
| `message-square-warning` | `message-square-exclamation-point` | `.messageSquareWarning` → `.messageSquareExclamationPoint` | `MessageSquareWarning` → `MessageSquareExclamationPoint` |
| `music` | `eighth-notes` | `.music` → `.eighthNotes` | `Music` → `EighthNotes` |
| `music-2` | `eighth-note` | `.music2` → `.eighthNote` | `Music2` → `EighthNote` |
| `music-3` | `half-note` | `.music3` → `.halfNote` | `Music3` → `HalfNote` |
| `music-4` | `sixteenth-notes` | `.music4` → `.sixteenthNotes` | `Music4` → `SixteenthNotes` |
| `octagon-alert` | `octagon-exclamation-point` | `.octagonAlert` → `.octagonExclamationPoint` | `OctagonAlert` → `OctagonExclamationPoint` |
| `search-alert` | `search-exclamation-point` | `.searchAlert` → `.searchExclamationPoint` | `SearchAlert` → `SearchExclamationPoint` |
| `shield-alert` | `shield-exclamation-point` | `.shieldAlert` → `.shieldExclamationPoint` | `ShieldAlert` → `ShieldExclamationPoint` |
| `square-arrow-out-down-left` | `square-arrow-down-left-exit` | `.squareArrowOutDownLeft` → `.squareArrowDownLeftExit` | `SquareArrowOutDownLeft` → `SquareArrowDownLeftExit` |
| `square-arrow-out-down-right` | `square-arrow-down-right-exit` | `.squareArrowOutDownRight` → `.squareArrowDownRightExit` | `SquareArrowOutDownRight` → `SquareArrowDownRightExit` |
| `square-arrow-out-up-left` | `square-arrow-up-left-exit` | `.squareArrowOutUpLeft` → `.squareArrowUpLeftExit` | `SquareArrowOutUpLeft` → `SquareArrowUpLeftExit` |
| `square-arrow-out-up-right` | `square-arrow-up-right-exit` | `.squareArrowOutUpRight` → `.squareArrowUpRightExit` | `SquareArrowOutUpRight` → `SquareArrowUpRightExit` |
| `square-centerline-dashed-horizontal` | `square-axis-dashed-vertical` | `.squareCenterlineDashedHorizontal` → `.squareAxisDashedVertical` | `SquareCenterlineDashedHorizontal` → `SquareAxisDashedVertical` |
| `square-centerline-dashed-vertical` | `square-axis-dashed-horizontal` | `.squareCenterlineDashedVertical` → `.squareAxisDashedHorizontal` | `SquareCenterlineDashedVertical` → `SquareAxisDashedHorizontal` |
| `square-m` | `square-letter-m` | `.squareM` → `.squareLetterM` | `SquareM` → `SquareLetterM` |
| `square-parking` | `square-letter-p` | `.squareParking` → `.squareLetterP` | `SquareParking` → `SquareLetterP` |
| `square-parking-off` | `square-letter-p-off` | `.squareParkingOff` → `.squareLetterPOff` | `SquareParkingOff` → `SquareLetterPOff` |
| `trash-2` | `trash` | `.trash2` → `.trash` | `Trash2` → `Trash` |
| `triangle-alert` | `triangle-exclamation-point` | `.triangleAlert` → `.triangleExclamationPoint` | `TriangleAlert` → `TriangleExclamationPoint` |
| `triangles-centerline-dashed-horizontal` | `carets-to-axis-dashed-horizontal` | `.trianglesCenterlineDashedHorizontal` → `.caretsToAxisDashedHorizontal` | `TrianglesCenterlineDashedHorizontal` → `CaretsToAxisDashedHorizontal` |
| `triangles-centerline-dashed-vertical` | `carets-to-axis-dashed-vertical` | `.trianglesCenterlineDashedVertical` → `.caretsToAxisDashedVertical` | `TrianglesCenterlineDashedVertical` → `CaretsToAxisDashedVertical` |
| `unfold-horizontal` | `arrows-from-axis-dashed-vertical` | `.unfoldHorizontal` → `.arrowsFromAxisDashedVertical` | `UnfoldHorizontal` → `ArrowsFromAxisDashedVertical` |
| `unfold-vertical` | `arrows-from-axis-dashed-horizontal` | `.unfoldVertical` → `.arrowsFromAxisDashedHorizontal` | `UnfoldVertical` → `ArrowsFromAxisDashedHorizontal` |
| `brand:x` | `brand:x-twitter` | `.brandX` → `.brandXTwitter` | `BrandX` → `BrandXTwitter` |

</details>

## Tooling and native binaries

| Removed | Replacement |
| --- | --- |
| `lumen migrate v4`, its programmatic v4 exports and the `.lumen/migrations-v4.json` ledger | Run `npx @santi020k/lumen@5 migrate v4` before upgrading a Lumen 3.x project. `lumen migrate v5` stays |
| `lumen migrate v2`, `lumen migrate v3`, `migrateLumenV2*` and `LumenV2*` exports | Run `npx @santi020k/lumen@5 migrate v2`, then `v3`, before upgrading Lumen 1.x or 2.x projects |
| Doctor ids `deprecated-surface-glass`, `deprecated-datatable-event`, `removed-surface-glass`, `removed-datatable-event` and `removed-root-export` | None. These Lumen 1.x and 2.x checks are gone; remove them from doctor configuration and CI allowlists |
| MCP `lumen_get_migration` with `targetVersion: "4.0.0"` | Request `"5.0.0"` or `"6.0.0"`. The default is `"6.0.0"` |
| Hidden Compose 4.1 `LumenNamedTheme` constructor and `copy` overloads | Recompile binaries built against Compose 4.1. Source code needs no change |

The Lumen 6 CLI doesn't read `.lumen/migrations-v4.json`. Keep the file while you still run the
Lumen 5 CLI's v4 migration for that project.

## Appearance

Lumen 6 also changes how some surfaces look. The santi020k themes adopt the neutral palette and
Inter typography from `@santi020k/theme` 4, and Clay, Luminous, Voltage, Signal and Kinjar join the
optional themes. Default token names and control dimensions stay the same. If you override the
santi020k palette or fonts, compare those overrides with the exported tokens. See
[dependency and appearance decisions](releases/v6.0.0.md#dependency-and-appearance-decisions).

## Verify the upgrade

- [ ] `lumen doctor --json` reports none of the ids above.
- [ ] Types, lint, tests and builds pass with the updated manifest and lockfile.
- [ ] No source passes Card `variant="glass"` or PhoneInput `countries`.
- [ ] Icons render in every route, including names that come from data or configuration.
- [ ] Swift and Compose targets compile, and React Native screens render their icons.
- [ ] React Popconfirm triggers open, confirm, cancel and restore focus with the keyboard.
- [ ] Visual baselines are reviewed for each theme the application ships, in light and dark.
- [ ] Scripts, CI and agent prompts no longer call `lumen migrate v2`, `v3` or `v4`, or request MCP
  migration target `4.0.0`.

## Recovery

Restore the consumer manifest, lockfile and reviewed source changes together to the previous
known-good revision. Lumen 5 packages stay published, so you can pin them while you finish the
upgrade.
