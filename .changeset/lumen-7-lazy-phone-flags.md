---
"@santi020k/lumen-astro": major
"@santi020k/lumen-elements": major
"@santi020k/lumen-react": major
---

Load phone flags on demand. React `CountryFlag`, `PhoneNumber` and `PhoneInput`, and the Elements
`lumen-country-flag`, `lumen-phone-number` and `lumen-phone-input`, render an empty 24 × 18 image
slot and fill it when the flag arrives, about a kilobyte per flag, instead of bundling every flag. A
flag that already loaded shows at once, and a flag that can't load leaves the slot empty rather than
keeping another country's flag. React server rendering includes only flags loaded before rendering.
Astro still renders the first flag on the server and loads later ones in the browser. Tests that read
a flag `src` right after render must wait for it.
