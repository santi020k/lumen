---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-mcp": minor
---

Add two components for Astro, React, and Web Components:

- `SplitText` splits text into masked word or character spans with a staggered reveal. It keeps
  grapheme clusters whole, exposes one accessible copy, and stays visible without JavaScript.
- `SecretValue` masks a credential and reveals it on demand. It can load the value on reveal, shows
  loading and retry states, offers copy only after reveal, and keeps hidden values out of the
  accessibility tree.

React adds an `ErrorBoundary` utility with a safe `ErrorState` fallback, retry, and `resetKeys`.

Improve existing components:

- `Marquee` accepts `<li>` children (Astro slot, React children, Elements direct children) as an
  alternative to `items`. They render once in a visible list and again in an `aria-hidden`, `inert`
  clone without `id` attributes. `decorative` defaults to true for `items` and false for children,
  so pass `label` with children. `direction` adds `up` and `down`, and new `gap`, `fade` and
  `duration` (seconds, clamped to 2–600, overriding `speed`) options are available. Focus inside
  the loop pauses it in every direction, and the `items` loop copy is now also `inert`. Existing
  `items` bands and defaults are otherwise unchanged. Core adds `resolveLumenMarqueeDuration`,
  `normalizeLumenMarqueeDirection`, `normalizeLumenMarqueeGap`, `lumenMarqueeDurationBounds`, and
  the `LumenMarqueeDirection` and `LumenMarqueeGap` types; React adds the `MarqueeGap` type.
- React `Select` accepts declarative `<option>` and `<optgroup>` children, takes its name from an
  associated label, sends label clicks and native focus to the styled trigger, wraps long labels,
  and adds `emptyMessage`. Astro `Select` resolves labels added after setup and leaves option text
  out of a wrapping label's name.

  **Behavior change (React `Select`):** when no option is selected, the native select now submits an
  empty value instead of silently submitting the first option. The visible trigger already showed
  placeholder text in that state, so a `required` Select now correctly blocks submission. To keep
  submitting the first option, set `defaultValue` (or `value`) to that option.
- `Accordion` and `Collapsible` add `icon` (`chevron`, `plus`, `none`), a `hairline` variant, and
  public `--ui-disclosure-*` properties. A standalone `<lumen-collapsible>` now shows its open state.
- `AmountField` keeps the caret in place while reformatting, adds exact decimal `min` and `max`
  validation with localizable messages, and copies `required`, `min`, and `max` to the submitted
  input.
- `Breadcrumb` accepts an `items` prop that marks the current page.
- `ScrollProgress` and `Stat` add a `tone` prop. Stat tones meet 4.5:1 contrast.
- Calendar, `DatePicker`, and `DateRangeInput` keep focus and stay open when Safari clicks a day or
  month button, and calendar grids reset inherited table styles.
