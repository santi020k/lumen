---
"@santi020k/lumen-core": major
"@santi020k/lumen-elements": major
"@santi020k/lumen-react": major
---

Load the phone engine on demand. The new `@santi020k/lumen-core/phone-loader` exports
`loadLumenPhoneEngine` and `getLoadedLumenPhoneEngine`, and the phone helpers that need no engine:
`getLumenPhoneCountries`, `getLumenPhoneCountry`, `getLumenPhoneFlag`, `formatLumenPhoneNumber`,
`createEmptyLumenPhoneNumber` and `sanitizeLumenPhoneInput`. `@santi020k/lumen-core/phone` keeps
every helper synchronous for servers and native apps.

React `PhoneInput` and the Elements `lumen-phone-input` and `lumen-phone-number` load
libphonenumber-js with its metadata after they render, so a React bundle with `PhoneInput` falls
from 61.5 KB to 10.2 KB gzip before the 52.5 KB engine chunk, and registering one Elements
component from 230.6 KB to 179.2 KB. Phone inputs accept typing and country choices at once, keep the number as
typed with no validation error until the engine loads, then format and validate it and report it
again. Streaming React server rendering and hydration wait for the engine; `renderToString` and
`renderToStaticMarkup` send the number as typed unless the server awaited `loadLumenPhoneEngine`.
Tests that read a phone input's validity, `e164` or formatted number right after rendering must
await `loadLumenPhoneEngine` first.
