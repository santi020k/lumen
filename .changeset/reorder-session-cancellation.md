---
"@santi020k/lumen-react": patch
---

Cancel pending and active ReorderableList interactions when the grabbed item becomes disabled,
preventing a later drop from committing the disabled item's move. The Dioxus adapter receives the
same fix and ignores asynchronous row measurements from an earlier drag session.
