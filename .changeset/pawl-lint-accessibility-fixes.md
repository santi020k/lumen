---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Tighten accessibility and error handling found by the stricter lint standard:

- Toast viewports are now a named `region` landmark ("Notifications" by default) in Astro, React and Elements. An
  explicit `role` or `aria-label` still wins.
- React `Autocomplete` relies on the input's native combobox semantics instead of setting `role="combobox"`.
- React: the heatmap legend is now a labelled group, the copy-recovery fields are labelled, and decorative SVGs are
  hidden from assistive technology.
- Copy, reveal and confirm handlers now catch promise rejections and report them through the window's `reportError`,
  instead of leaving them as unhandled rejections.
  - The Elements code copy dispatches `ui:copy-error`.
  - The core and Astro Secret Value runtime shows its error state when a reveal fails. Only the latest reveal request
    updates it.
- Page and section header recipes no longer put `aria-labelledby` on `<header>`; ARIA doesn't allow naming a header
  there. Their heading ids remain.
- Recipe templates:
  - The onboarding checkbox is labelled, and the React recipe generates its id with `useId()`.
  - The collection tree and grid get the tab stops the runtime sets.
  - Async failures are reported instead of discarded.
- `@santi020k/lumen-core/styles/critical.css` now includes the responsive dialog rules, matching the other adapters'
  critical CSS.
