---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
---

Add an opt-in `layout="responsive"` to Dialog. It stays a centered panel on wide screens and becomes
a full-width bottom drawer at 40rem and below, sliding up from the lower edge with its padding clear
of the home indicator. It stays the same dialog element, so typed values survive a rotation.
`centered` remains the default.
