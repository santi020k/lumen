---
"@santi020k/lumen-mcp": patch
---

Return named native usage examples from `lumen_get_native_component`. Components with several
examples, such as Button, Text field, Alert, and Sheet, list each one with its label and
description; every example declares its own state so it can be pasted and run. The first example
remains available as `example`.
