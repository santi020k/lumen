---
"@santi020k/lumen": patch
---

Let the `lumen` CLI use the TypeScript of the project it checks when it runs through `npx` or a global install. Without one, the message now gives the command for a single run: `npx -p @santi020k/lumen -p typescript@6 lumen doctor`.
