---
"@santi020k/lumen-core": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-astro": patch
"@santi020k/lumen": patch
---

The Astro `ThemeToggle`, React `useThemeToggle` and Elements `lumen-theme-toggle` now share one theme
contract, so a page can mix them and a visitor's choice carries over between them.

- The choice is saved under `lumen-theme`, or under the `storageKey` (Elements: `storage-key`) you set.
- Picking a theme dispatches `ui:theme-change`, which bubbles from the toggle to `window` with
  `{ previousTheme, storageKey, theme }`.
- Toggles switch between `lightTheme` and `darkTheme` (Elements: `light-theme`, `dark-theme`). `dark`
  and any theme ending in `-dark` count as dark, as in Lumen's CSS, so `paper-dark` switches to the
  light theme.
- On load a toggle only puts a saved choice back on the page; it never writes a default. Every toggle
  follows changes to the root's `data-theme` or `dark` class, whoever makes them.

Core exports the shared pieces: `lumenThemeStorageKey`, `lumenThemeChangeEventName`,
`resolveLumenThemeToggleOptions`, `isLumenDarkTheme`, `readLumenRootTheme`, `resolveLumenNextTheme`,
`readLumenStoredTheme`, `applyLumenRootTheme`, `restoreLumenStoredTheme`, `commitLumenTheme` and
`observeLumenRootTheme`.

**Breaking for React and Elements.**

- `useThemeToggle` takes an options object, `{ lightTheme, darkTheme, storageKey, defaultTheme }`,
  instead of a `defaultTheme` string. It also returns `isDark` for `aria-pressed`.
- React and Elements no longer save under `theme` or dispatch `theme-change` on `window`. Listen for
  `ui:theme-change` instead. To keep choices visitors saved with an earlier version, set the storage
  key to `theme`.
- `lumen-theme-toggle` now paints its transition from the page background instead of fixed santi020k
  colors.
