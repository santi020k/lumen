---
"@santi020k/lumen-react": minor
---

Add standalone interactive activation parity to React `Toggle`:

- Support uncontrolled `defaultPressed`, externally owned `pressed` / inherited `aria-pressed` (with `pressed` taking precedence), `onPressedChange`, and `controlled` / `data-ui-controlled` modes without changing static SSR markup.
- Compose consumer `onClick` ahead of a bubbling, cancelable `ui:toggle-intent` event (`{ detail: { pressed } }`), honoring `preventDefault()` on either event and blocking activation when disabled (`disabled`, `<fieldset disabled>`, or `aria-disabled="true"`).
