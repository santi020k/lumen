---
"@santi020k/lumen-react-native": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen": minor
"@santi020k/lumen-mcp": minor
---

Bring the AI components to React Native, SwiftUI, and Jetpack Compose. Native apps get the same chat
surfaces as the web catalog, as nine shared native contracts in a new AI category:

- `LumenMessage` draws an assistant or user message aligned to its sender, with an optional avatar.
- `LumenStreamMessage` shows an assistant reply with a status dot. It announces the status label
  once per change and never announces streamed text.
- `LumenPromptComposer` is a controlled multiline prompt with send and stop actions, a length limit,
  and a pending state. Send stays disabled until the trimmed prompt fits the limit.
- `LumenReasoning` opens while streaming and closes once streaming ends, unless the person toggled it.
- `LumenMessageActions` groups copy, retry, and a good or bad rating. Pressing the current rating
  clears it. React Native has no built-in clipboard, so its copy action calls `onCopy` and the host
  writes the clipboard (for example with `expo-clipboard`); SwiftUI and Compose write the system
  clipboard from `copyValue`.
- `LumenPromptSuggestions` offers starter prompts as wrapping pill buttons and reports the chosen value.
- `LumenToolActivity` discloses application-owned tool status and results, collapsed by default.
- `LumenApprovalCard` collects an approve or reject decision and disables both responses once decided.
  The application still owns authorization and the operation itself.
- `LumenSourceCitation` is a named source chip that opens only absolute `http` and `https` links and
  renders inert text otherwise.

Core adds the `@santi020k/lumen-core/ai-surfaces` entry point, so React Native and other non-root
consumers can import the shared prompt, reasoning, feedback, suggestion, and citation rules without
the root bundle. The native CLI registry and the MCP catalog list the new contracts.
