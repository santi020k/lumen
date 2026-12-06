import {
  LumenApprovalCard,
  type LumenApprovalStatus,
  LumenAvatar,
  LumenMessage,
  LumenMessageActions,
  type LumenMessageFeedback,
  LumenPromptComposer,
  LumenPromptSuggestions,
  LumenReasoning,
  LumenSourceCitation,
  LumenStreamMessage,
  LumenText,
  LumenToolActivity
} from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

const exampleGap = 16

const Sources = (): ReactElement => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    <LumenSourceCitation href="https://lumen.santi020k.com/docs" label="Lumen docs" />
    <LumenSourceCitation href="https://reactnative.dev/docs/accessibility" label="React Native" />
  </View>
)

export const MessageParityExample = (): ReactElement => (
  <View testID="message-parity-example" style={{ gap: 12 }}>
    <LumenMessage avatar={<LumenAvatar fallback="AI" size="sm" />}>
      Hi! I can help you plan the launch checklist.
    </LumenMessage>
    <LumenMessage from="user">Start with the release notes, then the migration guide.</LumenMessage>
    <LumenMessage>Done. I drafted both and flagged two open questions for review.</LumenMessage>
  </View>
)

export const StreamMessageParityExample = (): ReactElement => {
  const [feedback, setFeedback] = useState<LumenMessageFeedback | null>('positive')

  return (
    <View testID="stream-message-parity-example" style={{ gap: 24 }}>
      <LumenStreamMessage
        actions={
          <LumenMessageActions
            feedback={feedback}
            messageId="answer-1"
            onCopy={() => true}
            onFeedback={(_, value) => {
              setFeedback(value)
            }}
            retry
          />
        }
        sources={<Sources />}
        status="complete"
        statusLabel="Done"
      >
        Lumen 6 ships nine AI surfaces across web and native. Each one reads its state from the application, so the
        model, the conversation and every decision stay in your code.
      </LumenStreamMessage>
      <LumenStreamMessage status="streaming" statusLabel="Writing…">
        Checking the release calendar for the next available window
      </LumenStreamMessage>
      <LumenStreamMessage status="error" statusLabel="The response was interrupted">
        The migration guide covers
      </LumenStreamMessage>
    </View>
  )
}

export const PromptComposerParityExample = (): ReactElement => {
  const [value, setValue] = useState('Summarize the launch thread in three bullets')
  const [pending, setPending] = useState(false)
  const [followUp, setFollowUp] = useState('')
  const [sent, setSent] = useState('')

  return (
    <View testID="prompt-composer-parity-example" style={{ gap: exampleGap }}>
      <LumenPromptComposer
        onStop={() => {
          setPending(false)
        }}
        onSubmit={text => {
          setSent(text)

          setValue('')

          setPending(true)
        }}
        onValueChange={setValue}
        pending={pending}
        placeholder="Ask anything"
        submitOnEnter
        value={value}
      />
      {sent ? <LumenText tone="muted" variant="caption">{`Sent: ${sent}`}</LumenText> : null}
      <LumenPromptComposer
        label="Follow-up"
        onStop={() => undefined}
        onSubmit={() => undefined}
        onValueChange={setFollowUp}
        pending
        placeholder="Waiting for the answer"
        value={followUp}
      />
    </View>
  )
}

export const ReasoningParityExample = (): ReactElement => (
  <View testID="reasoning-parity-example" style={{ gap: exampleGap }}>
    <LumenReasoning defaultOpen label="Thought for 12 seconds">
      The person asked for a launch date. The release calendar has an open window on Thursday, and the docs freeze ends
      Wednesday, so Thursday works.
    </LumenReasoning>
    <LumenReasoning label="Thinking…" status="streaming">
      Comparing the three candidate dates against the freeze
    </LumenReasoning>
    <LumenReasoning label="Thought for 4 seconds">Checked the time zone of every reviewer.</LumenReasoning>
  </View>
)

export const MessageActionsParityExample = (): ReactElement => {
  const [lastAction, setLastAction] = useState('')

  return (
    <View testID="message-actions-parity-example" style={{ gap: 12 }}>
      <LumenText tone="muted" variant="caption">
        Answer actions
      </LumenText>
      <LumenMessageActions
        copyValue="Thursday works for the launch."
        defaultFeedback="positive"
        messageId="answer-1"
        onCopy={() => {
          setLastAction('Copied the answer')

          return true
        }}
        onFeedback={(_, value) => {
          setLastAction(value ? `Rated ${value}` : 'Cleared the rating')
        }}
        onRetry={() => {
          setLastAction('Requested a new answer')
        }}
        retry
      />
      <LumenText tone="muted" variant="caption">
        While the answer streams
      </LumenText>
      <LumenMessageActions disabled messageId="answer-2" onCopy={() => true} retry />
      {lastAction ? (
        <LumenText tone="muted" variant="caption">
          {lastAction}
        </LumenText>
      ) : null}
    </View>
  )
}

export const PromptSuggestionsParityExample = (): ReactElement => {
  const [selected, setSelected] = useState('')

  return (
    <View testID="prompt-suggestions-parity-example" style={{ gap: 12 }}>
      <LumenPromptSuggestions
        onSuggestionSelect={setSelected}
        suggestions={[
          { label: 'Summarize this thread' },
          { label: 'Draft a reply', value: 'Draft a friendly reply that confirms Thursday' },
          { label: 'Find open questions' },
          { label: 'Compare the three launch dates and recommend the one with the fewest conflicts' }
        ]}
      />
      {selected ? <LumenText tone="muted" variant="caption">{`Prompt: ${selected}`}</LumenText> : null}
    </View>
  )
}

export const ToolActivityParityExample = (): ReactElement => (
  <View testID="tool-activity-parity-example" style={{ gap: 12 }}>
    <LumenToolActivity defaultOpen label="Search the web" status="running" statusLabel="Searching 3 sources…">
      lumen.santi020k.com, reactnative.dev and developer.apple.com
    </LumenToolActivity>
    <LumenToolActivity label="Read the release calendar" status="success" statusLabel="Found 4 events">
      Thursday 10:00, Thursday 15:00, Friday 09:00 and Monday 11:00.
    </LumenToolActivity>
    <LumenToolActivity label="Send the summary" status="error" statusLabel="The mail server did not respond">
      Retry once the connection is back.
    </LumenToolActivity>
  </View>
)

const approvalLabels: Record<LumenApprovalStatus, string> = {
  approved: 'Approved. The report is on its way.',
  pending: 'Waiting for your approval',
  rejected: 'Rejected. Nothing was sent.'
}

export const ApprovalCardParityExample = (): ReactElement => {
  const [status, setStatus] = useState<LumenApprovalStatus>('pending')

  return (
    <View testID="approval-card-parity-example" style={{ gap: exampleGap }}>
      <LumenApprovalCard
        label="Send the weekly report?"
        onResponse={(_, response) => {
          setStatus(response === 'approve' ? 'approved' : 'rejected')
        }}
        requestId="request-1"
        status={status}
        statusLabel={approvalLabels[status]}
      >
        The agent will email the report to 4 people on the launch team.
      </LumenApprovalCard>
      <LumenApprovalCard
        label="Delete 12 draft files?"
        onResponse={() => undefined}
        requestId="request-2"
        status="rejected"
        statusLabel={approvalLabels.rejected}
      >
        The drafts stay in the shared folder.
      </LumenApprovalCard>
    </View>
  )
}

export const SourceCitationParityExample = (): ReactElement => (
  <View testID="source-citation-parity-example" style={{ gap: 12 }}>
    <LumenText>Thursday has the fewest conflicts across the release calendar and the docs freeze.</LumenText>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <LumenSourceCitation href="https://lumen.santi020k.com/docs" label="Lumen docs" />
      <LumenSourceCitation href="https://reactnative.dev/docs/accessibility" label="React Native accessibility" />
      <LumenSourceCitation href="/notes/launch" label="Local notes" />
    </View>
    <LumenText tone="muted" variant="caption">
      Local paths and unsafe links stay inert.
    </LumenText>
  </View>
)
