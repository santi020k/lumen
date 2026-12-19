# Native Tooltip

Astro attaches contextual help to a named anchor, describes that anchor, shows on
hover/focus and permits Escape dismissal. Native adapters preserve the distinction
between the anchor's accessible name and its localized explanation.

React Native exposes `LumenTooltip(label, text, visible, onVisibleChange)` through
props. The host owns visibility; focus, hover, long press and tap propose showing
help, while blur, pointer exit, anchor tap, the accessibility dismiss action,
accessibility Escape and Android Back propose hiding it. Text remains beside the
anchor and wraps at the available width. The help body does not take focus or
intercept taps, so dismissal keeps the user's focus on their existing control.
`dismissLabel` localizes the accessibility action. Optional children customize the
Lumen button's visible label without replacing its accessible name.

SwiftUI exposes `LumenTooltip(label, text: ..., isPresented: ...)`. The text button
opens on tap, long press or pointer hover. Pass `systemName: "info.circle"`, or a
catalog `icon:` from `LumenIcons`, for an icon button that opens on activation by
tap, click or keyboard. Its label names the button for
assistive technology. The icon stays highlighted while open and regains keyboard
and accessibility focus on dismissal.

Pass `topics:` in place of `text:` to display one or more `LumenTooltipTopic` values.
This overload defaults to the info icon. Each topic can have a heading and decorative
icon. Blank explanations are omitted. One close button uses the localized
`dismissLabel` for the entire popover. Outside dismissal and accessibility Escape
also update the host's binding.

The system draws the popover and its arrow at the center of the trigger edge.
On iOS 17, macOS 14 and visionOS 1 or later, the tooltip prefers the side with
more room in the nearest scroll view. Longer text and larger Dynamic Type sizes
can scroll. Compact iOS layouts keep the popover from iOS 16.4 onward. Earlier
versions use the system's adaptive presentation.

Disabled or blank-content RN/Swift controls suppress presentation. Missing names
do not render an unnamed anchor. All anchors use existing Lumen touch targets and focus states.

Compose reuses its existing `LumenTooltip` without a second implementation.
`rememberLumenTooltipState(isPersistent)` returns `LumenTooltipState`: `show()` is
suspending, `dismiss()` closes it and `isVisible` exposes current state. Material
provides native pointer/focus/long-press behavior and positioning. Applications own
the accessible name, enabled state and touch target of the supplied anchor. Disabling
the tooltip dismisses its native state. Its existing nonblank-text requirement remains.
The native popup is focusable, so Back dismisses help before navigating away.
The Compose example uses an accessible Lumen button with explicit show/dismiss.

The three `TooltipParityExample` fragments demonstrate host control and disabling.
RN behavior tests cover trigger/dismiss callbacks, description/name separation,
Back-handler cleanup and disabled/blank-content guards. Swift tests cover presentation
guards, topic filtering and initializer compatibility. Apple playground interaction
tests open a two-topic tooltip and dismiss it in both color schemes. The dedicated
Compose UI regression exercises show and dismiss, Android Back and disabled behavior.
Phone screenshots and physical-device keyboard and assistive technology verification
remain release evidence requirements.
