---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Polish components that rendered broken or dated:

- Toast now stacks its title and description whether or not they are wrapped in the toast body.
  Before this, unwrapped content overlapped.
- Floating toasts and toned alerts use opaque tone fills with quieter borders, so page content no
  longer shows through a toast.
- PasswordField shows an eye or eye-off icon inside the field instead of overflowing text. Its
  accessible name still comes from `showLabel` and `hideLabel`.
- RadioGroup drops its framed fieldset and uses a custom radio control, matching CheckboxGroup.
- Checked and indeterminate checkboxes now share the empty checkbox's baseline.
- Menubar items get padding and a pressed state.
- The DropdownMenu trigger keeps its Button styling.
- A NavigationMenu inside ContextNavigation drops its own frame.
- Bare lists inside Prose and Typography show markers again under CSS resets such as Tailwind
  preflight.
