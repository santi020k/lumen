---
"@santi020k/lumen-mcp": patch
---

Correct generated React and Web Components examples that carried over Astro-only syntax or removed
props. `HoverCard` for Elements now uses a `data-ui-trigger` button and a `data-ui-panel`.
`Parallax` uses a plain image path in React and Elements instead of an imported Astro asset.
`RouteProgress` for React passes the required `active` state instead of `transition:persist`.
`SidebarItem` for React uses the `icon` prop instead of a slotted child. `PhoneInput` uses
`defaultCountryValue` in React instead of the removed `countries` prop, and the `country`
attribute in Elements.
