---
"@santi020k/lumen": patch
---

Reset the copy result of `LumenMessageActions` when `messageId` changes on SwiftUI and Compose, so a toolbar that stays in place no longer shows "Copied" for the next message. SwiftUI also clears a rating it stores itself.
