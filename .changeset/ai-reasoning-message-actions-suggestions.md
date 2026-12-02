---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
"@santi020k/lumen-mcp": minor
---

Add three AI components that complete the assistant workbench.

- `Reasoning` discloses model reasoning. It opens while `status` is `streaming` and closes once when
  streaming ends, unless the person already opened or closed it. Set `collapseOnComplete={false}`
  to keep it open. The content is busy while streaming and never announces each token.
- `MessageActions` groups copy, retry, and a good or bad rating under a message. Pressing the
  current rating clears it. It emits `ui:message-retry` and a cancelable `ui:message-feedback`
  (React: `onRetry`, `onFeedback`, controlled `feedback` or `defaultFeedback`); the application
  owns regeneration, storage, and any follow-up question.
- `PromptSuggestions` offers starter prompts as pill buttons. With `target` set to a PromptComposer,
  choosing one fills it, and `submitOnSelect` also submits it. It emits a cancelable
  `ui:prompt-suggestion` (React: `onSuggestionSelect`).

Core exports the shared decisions and binders: `resolveLumenReasoningOpen`,
`normalizeLumenStreamStatus`, `nextLumenMessageFeedback`, `normalizeLumenPromptSuggestions`,
`fillLumenPromptComposer`, and `bindLumenReasoning`, `bindLumenMessageActions`, and
`bindLumenPromptSuggestions`.
