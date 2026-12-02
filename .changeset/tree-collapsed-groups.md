---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-mcp": patch
---

Hide the children of a collapsed `Tree` branch. A `role="group"` placed right after a treeitem, or
inside it, is now hidden while that item has `aria-expanded="false"`, so server-rendered closed
branches start hidden and collapsing a branch removes its children from view and from the
accessibility tree. Before, the Astro runtime flipped `aria-expanded` but the children stayed
visible. The runtime's arrow, Home, and End keys now skip items in collapsed branches, and the
branch you expand or collapse keeps the tab stop.
