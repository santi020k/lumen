---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
---

`Button` now restyles when a script toggles its `disabled` attribute.

Before this fix, a native button rendered disabled kept the `ui-button--disabled` class after a script set
`button.disabled = false`. It looked disabled and ignored pointer input.

- Native buttons no longer render `ui-button--disabled`. The Button styles already match `:disabled`,
  which follows the attribute.
- React `Button asChild` and `<lumen-button>` keep the class, since their elements have no native
  disabled state.
- The core runtimes and the visual-block and editable-ticket templates no longer sync the class by hand.

If your CSS or tests target `.ui-button--disabled` on a native button, match `:disabled` instead.
