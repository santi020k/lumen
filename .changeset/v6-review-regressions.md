---
"@santi020k/lumen-react": patch
"@santi020k/lumen-react-native": patch
"@santi020k/lumen-mcp": patch
---

Cancel stale React ReorderableList interactions when item identities change so dropping an item
cannot omit newly added entries from the reorder callback. The Dioxus adapter receives the same fix.

Keep SwipeCard callbacks working on React Native Web by using the platform's live-region feedback
instead of calling an unavailable native accessibility method.

Include recipe components when MCP setup derives runtime, stylesheet, and custom-element
registration requirements, even when explicit components are also selected.
