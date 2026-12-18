---
"@santi020k/lumen": major
---

Make `typescript` an optional peer dependency instead of a dependency, and load it only when Lumen
parses a project source. Installing `@santi020k/lumen` no longer installs a second TypeScript
compiler, and importing the package, or running a command that reads no sources, no longer loads
it. `lumen doctor`, `add`, `migrate`, `audit-consumer` and `rollout` use the project's TypeScript
(`^5.9.0 || ^6.0.0`) and explain how to install it when it is missing.
