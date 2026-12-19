---
"@santi020k/lumen-react-native": major
---

Report the core Kanban move detail from React Native `LumenKanbanBoard` and `LumenKanbanColumn`. `onMove` receives `{ itemId, fromColumn, toColumn, beforeId?, input }`, the shape web Kanban reports, instead of `{ card, fromColumnId, toColumnId, fromIndex, toIndex }`. `input` is `pointer` for a drag and `keyboard` for the move buttons. `LumenKanbanModel.movingWithDetail` takes the input as a fourth argument, and the root entry exports `LumenKanbanMoveInput`.
