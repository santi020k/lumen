---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add segmented quotas to `Meter`, plus `FormattedNumber` and `StatGroup`.

`Meter` accepts `segments` to draw one mark per slot, such as `segments={5}` for "3 of 5 seats". It
stays a native `<meter>`: a CSS mask cuts the bar into slots, and the value reads as "3 of 5" through
`aria-valuetext`. The default counts from `min`, so a 10 to 20 meter at 15 reads "5 of 10", matching
the filled share. Use whole counts from 2 to 24; other counts render the continuous bar. `valueLabel`
localizes the text with `{value}`, `{min}`, and `{max}`, and an authored `aria-valuetext` still wins.
React now exports `Meter` from the server entry. `lumen-meter` now exposes `role="meter"`, mirrors
`value`, `min`, and `max` to `aria-value*`, and paints a `meter-fill` part.

`FormattedNumber` formats a number, amount, percentage, compact count, or unit with
`Intl.NumberFormat` and renders `<data value>` with the raw number, without client JavaScript. Set
`format` (`decimal`, `currency`, `percent`, or `unit`; named `format` because `style` is the CSS
attribute), `locale` (default `en`), `currency`, `currencyDisplay`, `unit`, `notation`, `signDisplay`,
and fraction digits. Compact numbers, units, and ambiguous currency symbols such as `$` also render a
screen-reader-only long reading, such as "1.3 million US dollars"; `currencyName` controls the
currency part. Invalid values render `fallback` (default "—") in a span with `data-invalid`.

`StatGroup` lays out related `Stat`s in a row that wraps into as many columns as fit. It is a
`role="group"` you name with `aria-label`; `dividers` joins the Stats into one framed strip whose
dividers follow wrapped rows. Core exports `formatLumenNumber`, `resolveLumenMeterSegments`,
`resolveLumenMeterValueText`, and related helpers.
