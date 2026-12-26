import { type LumenIconName, lumenLivingIconTransitions } from '@santi020k/lumen-core'

interface IconPair {
  readonly icons: readonly [LumenIconName, LumenIconName]
  readonly id: string
  readonly name: string
  readonly states: readonly [string, string]
}

export const iconPairs: readonly IconPair[] = [
  { icons: ['sun', 'moon'], id: 'theme', name: 'Theme', states: ['Light', 'Dark'] },
  { icons: ['eye', 'eye-off'], id: 'visibility', name: 'Visibility', states: ['Shown', 'Hidden'] },
  { icons: ['lock-open', 'lock'], id: 'lock', name: 'Lock', states: ['Unlocked', 'Locked'] },
  { icons: ['volume-2', 'volume-x'], id: 'sound', name: 'Sound', states: ['Sound on', 'Muted'] },
  { icons: ['wifi', 'wifi-off'], id: 'signal', name: 'Signal', states: ['Online', 'Offline'] },
  { icons: ['menu', 'x'], id: 'menu', name: 'Menu', states: ['Menu', 'Close'] }
]

export const threadSnippet = (channel = 'email', style = 'solid') => {
  const target = channel === 'chat' ? 'Chat' : 'Email'
  const variant = style === 'glow' || style === 'dotted' ? style : 'solid'

  return `---
import { Badge, Button, Thread } from '@santi020k/lumen-astro'
---

<div style="position: relative; display: flex; align-items: center; justify-content: space-between">
  <Button id="send">Send</Button>
  <Thread from="send" to="channel" variant="${variant}" />
  <Badge id="channel">${target}</Badge>
</div>`
}

export const iconSnippet = (id = 'theme', transition = 'rotate', state = '0') => {
  const pair = iconPairs.find(entry => entry.id === id) ?? iconPairs[0]
  if (!pair) return ''
  const motion = lumenLivingIconTransitions.find(value => value === transition) ?? 'rotate'
  const index = state === '1' ? 1 : 0

  return `---
import { Button, Icon } from '@santi020k/lumen-astro'
---

<Button variant="outline">
  <Icon decorative living={['${pair.icons.join("', '")}']} transition="${motion}" state="${index}" />
  ${pair.states[index]}
</Button>`
}

export const liquidSnippet = (transfer = false, value = 3) => {
  const max = transfer ? 100 : 8
  const level = Number.isFinite(value) ? Math.min(max, Math.max(0, Math.round(value))) : 0

  return `---
import { Progress } from '@santi020k/lumen-astro'
---

<Progress liquid aria-label="${transfer ? 'File transfer' : 'Glasses of water'}" value={${level}} max={${max}} />`
}

export const voiceSnippet = (limit = '60') => `---
import { Label, Stack, Textarea, VoiceRecorder } from '@santi020k/lumen-astro'
---

<Stack gap="related">
  <Label for="message">Message</Label>
  <Textarea id="message" name="message" rows={2} />
  <VoiceRecorder name="voice" label="Voice note" maxSeconds={${limit === '10' || limit === '30' ? limit : '60'}} />
</Stack>`
