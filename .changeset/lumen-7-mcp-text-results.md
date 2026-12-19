---
"@santi020k/lumen-mcp": major
---

Tools return only readable text by default, written for the model. Clients such as Claude Code gave
the model the structured JSON instead of the text, and the JSON was larger and harder to read. Pass
`--structured`, set `LUMEN_MCP_STRUCTURED=1`, or add `structured=1` to an HTTP URL to keep declaring
output schemas and returning `structuredContent` for programmatic clients.

`lumen_get_components` text is compact: one line per prop and part, keys only for keyboard support,
and full detail only for hooks its examples call. Web batches are measured by that text, so about
twice as many components fit before some are deferred.
