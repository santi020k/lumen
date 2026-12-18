---
"@santi020k/lumen-core": major
---

Keep the phone engine and flag artwork out of the root entry. `@santi020k/lumen-core` no longer
re-exports the phone helpers and types; import them from `@santi020k/lumen-core/phone`.
`getLumenPhoneFlagSource` moves to `@santi020k/lumen-core/phone-flag-sources` for servers and native
apps. Browser code loads one flag on demand with `loadLumenPhoneFlagSource` from the new
`@santi020k/lumen-core/phone-flags` entry, which also exports `hasLumenPhoneFlag` and
`getLoadedLumenPhoneFlagSource`, which returns a flag synchronously once it has loaded. Each flag is now its
own module of about a kilobyte instead of part of one 200 KB gzip map.
