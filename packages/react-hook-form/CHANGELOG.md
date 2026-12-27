# @santi020k/lumen-react-hook-form

## 7.0.1

### Patch Changes

- Preserve amount field blur handlers.

## 7.0.0

### Major Changes

- Require `@santi020k/lumen-react@^7.0.0`. Upgrade both Lumen packages together. Apps using Lumen React 4, 5 or 6 can stay on `@santi020k/lumen-react-hook-form@6`.

### Patch Changes

- Stop publishing declaration maps. Every `.d.ts.map` pointed at a `src` folder that no package
  publishes, so editors could not follow them. The packages drop 3,529 files and about 1.85 MB, 2,887
  files and 1.3 MB of them from `@santi020k/lumen-react-native`, which also stops shipping
  `dist/static-icon-exports.generated.*`, about 485 KB that its `exports` map never exposed. Inside
  the repository the maps still link workspace packages to their sources.

## 6.0.0

### Major Changes

- Share the Lumen major version. This package moves from 4.x to 6.0.0 with the rest of Lumen 6, and every published Lumen package now keeps the `@santi020k/lumen` major version. This package has no API changes in this release; update your dependency range to `^6.0.0`.

### Patch Changes

- Extend the React adapter peer range to Lumen 6 while preserving Lumen 4 and 5 support.

- Updated dependencies [`0a8b437`, `e91f7ac`, `f384c9e`, `78bab55`, `811fcb0`, `ace4d76`]:
  - @santi020k/lumen-react@6.0.0

## 4.0.2

### Patch Changes

- Extend the React adapter peer range to Lumen 5 while preserving Lumen 4 support. Packed consumers validate strict peer resolution, types, and rendered form values against both families.

- Updated dependencies [`1487f80`, `8ba0ca5`, `3e1d507`, `23d5ef6`, `b328b53`, `94cf634`, `d4cb325`]:
  - @santi020k/lumen-react@5.0.0

## 4.0.1

### Patch Changes

- Managed controls detach retained focus and validity proxies when a controller unmounts or changes its field name.

- [#103](https://github.com/santi020k/lumen/pull/103) [`4140c1b`](https://github.com/santi020k/lumen/commit/4140c1b16cb581af41cd19cbab862f1d624c27da) Thanks [@santi020k](https://github.com/santi020k)! - React `ListBox` lists are now named by labels that target or wrap the hidden select, after an explicit
  `aria-labelledby`, `aria-label`, or `label`. Astro and Elements list boxes clear Lumen-generated invalid state
  when the select is valid again, disabled, or no longer required, while consumer `aria-invalid` stays. Leaving a
  react-hook-form `LumenListBoxController` now validates once instead of twice.

- [#103](https://github.com/santi020k/lumen/pull/103) [`67a2bac`](https://github.com/santi020k/lumen/commit/67a2bac7592a9952f2d906924a9fac7b2784ca48) Thanks [@santi020k](https://github.com/santi020k)! - `LumenDatePickerController`, `LumenSelectController`, and `LumenListBoxController` now focus the
  visible trigger or list on `setFocus` and invalid submit instead of the hidden native control, and
  mark the field touched when focus leaves the whole component. Native validity messages stay on the
  submitted native field, and moving focus into the calendar or options does not mark the field
  touched.

## 4.0.0

### Minor Changes

- Add exact localized AmountField drafts across web adapters and a React Hook Form controller.
  Add opt-in MessageScroller following and reader-anchor preservation. Introduce consumer upgrade
  review signals, semantic theme diagnostics, and installable React form and operational-record recipes.

### Patch Changes

- Updated dependencies [`cc91b3e`, `c71c50a`, `ef5187d`, `788125f`, `55a1032`, `19964b1`, `20aa235`, `85f332c`, `0ea4a4e`, `79d9b0a`, `4e80faa`, `bd11bc0`, `bd11bc0`, `1639935`, `059aae9`, `177aedf`, `aba0839`]:
  - @santi020k/lumen-react@4.0.0

- Updated dependencies []:
  - @santi020k/lumen-react@4.0.0

### Major Changes

- Prepare the coordinated Lumen 4 family from twenty real consumer audits.

  - Make chart axes readable, preserve complete detail labels, center single observations, use
    deterministic duplicate handling, and expose formatted native axes and compact plot layouts.
  - Add controlled date-range drafting with strict calendar bounds, localized labels, and safe
    disabled/read-only behavior. Keep form labels and keyboard focus attached to the active control.
  - Keep server-paginated tables in supplied order with controlled manual sorting, and make dialog
    dismissal and opener restoration explicit for pending and nested workflows.
  - Preserve native hidden semantics, loading-button dimensions, and disabled slotted activation.
  - Give code-copy actions localized success and failure feedback, preserve normal navigation Tab
    order, and improve readable prose and code-theme defaults.
  - Add ImageComparison with a fixed image frame, native range control, RTL support, and matching
    Astro, React, and Web Component contracts.
  - Improve native slider announcements, long text layout, and contextual symbol selection.
  - Refresh usage examples, migration guidance, machine-readable contracts, and the public consumer
    showcase. Token, icon, and form-integration packages join the coordinated major family.

  Migration: use unique stable chart X values, rebuild native consumers for updated initializer
  contracts, and review custom button selectors against the content wrapper. Loading actions now
  prevent repeated activation. See `docs/migrating-to-lumen.md` for the full v4 migration. No
  application data migration is performed, and this candidate is not publication authorization.

## 3.0.0

### Major Changes

- Support the Lumen React 3 package family. Update `@santi020k/lumen-react` and this adapter
  together; the form component API is unchanged.

## 2.0.0

### Major Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Align the remaining public npm packages at the coordinated Lumen 2 production-support milestone.
  This keeps the initial package family on `2.0.0` while preserving independent semantic versioning
  for later 2.x releases.

### Patch Changes

- Updated dependencies [[`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105)]:
  - @santi020k/lumen-react@2.0.0

## 1.0.2

## 1.0.2-rc.0

### Patch Changes

- Updated dependencies [[`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92)]:
  - @santi020k/lumen-react@1.7.0-rc.0

## 1.0.1

### Patch Changes

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Improve package discovery with framework-specific documentation homepages and npm search keywords.

## 1.0.0

### Major Changes

- [#13](https://github.com/santi020k/lumen/pull/13) [`da44247`](https://github.com/santi020k/lumen/commit/da44247c127a77744bdd84ace78b85a9ba586839) Thanks [@santi020k](https://github.com/santi020k)! - Release Lumen 1.0 with stable public component, token, styling, framework, registry, and MCP
  contracts. Remove the deprecated `surface="glass"` overlay alias and
  `ui:datatable-selection-change` event; use the `glass` prop or attribute and
  `ui:data-table-selection-change` instead.

### Minor Changes

- [#13](https://github.com/santi020k/lumen/pull/13) [`32448b0`](https://github.com/santi020k/lumen/commit/32448b02030177788ebcdbb4ee91eb55f3bbfbff) Thanks [@santi020k](https://github.com/santi020k)! - Add native-first form contracts and the Form, FieldError, ErrorSummary, PasswordField,
  CheckboxGroup, ListBox, Container, Stack, Grid, and VisuallyHidden components across Astro, React,
  and Elements.

  Ship an optional React Hook Form adapter package, Astro Actions error normalization, form-associated
  custom element behavior, accessible validation and error-summary focus, documented serialization,
  and generated registry and MCP metadata.

### Patch Changes

- Updated dependencies [[`6e84499`](https://github.com/santi020k/lumen/commit/6e84499b05e1e3cda0087e686db88663de351c48), [`46c2aca`](https://github.com/santi020k/lumen/commit/46c2aca5bac0579f8265b77a4991a7c640903914), [`32448b0`](https://github.com/santi020k/lumen/commit/32448b02030177788ebcdbb4ee91eb55f3bbfbff), [`da44247`](https://github.com/santi020k/lumen/commit/da44247c127a77744bdd84ace78b85a9ba586839)]:
  - @santi020k/lumen-react@1.0.0
