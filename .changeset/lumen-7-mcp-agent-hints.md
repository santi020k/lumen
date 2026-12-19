---
"@santi020k/lumen-mcp": minor
---

`lumen_validate` names the Lumen form of names and props from shadcn/ui and Radix, such as
`DialogContent`, `TableRow`, `useTheme`, `onCheckedChange` or `tone`, with an example
(`unknown-component` and the new `unknown-prop` rule). `lumen_get_setup` for React lists the same
mapping. On the local server, `lumen_get_setup` and `lumen_get_components` start with the existing
app's `<html>` appearance, runtime-only values and variants in use.

A text `lumen_get_components` result now holds about 60,000 characters, so a screen's worth of
contracts (about 30) comes in one call. A deferred list asks for the same detail, since a summary
leaves the props out. Structured results keep the 40,000-character JSON budget.
