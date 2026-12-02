---
"@santi020k/lumen-react-native": minor
---

Bring React Native pickers, codes and display states to the v6 web look.

- `LumenPicker` opens from a field-styled trigger with a chevron into an option list on the surface
  with the card edge, medium radius and shadow. Options are quiet 44pt rows; the selected option
  takes the brand-soft fill, a brand label and a trailing check. Autocomplete results and Mentions
  suggestions use the same list, and disabled options fade with the token disabled opacity.
- `LumenMultiSelect` opens its sheet from a field-styled trigger that shows the selection count,
  lists selected values as chips with an `x` remove action, and marks every selected option with a
  check instead of a checkbox. The options keep their checkbox semantics.
- `LumenAutocomplete` and `LumenSearchField` lead with a search icon. `LumenSearchField` clears with
  an `x` icon button instead of a text action; pass `graphic={null}` to drop the icon. Chip remove
  actions reach the 44pt touch target.
- `LumenInputOTP` draws a cell per digit over its single native code field, split into two groups
  with a dash for six- and eight-digit codes, and outlines the next cell in brand while focused.
  The new optional `lengthLabel(length)` localizes the spoken code length.
- `LumenRating` draws solid 24pt stars in the warning tone, with the rest of the scale in the line
  color and no gap between the 44pt targets.
- `LumenStat` reads label, value and description on a neutral card with the card edge, and tints
  only its value and optional icon tile. Its `tone` now defaults to `neutral`, which keeps the
  value in ink; pass `tone="brand"` for a brand value.
- `LumenEmptyState` is a centered dashed panel, and `LumenErrorState` a neutral framed panel with
  soft-ink descriptions and a tone-tinted graphic; the page layout stays unframed.
- `LumenDisclosure` is a framed panel with a 56pt header and a chevron that turns in a neutral
  circle with the standard motion, respecting reduced motion, instead of a plus or minus sign.
