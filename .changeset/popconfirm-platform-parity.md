---
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": patch
---

Make Popconfirm interactive in React and Web Components with accessible triggers,
confirmation and cancellation handling, keyboard dismissal, and focus restoration.

React Popconfirm now requires a single trigger element or text child (single-child fragments
are supported). Its `onCancel` prop handles the Cancel button rather than a native root cancel
event. Handle the confirmed operation in `onConfirm`; dismissing the panel does not perform it.
