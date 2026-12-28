import { type NativeComponentDoc, nativeComponentDocs } from '../data/native-components'
import { toSlug } from './routes'

const nativeBySlug = new Map(nativeComponentDocs.map(item => [item.slug, item]))
const labels = { apple: 'SwiftUI', android: 'Compose', 'react-native': 'React Native', harmonyos: 'ArkUI' }
const widgets = new Map([
  ['Stat', 'Stat::new("Checks", "41 of 42")'],
  ['SourceCitation', 'SourceCitation::new("reference", "Build log", "log:42")'],
  ['Reasoning', 'Reasoning::new("reasoning", "Thinking…")'],
  ['ToolActivity', 'ToolActivity::new("ci", "Reviewing tests")'],
  ['PromptSuggestions', 'PromptSuggestions::new("starters", [PromptSuggestion::new("Summarize")])'],
  ['MessageActions', 'MessageActions::new("response-actions").feedback(Some(MessageFeedback::Positive))'],
  ['StreamMessage', 'StreamMessage::new("reply").label("Release agent")'],
  ['ApprovalCard', 'ApprovalCard::new("push", "Refresh the API dump", "req-api-dump")'],
  ['PromptComposer', 'cx.new(|cx| PromptComposer::new("Ask the release agent…", window, cx).max_length(500))'],
  ['DotStatus', 'DotStatus::new("agent").status(DotStatusState::Success)'],
  ['DotSurface', 'DotSurface::new("request")'],
  ['DotField', 'DotField::new("heading")']
])

export const gpuiExamples = Array.from(widgets, ([label, body]) => ({
  label,
  code: `use lumen_gpui::prelude::*;\n\n// Inside your view\nlet widget = ${body};`
}))

export const playgroundTargets = (
  name: string,
  component: NativeComponentDoc | undefined = nativeBySlug.get(toSlug(name)),
  preferred?: string
) => {
  const targets = Object.values(component?.implementations ?? {}).map(item => ({
    label: labels[item.platform],
    code: item.example,
    platform: item.platform
  }))
  const gpui = gpuiExamples.find(item => item.label === name)
  return [
    ...targets.sort((a, b) => Number(b.platform === preferred) - Number(a.platform === preferred)),
    ...(gpui ? [{ label: 'GPUI', code: gpui.code }] : [])
  ]
}
