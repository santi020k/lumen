<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · React Native</h1>

<p align="center">Native primitives · Semantic themes · Shared foundations</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@santi020k/lumen-react-native"><img src="https://img.shields.io/npm/v/@santi020k/lumen-react-native?style=flat-square&color=0369a0" alt="npm version"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/react-native">Documentation</a>
  ·
  <a href="https://www.npmjs.com/package/@santi020k/lumen-react-native">npm</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/react-native">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

> **For AI agents:** don't read this whole README. Read the short [AGENTS.md](AGENTS.md) for setup
> and for finding one component's `Lumen<Name>Props` in `dist/*.d.ts`. The Lumen MCP server
> (`npx -y @santi020k/lumen-mcp`) and the `lumen-ui` skill give usage contracts.

**Package:** `@santi020k/lumen-react-native`

**On this page:** [Install](#install) · [Usage](#usage) · [Appearance presets](#appearance-presets) · [Resources](#resources)

<details>
<summary>Browse all sections</summary>

- [Install](#install)
- [Usage](#usage)
- [Custom themes](#custom-themes)
- [Component catalog](#component-catalog)
- [React hooks](#react-hooks)
- [Appearance presets](#appearance-presets)
- [Data visualization](#data-visualization)
- [Consumer composition recipes](#consumer-composition-recipes)
- [Small foundation imports](#small-foundation-imports)
- [Advanced native inputs](#advanced-native-inputs)
- [Multiple selection](#multiple-selection)
- [Rating](#rating)
- [Progress, history and location](#progress-history-and-location)
- [Tables](#tables)
- [Tree](#tree)
- [QRCode and Cascader](#qrcode-and-cascader)
- [Studio media workspace](#studio-media-workspace)
- [Maintainer checks](#maintainer-checks)
- [Resources](#resources)

</details>

> This guide covers Lumen 7. If the npm badge still shows v6, follow the
> [v6 guide](https://github.com/santi020k/lumen/tree/v6.1.0/packages/react-native#install)
> for the published package.

## Action hierarchy and semantic tone

Solid success actions now choose readable black or white ink when the default on-brand color
fails 4.5:1 contrast. Explicit theme on-success overrides remain authoritative.

`LumenButton` and `LumenIconButton` accept optional `tone="danger" | "success"` independently
of `intent`. Choose `primary`, `secondary`, `outline`, or `quiet` for prominence; tone supplies meaning.
A quiet action keeps its transparent container, while a secondary action fills with an opaque
tone-tinted surface without a border. Both mix the tone into ink for their label, as on the web.
Named theme status-text and on-success overrides still apply.

```tsx
// Show confirmation before invoking the page-level delete.
<LumenButton intent="primary" tone="danger" onPress={openDeleteConfirmation}>Delete workspace</LumenButton>
<LumenButton intent="quiet" tone="danger" onPress={removeDevice}>Remove device</LumenButton>
<LumenButton intent="primary" tone="success" onPress={connect}>Connect</LumenButton>
```

Migration is opt-in: omitted tone preserves existing hierarchy, including filled `danger`
and `success` intents. Explicit tone wins if paired with either legacy semantic intent; those
intents retain primary prominence. Accessible labels, button roles and touch targets are
unchanged. Color does not replace an action label or confirmation flow.

Primary actions rest on the small shadow. In the default Lumen theme, secondary actions fill with
`brandSoft` and use a `brand` label, and a press mixes 12% of the brand into the surface, as on the
web. Named themes and the glass preset keep the muted secondary fill with no line border.
`intent="outline"` draws a surface fill, a 1pt `line` border and an ink label; a press turns the
border brand at 48% and the label brand. `quiet` stays the transparent ghost action. Disabled
buttons and icon buttons switch to a flat neutral palette (muted surface, line border, muted
label) at full opacity instead of fading their fill; loading actions keep a leading spinner and
their visible label, keep their colors and dim. Large buttons and icon buttons are 48pt tall,
matching the web control height.

```tsx
<LumenButton intent="outline" onPress={preview}>Preview</LumenButton>
<LumenIconButton icon={LumenSettingsIconGraphic} intent="outline" label="Settings" onPress={openSettings} />
```

## Install

React 19.2 and React Native 0.86.2 or newer are application-provided peer dependencies.
In an existing Expo or React Native app, install the adapter and its required SVG peer
(`react-native-svg` 12 through 15).

```bash
pnpm add @santi020k/lumen-react-native react-native-svg
```

With npm, use the equivalent command.

```bash
npm install @santi020k/lumen-react-native react-native-svg
```

Only date and time fields from `@santi020k/lumen-react-native/datetime` need the picker.

```bash
pnpm add @react-native-community/datetimepicker@^9.1.0
```

If you added a native dependency to a custom build, rebuild the app before trying the
[first screen](#usage).

### HarmonyOS NEXT (preview)

HarmonyOS development is paused. The experimental adapter targets HarmonyOS NEXT through React Native for OpenHarmony 0.86, which is
still a release candidate. Its JavaScript bundle builds for HarmonyOS; native builds and devices are
not verified yet. Add the SVG port beside `react-native-svg`, and the date picker port if the
application uses date fields. See
[HarmonyOS NEXT (preview)](https://github.com/santi020k/lumen/blob/main/docs/harmonyos.md) for
versions, Metro setup and verification status.

## Usage

Mount one `LumenProvider` near the application root. It works without a stylesheet,
safe-area package or web runtime.

```tsx
import { LumenButton, LumenIconButton, LumenProvider, LumenSurface, LumenText } from '@santi020k/lumen-react-native'
import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search'

export function App() {
  return (
    <LumenProvider scheme="system">
      <LumenSurface>
        <LumenText variant="title">Welcome</LumenText>
        <LumenButton onPress={() => {}}>Continue</LumenButton>
        <LumenIconButton icon={LumenSearchIconGraphic} label="Search" onPress={() => {}} />
      </LumenSurface>
    </LumenProvider>
  )
}
```

Components import only the icons they draw. Pass an icon as a graphic, such as
`LumenSearchIconGraphic` from `@santi020k/lumen-react-native/icons/search`; see
[icons](#canonical-per-icon-imports). The phone field lives in
[`@santi020k/lumen-react-native/phone`](#phone-input), and themes render the system font until you
opt in to [bundled fonts](#default-typography).

Start the application with its normal Expo or React Native command:

```bash
npx expo start
# or: npx react-native start
```

## Custom themes

Applications can pass a custom color theme to `LumenProvider`. Start from
`createLumenTheme(scheme)`, copy its `colors` or `chartColors`, and replace semantic roles such as
`brand`, `brandSolid`, and `brandSoft`; components continue to consume the same named color contract
without casts. `LumenColorPalette` and `LumenChartColorPalette` are available when a product keeps
its palettes in separate modules. Pass either `theme` or `scheme`; when both are present, the
explicit `theme` wins.

```tsx
const baseTheme = createLumenTheme('light')
const productTheme: LumenTheme = {
  ...baseTheme,
  colors: {
    ...baseTheme.colors,
    brand: '#620AE6',
    brandSolid: '#5709CE',
    brandSoft: '#EEE7F9'
  }
}

<LumenProvider theme={productTheme}>{children}</LumenProvider>
```

## Depth, fields and tone surfaces

Surfaces follow the v6 web defaults. Themes without a named depth treatment use the token shadow
scale for their scheme, exported as `lumenShadows`: cards, neutral alerts, primary buttons and
resting fields use the small level, toasts the large level, and menus, alert dialogs and sheets
layer the small and large levels. Muted cards and tone alerts stay flat. A custom theme whose elevation
is zero stays flat. Default cards draw a border mixed from the line toward the
surface; named themes with their own depth keep the full line.

Tone alerts, toasts, banners and badges mix the tone into the surface and line instead of
using translucent washes, so they stay opaque over content and their copy stays in ink. Banners
draw an even hairline edge with a leading tone icon, and toast and banner dismissal is an `x`
icon button with a 44pt target.

Text fields render 16pt text, show a brand edge and halo while focused, mix danger into the edge
when invalid and focus in danger, and fill read-only and disabled fields with the muted surface
at full opacity. `LumenTextField` treats `readOnly` as read-only, not disabled. The password field
toggles visibility with an eye icon button inside the field.

## Validate and submit a form

`useLumenForm` works with the values already in your screen. Use `validate` to compare fields
before saving. Both callbacks can return the same errors as `LumenErrorSummary`, immediately
or in a promise. Return nothing or an empty result for success.

```tsx
const [email, setEmail] = useState('')
const emailRef = useRef<TextInput>(null)
const form = useLumenForm({
  failureMessage: 'Could not save your email. Try again.',
  validate: () => email.trim() ? null : { email: 'Enter your email.' },
  submit: signal => saveEmail(email.trim(), signal)
})

return (
  <LumenStack gap="md">
    <LumenErrorSummary
      errors={form.errors}
      onSelectError={error => {
        if (error.name === 'email') emailRef.current?.focus()
      }}
    />
    <LumenFieldGroup label="Email" required {...form.field('email')}>
      <LumenTextField
        ref={emailRef}
        value={email}
        onChangeText={value => {
          form.edit('email')
          setEmail(value)
        }}
      />
    </LumenFieldGroup>
    <LumenButton loading={form.pending} onPress={() => { void form.submit() }}>Save</LumenButton>
  </LumenStack>
)
```

Import `TextInput` as a type from `react-native`. The summary receives accessibility focus when
errors appear. A field shows its first message, and the summary lists every message. Use a
`label` on a field error to name it in the summary. `edit(name)` clears that field's errors and
keeps the others. Call `reset()` alongside a draft reset. Editing, resetting and unmounting abort
the signal and discard late responses. A repeated submit while pending returns `false`.
Only a successful save of the current draft returns `true`.

## Form looks and layout

Wrap a form, or the whole app, in `LumenFormAppearance` to change how every framed field looks.
Nothing changes without it, the nearest one wins, and an omitted prop keeps the outer value.

- `fieldVariant`: `outline` (default), `filled`, `underline`, `quiet`, `soft` or `inset`. Soft fields have
  a rounded tint. Inset fields keep a border on devices without inner shadows. Focus, errors, and disabled
  and read-only fields stay visible in every look. One-time-code cells always keep an edge.
- `labelPlacement`: `top` (default), `inside` the frame, or `start`, beside the control from 400
  points of field width. `start` returns to the top in narrow fields and at accessibility text
  sizes. Checkboxes, switches, choices and code cells keep their label on top.

`LumenFieldSet` joins related fields in one frame. Wrap a field in `LumenFieldSetItem` to give it a
`half` or `third` of a row. `LumenFieldGroup` is still the label, description and error around one field.
`LumenFormSection` puts its title beside the fields from 640 points of width, and `LumenFormActions` ends
the form.

```tsx
;<LumenFormAppearance fieldVariant="filled" labelPlacement="inside">
  <LumenFormSection description="Printed on every invoice." divider={false} title="Billing address">
    <LumenFieldSet legend="Address">
      <LumenFieldGroup label="Street">
        <LumenTextField onChangeText={setStreet} value={street} />
      </LumenFieldGroup>
      <LumenFieldSetItem span="half">
        <LumenFieldGroup label="City">
          <LumenTextField onChangeText={setCity} value={city} />
        </LumenFieldGroup>
      </LumenFieldSetItem>
      <LumenFieldSetItem span="half">
        <LumenFieldGroup label="Postcode">
          <LumenTextField onChangeText={setPostcode} value={postcode} />
        </LumenFieldGroup>
      </LumenFieldSetItem>
    </LumenFieldSet>
  </LumenFormSection>
  <LumenFormActions status={status}>
    <LumenButton onPress={save}>Save</LumenButton>
  </LumenFormActions>
</LumenFormAppearance>
```

Status changes are announced politely. `sticky` draws `LumenFormActions` as a bar with safe-area padding;
render it below your `ScrollView`. In the `footer` of `LumenScreen`, which already clears the safe area,
leave it off.

`LumenCheckboxCard` and `LumenRadioCardGroup` also take `variant="tile"`, with a larger icon over the text,
and `variant="chip"`, a compact pill with a label and icon. `LumenChoiceList` joins either one as rows in a
single frame:

```tsx
;<LumenChoiceList legend="Delivery speed">
  <LumenRadioCardGroup label="Delivery speed" onValueChange={setSpeed} options={speeds} value={speed} />
</LumenChoiceList>
```

## Option lists, codes and display states

Picker, Autocomplete results and Mentions suggestions open an option list on the surface with the
card edge, the medium radius and shadow. Options are quiet 44pt rows; the selected option takes the
brand-soft fill, a brand label and a trailing check, and disabled options fade. `LumenPicker` and
`LumenMultiSelect` open from a field-styled trigger with a chevron; MultiSelect shows its selection
count, lists selected values as removable chips and marks every selected option with a check.
Autocomplete and `LumenSearchField` lead with a search icon, and SearchField clears with an `x` icon
button; pass `graphic={null}` to drop the icon.

`LumenInputOTP` keeps one native code field for typing, paste and autofill and draws a cell per
digit over it; six- and eight-digit codes split into two groups with a dash. The focused field
outlines its next cell in brand. The field announces its label and value, and `lengthLabel`
localizes the spoken code length (the default is `6-digit code`). `LumenRating` draws solid 24pt
stars in the warning tone, with the rest of the scale in the line color.

`LumenStat` reads label, value and description on a neutral card with an optional icon tile. Its
`tone` colors the value and tile; the default, `neutral`, keeps the value in ink. `LumenEmptyState`
is a centered dashed panel, `LumenErrorState` a neutral framed panel whose graphic carries the tone,
and `LumenDisclosure` a framed panel whose chevron turns in a neutral circle.

`LumenDisclosure`, `LumenAccordion`, `LumenFilterBar`, `LumenReasoning`, `LumenToolActivity` and the inline
panels in `LumenPicker`, `LumenTreeSelect` and `LumenCascader` animate height and opacity as they open
and close. Nested panels and streaming text can resize during the animation without restarting it.
An open panel follows its content's natural height.
Closing hides the content from touch, keyboard focus on web and assistive technology immediately,
then unmounts it when the animation ends. Interactive `LumenCard` surfaces compress gently on press
and spring back on release. `LumenProgress` eases to each new value while reporting the target
immediately to assistive technology. Reduced motion skips all three effects.

Set `pressMotion="spring"` on `LumenButton` or `LumenIconButton` to compress the whole action
on press and spring back on release. The theme sets the depth and spring. A custom pressed
translation still applies. Supplying a scale, matrix or string transform takes precedence over
the spring. Loading, disabled and reduced-motion actions skip the spring. The default is `"none"`.

`mixLumenColors(first, second, weight)` mixes two `#RRGGBB` colors like CSS
`color-mix(in srgb, first weight, second)`, for product surfaces that match these tones.
`lumenColorMix`, `lumenControlHeights` and `lumenControlMetrics` expose the weights, control heights
and focus and disabled metrics behind them.

```tsx
import { lumenColorMix, lumenLightTheme, mixLumenColors } from '@santi020k/lumen-react-native'

const { colors } = lumenLightTheme
const dangerFill = mixLumenColors(colors.danger, colors.surface, lumenColorMix.toneSurface.danger)
```

## Overlays, navigation and scheduling surfaces

Alert dialogs, sheets, adaptive modals and the tour share one scrim: an ink wash at 48% in light
schemes and black at 60% in dark ones. Dialogs and sheets sit on the surface with the surface line
and layered shadow, title in 18pt semibold over a 14pt ink-soft description, and keep their
actions 24pt below the content. A docked sheet draws only its top edge. When a sheet body scrolls,
a hairline appears under the heading once content runs beneath it and above the actions while more
content remains; a body that fits draws neither.

`LumenMenu` is a surface panel with a 4pt inset and quiet 44pt rows that fill with the muted
surface while pressed; destructive items mix danger into ink and disabled items mute. Tooltips are
compact and inverted: 12pt medium canvas copy on ink, at most 256pt wide.

The selected `LumenNavigationBar` destination sits on a brand-soft pill with a brand icon and an
ink label; other destinations stay muted, and the bar draws a surface-line hairline along its top.
`LumenSectionHeader` titles sections at 18pt in the theme's heading face, weight and tracking (bold
by default, serif in Paper) with a muted count pill, `LumenSettingsRow` uses a 15pt semibold label
over a 13pt muted description, and `LumenSkeleton` pulses its strong-surface fill between full and
55% opacity, holding still when reduce motion is on. Use `<LumenSkeleton pattern="dots" />`
to apply the same pulse to a dotted grid. Without a `pattern`, the fill is dotted in the Dots theme
and solid elsewhere; pass `pattern="solid"` to keep a solid fill there.

## Rows, links and segmented controls

`LumenListRow` stays a transparent container by default, so controls inside it keep their own
semantics. Pass `onPress` to make the leading graphic and content one button named by that content;
a press anywhere else on the row runs the same action, while controls in `trailing` keep their own
presses and semantics. The row takes a light ink fill while pressed or hovered and the Lumen focus
ring on web. Accessibility props, `ref` and key handlers reach the button, and `style` stays on the
row. `selected` fills the row with brand-soft, like web selected rows, and reports the selected
state (`aria-current` on web, where a button cannot be `aria-selected`).

Inside `LumenSettingsGroup`, each `LumenSettingsRow` after the first draws its hairline inset to its
text, past the leading graphic; other children keep a full-width hairline. Grouped rows pad
themselves, so a pressed fill reaches the group's edges; put vertical spacing in the row content
rather than on the row. `control` is optional, and `onPress` turns a row into a navigation button
with a trailing chevron that flips in right-to-left layouts. Give a navigation row a value, not
another control.

`LumenLink` is a React Native text link in the theme link color (brand, 600 weight) with the link
role, a 44-point touch target and the Lumen focus ring on web. It opens an absolute `http` or
`https` `href` through `Linking`; relative paths, credentials and other schemes never open, and a
link with neither a safe `href` nor `onPress` renders disabled. `onPress` replaces opening the URL,
for in-app navigation or an in-app browser. Web links stay underlined; native links underline while
pressed. Plain text takes body metrics, and nested `LumenText` keeps its own size in the link color.

`LumenSegmentedControl` hugs its segments like the inline-flex web control. Give it
`alignSelf: 'stretch'` or a width to fill that space; segments then share it equally and a label
that no longer fits truncates. `LumenButton` reports `loading` as busy through both
`accessibilityState` and `aria-busy`, which react-native-web reads.

```tsx
<LumenListRow leading={<LumenIcon decorative icon={LumenFolderIconGraphic} />} onPress={openProject} selected={isOpen}>
  <LumenText variant="label">Lumen UI</LumenText>
</LumenListRow>
<LumenSettingsGroup>
  <LumenSettingsRow title="Notifications" control={notificationControl} />
  <LumenSettingsRow title="Language" control={<LumenText tone="muted">English</LumenText>} onPress={openLanguage} />
</LumenSettingsGroup>
<LumenLink href="https://lumen.santi020k.com/privacy">Privacy policy</LumenLink>
<LumenSegmentedControl label="Density" options={densities} value={density} onValueChange={setDensity} style={{ alignSelf: 'stretch' }} />
```

`LumenAgenda` and `LumenSchedule` render in one framed surface panel with ghost chevron navigation.
Agenda rows lead with the event title, end with a muted tabular time and divide with hairlines.
Schedule columns divide with surface-line rules, hour labels sit in a narrow time column, and
events are brand-soft blocks with a 3pt brand bar on the leading edge. Kanban columns are muted
panels with a count pill, and each card carries quiet icon controls for dragging and every move,
named by the existing localized labels.

## Divider orientation

`LumenDivider` is horizontal by default. Use `orientation="vertical"` inside a row to
stretch a one-point separator to the row's height; give the row a defined height or
content that determines its height. Dividers remain decorative for screen readers.
Pass `style` to override the separator's height, width, or color when needed.

```tsx
;<View style={{ flexDirection: 'row', alignItems: 'center', height: 44 }}>
  <LumenText>Overview</LumenText>
  <LumenDivider orientation="vertical" style={{ marginHorizontal: 12 }} />
  <LumenText>Details</LumenText>
</View>
```

## Component catalog

`LumenProgress` exposes its normalized current value and range through both native accessibility
values and browser ARIA attributes, so screen readers can announce progress in either renderer.

React Native foundations and primitives for Lumen UI. The package exposes canonical light and dark
themes together with native Text, Icon, IconButton, Surface, Button, ButtonGroup, TextField,
Textarea, FieldGroup, Badge, Chip, Divider, Spinner, Card, Alert, Toast, Progress, Avatar, Toggle,
SettingsRow, SearchField, DateField, DateRangeField, Checkbox, RadioGroup, SegmentedControl, Tabs, Skeleton, Graphic, Backdrop,
Illustration, and Disclosure implementations.
The structured tier also includes EmptyState, ErrorState, ListRow, Banner, Stat, SectionHeader, StatusBar, and a
controlled NavigationBar for common product layouts without giving up native composition. `LumenRefreshControl` adds a
React Native-specific pull-to-refresh indicator using the active semantic theme, and `LumenLink` a themed text link that
opens only safe web URLs.
Navigation destination labels wrap within their available width at accessibility text sizes
(font scale 2 or greater), preserving their complete spoken names and native text scaling.
`useLumenNavigationBarVisibility` and `LumenCollapsibleNavigationBar` add an optional scroll-
responsive treatment for native lists without introducing an animation or navigation dependency.
`LumenAlertDialog`, `LumenSheet`, `LumenMenu`, and `LumenShareButton` provide controlled native
presentation and operating-system sharing. Overlays accept application-supplied safe-area insets,
and sheets scroll application content by default so actions remain reachable with large text and
short viewports. Set `scrollable={false}` when the child is already a virtualized scrolling
container.
Sheets use a full-content scrolling fallback at large accessibility text sizes or short window
heights. `dismissible={false}` guards backdrop and platform dismissal while the application saves.
Pass `initialFocusRef` and `returnFocusRef` when an accessible application-owned control should
receive focus after presentation or closing. Both refs must point to mounted native controls;
Lumen leaves the choice of field and trigger to the application.
`LumenAdaptiveModal` composes the sheet as a bottom sheet on compact windows and a centered dialog
from 768 points. It avoids the keyboard by default, focuses its heading on open, and reuses the alert
dialog's cancel, confirm, loading, and destructive props; dismissal waits while `confirmLoading` is set.
`LumenScreen` is an app-structure scaffold: themed canvas, application-supplied safe-area insets,
keyboard avoidance, optional scrolling and pull-to-refresh, a centered 720-point readable width on
tablets (`maxContentWidth={null}` opts out), and pinned header and footer slots. `LumenEntrance`
fades and rises content once with React Native `Animated`, staggers lists through `index`, and renders
the final state immediately when reduce motion is on. Static web exports stay visible through
hydration. Content mounted later on the client can still animate.

For a score badge, use `<LumenEntrance distance={0} fromScale={0.88}>` to fade and grow in
place. The starting scale is clamped to 0–1 and defaults to 1. Scale, rise and opacity share
the same delay, duration and stagger.

For an award, `<LumenEntrance variant="pop">` starts at 55% size with a slight tilt, grows
past full size and settles upright. It defaults to the theme’s entrance duration.
Mount `<LumenConfetti key={award.id} />` inside a positioned container to launch paper from
its center once per award. The overlay takes no touches or layout space and disappears
after 900 ms. Set `radius` for the horizontal reach in points and `colors` for a custom
palette. Reduced motion shows the award immediately and skips the paper.
`LumenFieldGroup.requiredLabel` and `LumenTabs.panelAccessibilityLabel` accept translated spoken
text. A tab panel otherwise uses its selected tab's visible label without an English suffix.
Text fields inherit the field group's label only when no explicit native or ARIA label is supplied.
Native `accessibilityLabelledBy` accepts one or more consumer-owned label IDs without an inherited
`aria-labelledby` overriding those references.
Checkbox and Toggle expose their visible `description` as an accessibility hint unless the consumer
supplies `accessibilityHint`, including an intentionally empty hint.
While off, Toggle draws its thumb in `inkMuted` over a `surfaceStrong` track, which keeps at least
3:1 contrast in every packaged theme. The web renderer adds an `inkMuted` edge; the iOS and Android
system switches draw none.
Cards accept semantic `padding` and `radius` roles while preserving the extra-large/large defaults.
Status bars use a distinct decorative icon for every tone and accept an `icon` graphic, such as
`LumenWifiOffIconGraphic` from `/icons/wifi-off`, when a product needs a more specific symbol, so
visual status is not conveyed by color alone.

## React hooks

React Native applications can use React's built-in hooks and platform-neutral application hooks
normally. Lumen also exports native adaptations of reusable web behavior contracts:

- `useDisclosure` and its `useDialog` alias control `LumenAlertDialog` and `LumenSheet` visibility;
- `useTabs` connects controlled or local selection state to `LumenTabs`;
- `useSelect` normalizes string or numeric options for `LumenPicker` and app-owned pickers;
- `useLanguageToggle` cycles locale state without mutating the browser document or local storage;
- `useThemeToggle` supplies explicit light/dark state that can be spread onto `LumenProvider`; and
- `useToast` owns a bounded native notification queue rendered with `LumenToast`. On Android,
  automatic dismissal respects the system accessibility timeout and never shortens the requested
  duration. If the native recommendation fails or is invalid, the requested duration is retained.
  Zero, negative or nonfinite durations remain persistent until dismissed; iOS/web timing is unchanged.
  Cleared, dismissed, evicted or unmounted toasts ignore late timeout responses.

The package also exports `useLumenTheme` for semantic theme access and
`useLumenNavigationBarVisibility` for native scroll-responsive navigation. Browser-specific hooks
from `@santi020k/lumen-react` must not be imported into React Native: DOM focus, ARIA attributes,
CSS, browser storage, and keyboard behavior remain in the web adapter.

```tsx
const dialog = useDialog()
const tabs = useTabs({ defaultValue: 'overview' })

<LumenButton onPress={dialog.show}>Delete project</LumenButton>
<LumenAlertDialog
  {...dialog.dialogProps}
  confirmLabel="Delete"
  onConfirm={deleteProject}
  title="Delete this project?"
/>

<LumenTabs
  {...tabs.tabsProps}
  label="Project sections"
  options={projectTabs}
>
  <ProjectPanel value={tabs.value} />
</LumenTabs>
```

Keep API access, schemas, business state, and platform-neutral custom hooks in a shared workspace
package when one product has both React web and React Native applications. Each app should import
the matching Lumen rendering adapter. See the
[React Native hooks guide](https://lumen.santi020k.com/docs/react-native/hooks) for controller and
composition examples.

Date values remain controlled by the application. `LumenDateField` opens the system picker, while
`LumenDateRangeField` coordinates two pickers and prevents the end from preceding the start.
On Android, disabling or unmounting the field that opened the current picker dismisses it;
changing an unrelated date field leaves it open. While that picker is open or being dismissed,
additional open requests leave it with its original field. Later callbacks from completed pickers
are ignored:

```tsx
import {
  LumenDateRangeField,
  type LumenDateRangeValue
} from '@santi020k/lumen-react-native/datetime'

const [range, setRange] = useState<LumenDateRangeValue>({ start: null, end: null })

<LumenDateRangeField
  label="Reporting period"
  value={range}
  onValueChange={setRange}
  minimumDate={new Date()}
/>
```

Use `LumenTabs` when a small peer set changes content in place. The value remains controlled and
the application supplies the active panel, so routing and data ownership stay outside the component:

```tsx
;<LumenTabs label="Workspace views" options={workspaceTabs} value={activeTab} onValueChange={setActiveTab}>
  <WorkspaceTabPanel value={activeTab} />
</LumenTabs>
```

`LumenPicker` inside a `LumenFieldGroup` inherits its validation hint and invalid state. The trigger
announces the error before the description and mixes danger into its edge while invalid; standalone
pickers keep their existing behavior.

Picker, Slider, and Gauge complete the shared phone control contract without adding another native
dependency. Picker values remain controlled, Slider supports touch/drag plus screen-reader
increment and decrement actions through one accessible adjustable track. Slider touch values follow the native right-to-left direction;
its minimum and fill start at the leading edge, while accessibility increment always increases
the numeric value. Gauge normalizes invalid ranges before exposing progress
semantics:

```tsx
<LumenPicker
  label="Deployment region"
  value={region}
  options={regionOptions}
  onValueChange={setRegion}
/>
<LumenSlider
  label="Minimum speed"
  value={minimumSpeed}
  min={1_000}
  max={5_000}
  step={100}
  valueLabel={`${minimumSpeed} RPM`}
  onValueChange={setMinimumSpeed}
/>
<LumenGauge label="Platform readiness" value={57} valueLabel="57 shared" tone="success" />
```

Use `LumenNavigationBar` for a small set of peer app destinations. The application still owns the
router, navigation history, and selected screen. Items support dot, text, and capped count badges;
`onReselect` handles app-owned scroll-to-top, refresh, or nested-stack behavior. Give each item a
graphic with `icon`, and optionally a `selectedIcon` for the selected destination:

```tsx
import { LumenBellIconGraphic } from '@santi020k/lumen-react-native/icons/bell'
import { LumenHouseIconGraphic } from '@santi020k/lumen-react-native/icons/house'

const destinations = [
  { icon: LumenHouseIconGraphic, label: 'Home', value: 'home' },
  { badge: 3, icon: LumenBellIconGraphic, label: 'Updates', value: 'updates' }
] as const

;<LumenNavigationBar
  items={destinations}
  value={destination}
  onValueChange={setDestination}
  onReselect={scrollDestinationToTop}
/>
```

Use `layout="adaptive"` to switch from a bottom bar to a vertical rail at 768 points. Set
`railMinWidth` to change the breakpoint. For the parent, use
`resolveLumenNavigationLayout('adaptive', width, railMinWidth)` to choose a row for the rail and
a reversed column for the bottom bar. Keep the navigation first in both layouts. The collapsible
bar measures the labels and accessory together so that wrapped text fits. The adaptive rail stays
visible on tablets. An explicit `layout="rail"` respects `visible` without animating its height.

Set `layout="rail"` for vertical, leading-aligned destination rows beside tablet or desktop
content. The default `layout="bar"` keeps compact bottom navigation. Both layouts share item IDs,
icons, badges, disabled states, and selection/reselection callbacks. Rail labels wrap at normal
and enlarged text sizes; each row has a minimum 48-point target. Keep one navigation instance
mounted when changing layouts, and let the application choose its breakpoint, width, safe-area
padding, and a scrolling rail container for short windows. Adapt the content to the width left
beside the rail rather than the full window width.

On web, navigation has one tab stop at the selected enabled destination (or the first enabled
destination). Left/Right move through a bar and Up/Down through a rail; Home/End select the first
or last enabled destination, skipping disabled items. Focus has a visible token-colored outline.
Keyboard events with modifiers and arrows on the other axis remain available to the host.

For a scroll-responsive destination bar, pass the controller to any native vertical scroll
container and render the collapsible wrapper alongside it:

```tsx
const navigation = useLumenNavigationBarVisibility()

<FlatList
  data={items}
  onScroll={navigation.onScroll}
  scrollEventThrottle={16}
  renderItem={renderItem}
/>
<LumenCollapsibleNavigationBar
  accessory={<LumenText variant="label">Uploading 3 files</LumenText>}
  items={destinations}
  value={destination}
  visible={navigation.visible}
  onValueChange={setDestination}
  onReselect={scrollDestinationToTop}
/>
```

The bar hides only after the configured movement threshold, reappears after reverse travel, and is
always revealed when the list returns to the top. The controller also exposes `show()` and `hide()`
for application events such as destination changes or completing a refresh.

The package intentionally uses native numeric dimensions and hexadecimal colors instead of CSS
values. Components use native accessibility roles, states, touch targets, and refs without depending
on the DOM or the Lumen web runtime. `LumenIcon` and `LumenIconButton` draw a graphic passed as
`icon`. Every canonical Lucide icon, such as `search`, `settings`, and `circle-exclamation-point`,
and every namespaced Font Awesome Free brand, such as `brand:github`, has its own module under
`@santi020k/lumen-react-native/icons/<name>`. These render the same Lumen-managed geometry as the
SwiftUI, Compose, and web adapters. Former Lucide names such as `trash-2` and `triangle-alert` were
removed in 6.0. Names of icons Lucide renamed later, such as `unlink` for `link-broken`, keep their
modules and draw the renamed icon. Applications can also pass any graphic component with `color`,
`size`, and `strokeWidth` props; Lucide React Native components work directly. Standalone icons are decorative unless
given a label, while every `LumenIconButton` requires an accessible label and supports `loading` to
swap its artwork for a hidden spinner while marking the button `busy` and `disabled`. `LumenSpinner`
defaults to `"Loading"` (`progressbar`), inherits control content color, and accepts `decorative` to
hide redundant indicators inside labeled controls. See `THIRD_PARTY_NOTICES.md` for the artwork
licenses and brand attribution.

On React Native Web, each radio group and segmented control has one tab stop. Arrow keys move
selection between enabled options. Home and End choose the first and last enabled options.
Modified keys remain available for browser and assistive technology shortcuts.

### Phone input

Use `LumenPhoneInput` from `@santi020k/lumen-react-native/phone` when an application needs a
localized country picker and a validated E.164 result. The root entry leaves the phone field out,
so apps without one bundle no phone code.

```tsx
import {
  createEmptyLumenPhoneNumber,
  getLumenPhoneCountry,
  LumenPhoneInput
} from '@santi020k/lumen-react-native/phone'

const colombia = getLumenPhoneCountry('CO', { locale: 'en-US' })
if (!colombia) throw new Error('Missing Colombia metadata')

const [phone, setPhone] = useState(() => createEmptyLumenPhoneNumber(colombia))

<LumenPhoneInput
  label="Hospital or OB phone number"
  value={phone}
  onValueChange={setPhone}
/>
```

Persist or dial `phone.e164` only when `phone.isValid` is true.

The field loads each flag and the phone engine, libphonenumber-js with its metadata, the first time
it shows them. React Native web is browser code, and Expo web splits them into their own chunks.
Until the engine loads, the field accepts typing and country choices, keeps the number as typed,
reports `isValid: false` and `e164: null`, and shows no validation error. Once it loads, the field
formats the number and reports it again. The flag slot stays empty until its flag loads. Tests that
read validity right after rendering await `loadLumenPhoneEngine` from `/phone` first. Native code
that resolves a number outside the field can import the synchronous `resolveLumenPhoneNumber` from
`@santi020k/lumen-core/phone`.

Use `LumenImage` for native image sources that need shared contain or cover fitting, an optional
aspect ratio, semantic corner radius, and decorative-or-labeled accessibility behavior. React
Native remains responsible for decoding, caching, and network delivery.

Attach the refresh control to a native scroll container without replacing its scrolling behavior:

```tsx
;<ScrollView
  refreshControl={
    <LumenRefreshControl accessibilityLabel="Refresh projects" refreshing={refreshing} onRefresh={refreshProjects} />
  }
>
  {content}
</ScrollView>
```

Compose a product screen from the scaffold, staggered entrances, and an adaptive modal:

```tsx
;<LumenScreen
  footer={<LumenButton onPress={() => setRenaming(true)}>Rename</LumenButton>}
  header={<LumenText variant="title">Projects</LumenText>}
  refreshAccessibilityLabel="Refresh projects"
  refreshing={refreshing}
  safeAreaInsets={insets}
  onRefresh={refreshProjects}
>
  {projects.map((project, index) => (
    <LumenEntrance key={project.id} index={index}>
      <ProjectCard project={project} />
    </LumenEntrance>
  ))}
  <LumenAdaptiveModal
    confirmLabel="Rename"
    confirmLoading={saving}
    onConfirm={renameProject}
    onDismiss={() => setRenaming(false)}
    safeAreaInsets={insets}
    title="Rename project"
    visible={renaming}
  >
    <LumenTextField accessibilityLabel="Project name" value={name} onChangeText={setName} />
  </LumenAdaptiveModal>
</LumenScreen>
```

See the [native component reference](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) for the complete API matrix,
state contracts, image-source mapping, and accessibility requirements. Use the shared
[React Native error-handling guide](https://github.com/santi020k/lumen/blob/main/docs/error-handling.md#react-native) when integrating
`LumenErrorState`; it covers error/offline classification, layouts, announcements, safe references,
and loading-safe retries.
On iOS, Toast and ErrorState announce their title and description when mounted or when that copy
changes. Polite announcements queue behind current speech; assertive errors interrupt it, and
`announcement="off"` disables ErrorState announcements. Unchanged copy is not repeated on ordinary
rerenders. Android and web retain live-region semantics. Diagnostic references and action labels
are excluded from the explicit iOS announcement, and action controls remain independently operable.
See the [native compatibility matrix](https://github.com/santi020k/lumen/blob/main/docs/native-compatibility.md) for React and React Native
baselines, and use the [native device validation matrix](https://github.com/santi020k/lumen/blob/main/docs/native-device-validation.md) for
VoiceOver and TalkBack evidence.

## Appearance presets

Import optional themes individually. Paper gives titles a system serif and tighter corners, and
santi020k uses ink on primary buttons and violet accents.
The public theme value also works with `createLumenTheme(scheme, { definition: paperTheme })`.

```tsx
import { LumenProvider, LumenThemeScope, type LumenThemeDefinition } from '@santi020k/lumen-react-native/foundations'
import { paperTheme } from '@santi020k/lumen-react-native/themes/paper'

const harbor = {
  light: { brand: '#0D6769', brandSolid: '#0D6769', onBrand: '#FFFFFF' },
  dark: { brand: '#80DBD3', brandSolid: '#80DBD3', onBrand: '#0D2326' }
} satisfies LumenThemeDefinition

<LumenProvider scheme="system" definition={paperTheme}>
  <Article />
  <LumenThemeScope definition={harbor} scheme="light">
    <HarborPreview />
  </LumenThemeScope>
</LumenProvider>
```

Use `themes/santi020k` for the named `santi020kTheme` export.
A scope without a scheme follows its parent's resolved scheme. Render sheets inside their initiating
scope. Themes resolve from Lumen foundations for the selected scheme. Application overrides passed
to `createLumenTheme` take precedence over the definition. A complete `theme` on the provider takes
precedence over its other settings.

Aura and Signal use expressive motion, Studio uses calm motion, and other themes use standard
motion. Each `LumenThemeScope` follows its own definition. Set `motionIntensity="standard"` on
`LumenProvider` to override preset defaults in all its scopes. When you supply a complete `theme`,
its resolved motion intensity applies to the scopes too.

Recoloring the brand fill drops the definition's brand gradient, as the web palette reset does. When
`colors` replaces `brandSolid` or `onBrand` with a different value, the resolved theme has no
`appearance.brandGradient`, so actions fill with your solid color. Pass `appearance.brandGradient` to
draw your own gradient instead. If you spread a resolved theme and replace its colors yourself, drop
or replace its `appearance.brandGradient` too:

```tsx
import { createLumenTheme } from '@santi020k/lumen-react-native'
import { auraTheme } from '@santi020k/lumen-react-native/themes/aura'

const solid = createLumenTheme('light', { definition: auraTheme, colors: { brandSolid: '#0A7F5A' } })
const custom = createLumenTheme('light', {
  definition: auraTheme,
  colors: { brandSolid: '#0A7F5A' },
  appearance: { brandGradient: { angle: 135, stops: ['#0A7F5A', '#08664A', '#0B5E8C'] } }
})
```

### Default typography

Themes render the platform font by default, so text shows on the first frame and the app bundles
no font. Bundled fonts are an opt-in: register them, then pass `fonts="bundled"` to
`LumenProvider`, or `fonts: 'bundled'` to `createLumenTheme`. `LumenThemeScope` follows its
provider. With bundled fonts, the default and Glass presets and `santi020kTheme` use Inter on iOS,
as on the web, and each named theme uses its own family with its heading weight and tracking.
`santi020kTheme` keeps the default heading weight and tracking.

Register Inter before rendering, using the optional font entrypoint with your existing font loader.
For Expo, pass this map to `useFonts` and handle both its loaded and error states as shown in the
named-theme example below:

```tsx
import { lumenThemeFonts } from '@santi020k/lumen-react-native/fonts'

const fonts = { [lumenThemeFonts.inter.family]: lumenThemeFonts.inter.source }

// After useFonts(fonts) settles:
<LumenProvider fonts="bundled">{children}</LumenProvider>
```

Without `fonts="bundled"`, a definition's typography that names a bundled font is ignored with its
heading weight and tracking. Typography without a bundled `font`, your own registered family,
always applies.

Android keeps the system font unless the app registers static Inter weights and sets
`appearance.androidFontFamily` to that registered family. The variable-font limitations below
also apply to Inter. Explicit appearance overrides remain available. See the
[font guide](https://lumen.santi020k.com/docs/fonts) for the shared family catalog and web setup.

### Classic

Import `classicTheme` from `/themes/classic` to keep the Lumen 5 default look: warm paper neutrals,
a deep teal brand, a 10pt base radius and Montserrat with 700 headings. Classic keeps the default
rounded controls, token depth and comfortable density. Register its bundled Montserrat font as
described below and opt in with `fonts="bundled"`; otherwise it keeps the system font.

### Luminous, Voltage, Signal, Studio, Aura and Dots

Import `luminousTheme`, `voltageTheme`, `signalTheme`, `studioTheme`, `monoTheme`, `auraTheme` and `dotsTheme` from
`/themes/luminous`, `/themes/voltage`, `/themes/signal`, `/themes/studio`, `/themes/mono`, `/themes/aura` and `/themes/dots`. Each one
also carries typography, control shape, depth, outline width and density:

| Theme    | Font                              | Actions                        | Depth                       | Density     |
| -------- | --------------------------------- | ------------------------------ | --------------------------- | ----------- |
| Luminous | Manrope, 700 headings             | Pill buttons                   | Soft shadows                | Comfortable |
| Voltage  | Inter, 600 headings               | Rounded                        | Hairline rings              | Compact     |
| Signal   | Bricolage Grotesque, 800 headings | Outlined with an offset shadow | Hard offset, 1.5pt outlines | Comfortable |
| Studio   | Inter, 600 headings               | Rounded, ink fill              | Hairline rings, flat cards  | Compact     |
| Aura     | Geist, 600 headings               | Rounded, brand gradient fill   | Brand-tinted glow           | Comfortable |
| Dots     | Geist, 600 headings               | Pill, orange actions           | Ring                        | Comfortable |

Studio is a dense, quiet theme for pro tools. It uses pure grays and sets `brandSolid` to the ink
color, so primary actions fill with ink. One blue, shared by `brand` and `chartBrand`, marks links,
selection, focus and the first chart series, and a violet `accent` keeps the second series distinct.
Radii are 4, 6 and 8pt. Its `flatCards` flag keeps cards at full-strength borders without a shadow,
while menus, dialogs and sheets keep a ring and shadow.

Dots fades still brand dots over the top 16pt of default cards without changing their layout. Muted
and tonal cards stay flat, and Increase Contrast (iOS) or High contrast text (Android) removes the
dots. Color overrides such as `colors: { brandSolid }` keep the treatment in the new brand.

Aura is a bright product theme with violet-tinted neutrals, Geist type and 8, 12 and 20pt radii. Its
primary fills run from violet to blue, and its `'glow'` elevation lifts surfaces with a brand-tinted
hairline and bloom instead of a gray drop shadow. In the light scheme the small level is a brand hairline
over a faint ink shadow, and the medium and large levels add wider brand-tinted drops. In the dark
scheme the small level adds a faint inner top highlight, and the medium and large levels add a brand
bloom over a black drop. Menus, dialogs and sheets use the large level.

#### Brand gradient fills

A definition's `brandGradient` holds an `angle` in CSS degrees (0 points up, 90 points right) and
`light` and `dark` stop lists. `createLumenTheme` resolves it for the scheme to
`appearance.brandGradient`, typed `LumenBrandGradient` (`{ angle, stops }`). Aura's middle stop is
its `brandSolid`, and its `onBrand` label keeps 4.5:1 contrast across the gradient in both schemes.

These surfaces draw the gradient:

- primary `LumenButton` and `LumenIconButton` actions and the AI composer's send action;
- the solid neutral `LumenBadge`;
- the `LumenProgress` bar when it uses the theme color;
- the selected `LumenCalendar` day;
- the `LumenSwitch` track while on, on the web renderer.

Disabled and tone actions, other variants and native iOS and Android switches keep their solid
colors. Pressed and loading actions keep the gradient under their usual press and loading fades, and
an unavailable selected calendar day keeps it under the day's fade, as on the web. A definition with
`brandGradient: null`, or with fewer than two stops, keeps solid fills everywhere:

```tsx
import type { LumenThemeDefinition } from '@santi020k/lumen-react-native'
import { auraTheme } from '@santi020k/lumen-react-native/themes/aura'

const solidAura = { ...auraTheme, brandGradient: null } satisfies LumenThemeDefinition
```

Lumen draws the gradient as a CSS `linear-gradient` background on a layer behind the control's
content, over its solid `brandSolid` background, so it needs no SVG renderer. React Native 0.86 and 0.87
read it from `experimental_backgroundImage`, 0.88 and later from `backgroundImage`, and the web renderer
from the CSS `background-image`. These styles need the New Architecture, which every supported React
Native version uses. The solid color shows wherever the gradient doesn't draw and whenever the person
asks for more contrast: iOS Increase Contrast, Android High contrast text, or `prefers-contrast: more`
and forced colors on the web renderer. The gradient is hidden from assistive technology.

`LumenText`, `LumenButton`, `LumenIconButton`, `LumenTextField`, `LumenBadge` and `LumenCard` apply
these treatments. Heading tracking is stored in em and multiplied by the rendered size. Depth uses the
React Native `boxShadow` style. In the dark scheme, soft themes use the dark token shadows instead of
a brand-tinted glow. Compact density only reduces vertical padding. Controls keep their
44pt minimum height. A theme's `borderWidth` applies to controls and cards. A plain
`appearance.borderWidth` override still applies only to cards. Use `appearance.controlBorderWidth`
for controls.

The fonts ship in the package under the SIL Open Font License (see `FONT_NOTICES.md`). The app
registers them and opts in with `fonts="bundled"`. Lumen does not depend on `expo-font`. On iOS,
text that names an unregistered family renders in the system font. Expo can print a development
warning, so register the fonts before you render themed text. Without the opt-in, themes keep the
system font and no Lumen module references a font asset.

**Android keeps the system font by default.** Each bundled font is one variable TrueType file.
React Native Android reads asset fonts only as `fonts/<family>.ttf` for regular text and
`fonts/<family>_bold.ttf` for weights from 700. It does not set the variable weight axis. With these
files, body text would use the file's default instance (Manrope ExtraLight, Montserrat Thin,
Bricolage Grotesque ExtraBold) and headings would fall back to the system font. Heading weight and tracking still
apply on Android.

To use a theme font on Android, register static weights under your own family name. For example, use
an XML font family in `res/font` added with `ReactFontManager.getInstance().addCustomFont(...)`. Then
set `androidFamily`:

```tsx
const theme = {
  ...luminousTheme,
  typography: { ...luminousTheme.typography, androidFamily: 'manrope' }
}
```

With Expo, pass `lumenThemeFontSources` to `useFonts` or `Font.loadAsync`. It keys each bundled
font by the `fontFamily` the theme renders on iOS:

```tsx
import { useFonts } from 'expo-font'
import { LumenProvider } from '@santi020k/lumen-react-native'
import { lumenThemeFontSources } from '@santi020k/lumen-react-native/fonts'
import { luminousTheme } from '@santi020k/lumen-react-native/themes/luminous'

const fonts = lumenThemeFontSources(luminousTheme)

export function App() {
  const [loaded, error] = useFonts(fonts)

  // A failed registration falls back to system text instead of keeping the app blank.
  if (!loaded && !error) return null

  return (
    <LumenProvider definition={luminousTheme} fonts="bundled">
      <Root />
    </LumenProvider>
  )
}
```

`lumenThemeFonts` lists each bundled font with its `family`, `file`, variable `weights` range and
Metro asset `source`. Import `/fonts` only when you use these themes, because Metro bundles every
font that entry references.

In a bare iOS app, add the files from `node_modules/@santi020k/lumen-react-native/fonts/` to the
app target and list them under `UIAppFonts` in `Info.plist`. Their family names already match
`family`. The React Native CLI has no asset linking for dependency packages.

Start with `createLumenTheme(scheme, { preset: 'glass' })` or `<LumenProvider preset="glass">`. Theme options support custom numeric scales and semantic colors. See [appearance presets](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md) for the opaque material fallback.

### New themes and values in minor releases

A minor release can add theme modules under `@santi020k/lumen-react-native/themes/*`, and new
members to the `LumenControlShape`, `LumenThemeElevation`, `LumenThemeDensity` and
`LumenThemeFontId` unions. A check that covers every member, such as a `switch` that assigns the
remaining value to `never`, stops type-checking until you handle the new one. Give it a fallback
branch if it should keep compiling across minor upgrades.

### Retired Field, Clay, KinJar and the Studio preset

Lumen 6 removes the Field, Clay and KinJar themes, their `/themes/field`, `/themes/clay` and
`/themes/kinjar` entry points, and the color-only `studio` preset. The palette generator in
`@santi020k/lumen-core` replaces them. `lumenPaletteStarters` holds `field`, `clay`, `kinjar` and
`studio` entries, which are starting points based on the retired themes. Pass an entry's `seeds` to
`createLumenPalette(seeds)` for light and dark color tokens. Pass the result to `lumenPaletteToThemePack(name, palette)`,
then call `exportLumenThemePackNative(pack, 'react-native')` to write a theme source file for your
app.

- Field and Clay: generate a pack from the matching starter.
- KinJar: use `luminousTheme` for Manrope, pill actions and soft depth, with a palette pack
  generated from the `kinjar` starter.
- Studio: use `studioTheme` from `/themes/studio`. For a look closer to the Lumen 5 preset, keep the
  default preset and apply a pack generated from the `studio` starter instead.

## Data visualization

`LumenCalendarHeatmap`, `LumenFunnelChart`, and `LumenBoxPlot` extend the chart catalog.
Calendar heatmaps use inclusive UTC `YYYY-MM-DD` ranges (up to 3,660 days), preserve missing dates,
and size their cells to the measured width; week columns scroll horizontally only when cells would
fall below the minimum size. Month labels appear once per month in the optional `locale`, which
also sets the default weekday, date and value formats. Funnels preserve declared stage order and show supplied values;
they do not infer conversion percentages. Box plots accept ordered five-number summaries with
optional supplied outliers, which remain included in the numeric domain and readable disclosure.
Missing measurements use × marks; exact values remain available through the expandable data list.
Calendar cells shade from 15% to full first-series color across the value domain, and a
five-swatch legend shows the ramp in steps. Funnel stages cycle through the series palette.
Invalid input produces the invalid-data state before application formatters run. Pass translated
chart labels, date/value formatters, and box-plot statistic labels for localized output.

Heatmaps include labeled axes, a numeric color legend, and × markers for missing measurements.
`LumenHeatmap.data` accepts arrays of unknown decoded rows and validates the complete collection
before formatting categories. Malformed rows produce the empty state without calling application
formatters. Use `LumenHeatmapDatum` to author typed rows; `null` and non-finite numeric measurements
remain unavailable cells, while numeric coordinates must be finite.
Use a diverging color scale around a meaningful midpoint for signed data. The plot and expandable
list preserve zero and use the first measurement at each coordinate. See the
[native heatmap options](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#native-heatmaps) for domain and formatting APIs.

`LumenSparkline`, `LumenLineChart`, `LumenBarChart`, `LumenPieChart`, `LumenScatterChart`,
`LumenHeatmap`, `LumenRangeChart`, `LumenComboChart`, `LumenWaterfallChart`, and `LumenHistogram` use shared geometry and generated chart
tokens while rendering with `react-native-svg`. Data charts expose a concise image summary and an
expandable readable data list; selection remains controlled by the application. Line, bar, and combo charts render
category and value axes even when the readable list is hidden. Dense axes select labels without
removing data. Line, bar, scatter, range, and combo plots recompute geometry at the measured
container width, keeping the full dataset visible on phones and resizing with split views or
orientation changes. Axis text retains its size; chart data remains available in the disclosure.
Scatter and range charts draw the same gridlines, value axis and category or numeric x ticks.
Bar, pie, combo, scatter and range charts accept the optional `heading` and `description` that
the line chart uses. Charts with two or more series, and pie slices, add a compact swatch legend
below the plot; single-series charts show none. Line and combo lines mark each point with a small
surface-filled ring, later series use the web dash patterns, and areas fade from the series color
to transparent. Donut charts accept an optional `centerValue` and `centerLabel`. `LumenSparkline`
fills its container width by default and marks its last value. "View chart data" is a quiet
inline toggle under a hairline.

Default value labels use the device locale's grouping with at most two decimals, such as `1,200`
or `35.5`. Value axes follow the web charts. Automatic domains round outward to ticks on 1, 2, 2.5, or 5 × 10ⁿ
steps, and bar and combo axes include zero. Tick labels group thousands, and the whole axis switches
to compact notation such as `15K` or `1.2M` when labels grow long. A supplied `formatValue` still
formats every tick, and the readable data keeps exact values. Every tick draws a hairline gridline
and zero draws a stronger baseline. Bullet, lollipop, dumbbell and box-plot axes consume the same nice domains and tick steps
from the core engine. A supplied `domain` stays exact, including tick positions within its bounds.

```tsx
import { LumenBarChart, type LumenChartSeries } from '@santi020k/lumen-react-native'

const scores: readonly LumenChartSeries[] = [
  {
    id: 'scores',
    label: 'Score',
    data: [
      { x: 'ana', xLabel: 'Ana', y: -4 },
      { x: 'ben', xLabel: 'Ben', y: 8 }
    ]
  }
]

export function FinalScores() {
  return (
    <LumenBarChart
      label="Final scores"
      series={scores}
      formatValue={value => `${value} points`}
      labels={{ chartData: 'Score details' }}
    />
  )
}
```

Keep `x` as a stable category identity and use `xLabel` for a short axis label. An explicit
`formatCategory` supplies full detail text without replacing `xLabel` on the axis. `formatValue`
formats values and reserves space for the numeric axis. Pie data rows include markers matching
their slices and retain readable text, so color is not the only association. Set `showData={false}`
only when equivalent accessible values appear nearby; supply a factual `summary` when that helps
explain the comparison. Translate the `labels` support copy in the application.

See the shared [data-visualization guide](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md).

`LumenWaterfallChart` draws signed changes with explicit total resets and connectors. Invalid
steps reject the complete plot so later balances cannot become misleading. `LumenHistogram`
preserves supplied bin widths and gaps; use density for unequal widths. Data disclosures retain
start, end, plotted value, and original density-bin counts. Empty and invalid inputs have separate
localized messages. Expanded data stays scrollable within the card.

```tsx
<LumenWaterfallChart label="Revenue movement" data={[
  { id: 'opening', label: 'Opening', kind: 'total', value: 100 },
  { id: 'growth', label: 'Growth', value: 40 },
  { id: 'costs', label: 'Costs', value: -25 }
]} />
<LumenHistogram label="Response time" frequency="density" data={[
  { start: 0, end: 10, count: 5 }, { start: 10, end: 30, count: 10 }
]} />
```

### Summary charts

Import the nine summary charts from `@santi020k/lumen-react-native/summary-charts`. They use the
same models as the Astro components, draw with `react-native-svg` and read the theme's chart and
semantic colors.

```tsx
import {
  LumenColorScale,
  LumenDataLegend,
  LumenGaugeChart,
  LumenMetricComparisonCard,
  LumenProgressRing,
  LumenRadarChart,
  LumenSlopeChart,
  LumenTreemap,
  LumenWaffleChart
} from '@santi020k/lumen-react-native/summary-charts'
import { useLumenTheme } from '@santi020k/lumen-react-native'

const channels = [
  { label: 'Search', value: 48 },
  { label: 'Direct', value: 32 },
  { label: 'Referral', value: 20 }
]

export function TrafficSummary() {
  const theme = useLumenTheme()

  return (
    <>
      <LumenWaffleChart label="Visits per 100" data={channels} />
      <LumenTreemap label="Traffic sources" data={channels} />
      <LumenDataLegend label="Visits" data={channels} orientation="horizontal" />
      <LumenSlopeChart
        label="Weekly visits"
        data={[
          { label: 'Search', before: 38, after: 48 },
          { label: 'Direct', before: 42, after: null }
        ]}
      />
      <LumenRadarChart
        label="Review scores"
        max={5}
        data={[
          { label: 'Speed', value: 4 },
          { label: 'Quality', value: 5 },
          { label: 'Cost', value: 3 }
        ]}
      />
      <LumenColorScale
        label="Load"
        stops={[
          { label: 'Low', color: theme.colors.success },
          { label: 'High', color: theme.colors.danger }
        ]}
      />
      <LumenGaugeChart label="Storage used" value={64} />
      <LumenProgressRing label="Completed" value={18} max={24} />
      <LumenMetricComparisonCard label="Reviews" value={18} previous={14} previousLabel="Last week" better="higher" />
    </>
  )
}
```

- `LumenWaffleChart` gives each part whole cells out of 100. A `total` above the sum leaves unfilled
  cells and adds a `remainderLabel` entry. `LumenTreemap` sizes tiles by positive value and numbers
  them to a list with each exact value and share.
- `LumenSlopeChart` puts both columns on one domain. Pass `null` for a missing endpoint; it shows
  `labels.notAvailable` and draws no line. A `domain` that would clip a value is invalid.
- `LumenRadarChart` needs three or more finite values. It clamps the plot to the range from zero to
  `max` (default 100), and the numbered list keeps the exact values.
- `LumenDataLegend` accepts numbers, strings and missing values. `LumenColorScale` spaces two or
  more stops evenly. Its colors are native color strings, not CSS variables.
- `LumenGaugeChart` and `LumenProgressRing` default to 0–100, clamp the value and announce it as a
  progress bar. Pass `formatValue` for a reading in the original units. Invalid ranges announce
  `unavailableLabel`.
- `LumenMetricComparisonCard` renders a `LumenStat` with the signed difference from `previous`.
  Set `better` to `higher` or `lower` to color the difference. A zero difference shows `unchangedLabel` without a direction arrow.
- Waffle and slope charts show translated `labels.empty` and `labels.invalidData` states. Radar,
  treemap and color scale charts take `emptyLabel`.

## Consumer composition recipes

See [consumer UI recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md) for static React icons, responsive
record tables, keyboard-aware native sheets, whole-unit amount fields, adaptive editors, and
asynchronous action states. Each recipe identifies the public primitives and the behavior that
remains owned by the application. For long native row titles, status badges, and separate trailing
actions, use the [dense identity row pattern](https://github.com/santi020k/lumen/blob/main/docs/native-patterns.md#pattern-dense-identity-row).
`LumenListRow` and `LumenSectionHeader` allow text to shrink and constrain trailing content; keep
unrelated actions independently named instead of making their parent row another button.

### Phone presentation in v4

`LumenPhoneInput` uses Lumen flag artwork and a continuous control frame, and accepts `readOnly`
in addition to `enabled`. Read-only fields also lock country selection. `LumenCountryFlag` and
`LumenPhoneNumberView` expose the same artwork and normalized read-only phone presentation.
Country names and calling codes remain the accessible selector label. The flag source and license
are documented in [flags/README.md](https://github.com/santi020k/lumen/blob/main/flags/README.md); no external flag request is made.

## Small foundation imports

For screens using only text, surfaces, buttons, fields, badges, dividers, and spinners, use the
optional foundations entrypoint. It shares the root implementation and theme context while avoiding
the root catalog and chart imports. Mixing entrypoints uses the same provider.

```tsx
import { LumenButton, LumenProvider } from '@santi020k/lumen-react-native/foundations'

;<LumenProvider>
  <LumenButton>Continue</LumenButton>
</LumenProvider>
```

Native adapters consume focused core entrypoints, and the root entry imports neither the icon
catalog nor phone code.

Run `pnpm run measure:react-native-imports` from the repository to compare production Hermes
bytecode for a platform baseline, root button, root icon, foundation button, named icons from
`/icons`, and matching four-icon navigation fixtures using root or static graphics imports. Build
time is a local build measurement; it does not establish native startup latency or scrolling
performance.

### Static graphic imports

For app-owned SVG components, import `LumenIcon` and `LumenIconButton` from
`@santi020k/lumen-react-native/graphics`. This entrypoint shares the root rendering, theme,
touch-target, and accessibility behavior. Its `icon` prop is required, as at the root. Graphic
components accept `LumenIconGraphicProps` (`color`, `size`, and `strokeWidth`). Do not import the
`/icons` catalog to construct a static graphic, since that restores its eager import cost.

```tsx
import { LumenIcon, LumenProvider } from '@santi020k/lumen-react-native/graphics'
import { SearchGraphic } from './SearchGraphic'

;<LumenProvider>
  <LumenIcon icon={SearchGraphic} label="Search records" />
</LumenProvider>
```

### Canonical per-icon imports

Use `@santi020k/lumen-react-native/icons/<name>` for canonical artwork without loading the full
named catalog. Each module exports one graphic. Pass it to any icon prop:

```tsx
import { LumenIcon, LumenProvider } from '@santi020k/lumen-react-native'
import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search'

;<LumenProvider>
  <LumenIcon icon={LumenSearchIconGraphic} label="Search records" />
</LumenProvider>
```

Icon paths use the catalog name; replace the brand namespace colon with a hyphen:
`brand:github` becomes `icons/brand-github`, exporting `LumenBrandGithubIconGraphic`.
For icons chosen at runtime, such as names stored in settings, `@santi020k/lumen-react-native/icons`
exports `LumenIcon` and `LumenIconButton` that take a `name`, with `lumenIcons`, `lumenIconNames`,
`getLumenIconGraphic` and the `LumenIconName` type. That entry bundles the whole 2,782-icon catalog,
so import it only on screens that need it:

```tsx
import { LumenIcon, type LumenIconName } from '@santi020k/lumen-react-native/icons'

const SavedShortcut = ({ icon, label }: { icon: LumenIconName; label: string }) => (
  <LumenIcon label={label} name={icon} />
)
```

The generator emits both representations from the same artwork and rendering function; the
catalog keeps its compact single-module layout to avoid thousands of module records in Hermes
bundles.
Labels, decorative treatment, themes and touch targets remain the responsibility of `LumenIcon`
and `LumenIconButton`. The same `react-native-svg` peer is required.

## Advanced native inputs

`LumenNumberField`, `LumenAutocomplete`, `LumenPasswordField`, `LumenInputOTP` and
`LumenImageComparison` are root exports. Image comparison percentage labels fall back to English formatting when a locale is malformed. `LumenTimeField` and `LumenTimeSelection` live in
`@santi020k/lumen-react-native/datetime`, alongside the optional native picker integration. Time display falls back to English for malformed
locale tags while preserving the requested 12-hour or 24-hour format. On iOS and web, changing the
controlled value or time bounds dismisses an open sheet and resets its draft; reopen to edit the
updated value. Android validates an open native picker against the latest bounds and callback.
Only one Android time picker opens at a time. Unmounting or making its owner disabled or read-only
dismisses it; another time field can open after dismissal settles. Callbacks from a previous picker
cannot update a reopened field.

```tsx
;<LumenNumberField
  label="Cantidad"
  value={quantityDraft}
  onValueChange={setQuantityDraft}
  locale="es-CO"
  min="0"
  max="100"
  step="0.1"
  incrementLabel="Aumentar valor"
  decrementLabel="Disminuir valor"
  invalidNumberLabel="Ingresa un número válido"
  outOfRangeLabel="Ingresa un número entre 0 y 100"
/>
```

Number values remain raw localized strings, including unfinished drafts. Bounds and steps use
complete ASCII decimal strings and exact arithmetic, with a 128-character limit. Units, currencies,
required validation, persistence and submission parsing remain application-owned. Password visibility
toggles with an eye icon button inside the field, is transient and resets on blur or disabled/read-only state. OTP uses one editor with native code
hints, normalizes pasted decimal digits and emits `onComplete` only for a changed full code; it never
verifies or submits the value. Autofill hints require provider testing in the consuming app.

Autocomplete takes `query`, `onQueryChange`, `options`, `onValueChange` and an optional selected
`value`. Applications filter results, clear stale selection, cancel requests and supply `loading`
or `resultsErrorMessage` plus `onRetry`. Selection sends the option label before its value. Supply
localized loading, empty, retry and dismissal labels. Results are bounded in height; applications
should limit suggestions to a useful small set. Disabling or making the field read-only dismisses
results without reopening them after re-enabling.

Time selection uses `{ hour, minute }`, inclusive same-day bounds, and explicit cancellation.
Pass `safeAreaInsets` from the existing application provider. Android uses the system picker;
other hosts use the native picker inside LumenSheet. Image comparison takes native `before` and
`after` sources and a controlled `value` from zero to one for the visible after fraction. Its named
slider provides touch, keyboard and screen-reader adjustment; supply localized image labels and
`locale` for its percentage.

See the [shared advanced contracts](https://github.com/santi020k/lumen/blob/main/docs/native-components.md#shared-v4-advanced-controls)
and the [native form-error recipe](https://github.com/santi020k/lumen/blob/main/docs/native-patterns.md#pattern-form-submission-errors).

### Actual-versus-target charts

`LumenBulletChart` compares a nullable actual `value` with a finite `target` and optional
labeled `ranges`. A strong actual bar, target marker, readable value labels, and expandable exact
data work together. Domains include zero and all measurements; invalid inputs fail closed.
Null values stay distinct from zero. See the [chart guide](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#actual-values-and-targets)
for the input, localization, and domain contracts.

### React Native 0.88 live iOS text resizing

This renderer version can retain stale text geometry after a live system Text Size change.
The Lumen playground applies the exact-version source patch in
`patches/react-native@0.88.2.patch` and builds iOS React Native from source. See
[the playground instructions](https://github.com/santi020k/lumen/blob/main/apps/playground-react-native/README.md#live-ios-text-resizing)
for the patch, rebuild requirements, and mounted-draft regression check. Installing Lumen alone
does not change the host application's native renderer. Native font scaling remains enabled.

### Rankings and paired comparisons

Use `LollipopChart` for zero-based rankings and `DumbbellChart` for paired measurements (native
`LumenLollipopChart` and `LumenDumbbellChart`). Supply ordered comparison data with `id`, `label`,
nullable `value`, optional nullable `reference`, and optional `tone`. Both charts preserve missing
values and expose exact data. See the [shared visualization contract](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#rankings-and-paired-comparisons).

`LumenRangeSlider` provides a controlled numeric interval with independently named endpoints,
localized value formatting, and disabled/read-only protection. See the
[native range-filter contract](https://github.com/santi020k/lumen/blob/main/docs/native-components.md#native-range-filters) for each
adapter's binding and step conventions.

## Multiple selection

`LumenMultiSelect` accepts a controlled `ReadonlySet<string>` and reuses `LumenAutocompleteOption`.
`onValuesChange` receives a fresh `Set<string>`, so ordinary `useState(new Set<string>())` setters
work without casts and the input set remains untouched. Pass `safeAreaInsets` from the application
safe-area provider to keep modal actions clear of system indicators.
The application supplies filtered options and owns query, requests, cancellation and persistence.
Selection is immediate; closing does not revert it. Selected values appear as chips with an `x`
remove action. Missing selected options retain their raw value and can be removed. Disabled options cannot be changed while present. Loading or search failure
hides stale results; validation uses `errorMessage`, search failure uses `resultsErrorMessage` and
`onRetry`. Read-only and disabled states close the sheet. Localize all action and result labels,
`selectionLabel(count)` and `removeLabel(label)`.

```tsx
;<LumenMultiSelect
  label="Teams"
  options={matchingTeams}
  values={teams}
  onValuesChange={setTeams}
  query={query}
  onQueryChange={setQuery}
  loading={searching}
/>
```

## Rating

`LumenRating` renders controlled whole-star selection. Zero means unrated; the
maximum is clamped to 1 through 100. Out-of-range display values are clamped without
rewriting host state. Disabled and read-only controls cannot emit edits. Supply
`formatOption` to localize accessible option names (the neutral default is `3 / 5`).
The host owns persistence and may reset the controlled value to zero.

## Progress, history and location

Use `<LumenProgress value={62.5} segments={8} />` and `<LumenAvatar fallback="LU" rounded />`
for a segmented task bar and a rounded-square identity. The track accepts 1 to 24 cells.
A fractional value fills part of a cell while assistive technology gets the exact target.
Existing calls keep the continuous bar and circular avatar. Both image and initials use the same crop.

`LumenStepper` presents controlled complete/current/upcoming steps, stable IDs,
descriptions and localized state labels. Vertical is the native default; horizontal
layout scrolls. `LumenTimeline` and `LumenTimelineItem` retain host content and
actions with optional decorative markers. `LumenBreadcrumb` reports ancestor IDs
through `onNavigate`; current and disabled locations cannot navigate. Malformed decoded breadcrumb
entries hide navigation while preserving the labeled container. The host
owns routing, event ordering and workflow updates. See the
[native component contracts](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) for platform parameters.

## Tables

`LumenTable` renders stable, labelled records using host-formatted cells in one framed
container, with a horizontal table layout available. Set a column's `align` to `'end'` to
right-align numeric values with tabular digits; columns default to `'start'`. `LumenDataTable`
adds controlled sorting through inline header buttons and row selection. Manual sorting preserves server order by default; explicit client
sorting is stable and keeps missing values last. Selections retain filtered IDs;
visible bulk actions skip disabled rows. Loading/error states hide stale controls.
Controlled selections require a native Set of string IDs; malformed restored selections render
`invalidLabel` before interactive controls are constructed.
Supply localized labels and `formatSort`; the host owns requests and persistence.
See the [native contracts](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) for parameter names
and typed cell/column/row examples.

## Tree

`LumenTree` supports controlled expansion and selection with stable IDs,
inherited disabled branches and localized status/disclosure labels. Its iterative
`LumenTreeModel` rejects invalid graphs without changing application state. Controlled expansion
requires a native Set of string IDs; malformed decoded expansion uses the existing invalid state.
Malformed tour anchor collections are treated as unavailable targets.
See the [native Tree contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tree.md).

## QRCode and Cascader

`LumenQRCode` generates accessible offline QR values with explicit capacity errors,
quiet zones and scanner-safe contrast. See the [QRCode contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/qrcode.md).
The Android adapter uses the Apache-2.0 ZXing core encoder; SwiftUI uses Core Image
and React Native reuses the web catalog's uqr engine. No runtime request is needed.

Set `shape` to `square`, `rounded`, `dots`, `fluid`, `bars` or `leaf`. Position markers match the
shape unless you choose `corners` (`square`, `rounded`, `circle` or `leaf`). Use hex colors for
`color`, `background`, `cornerColor` and `gradientColor`. A second color enables a linear gradient.
Set `gradient="radial"` for a blend from the center. A `logo` accepts a local image, a URL or a
React element. It raises error correction to H. Use a local asset for offline use and check the
finished code with a scanner at its intended size.

```tsx
;<LumenQRCode
  label="Project link"
  value={url}
  shape="rounded"
  color="#1d4ed8"
  gradientColor="#4c1d95"
  corners="circle"
  logo={projectIcon}
  logoSize={0.16}
/>
```

`LumenCascader` opens its drill-down panel from a field-style trigger and closes it after a leaf
selection. It treats malformed decoded paths as unavailable selections, browses validated tree branches and emits controlled leaf paths,
with localized navigation and safe loading/error states. See the
[Cascader contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/cascader.md).

### Calendar, Agenda and Kanban

The public `LumenCalendar` and `LumenAgenda` provide controlled civil-date selection
and chronological event presentation. Malformed decoded Agenda collections, event fields
or timing values return an invalid dataset without rendering groups. `LumenKanbanBoard` and `LumenKanbanColumn`
provide stable card identities, native dragging and localized accessible moves.
Hosts retain dataset and persistence ownership. See the native contracts for
[Calendar](https://github.com/santi020k/lumen/blob/main/docs/native-parity/calendar.md), [Agenda](https://github.com/santi020k/lumen/blob/main/docs/native-parity/agenda.md),
[KanbanBoard](https://github.com/santi020k/lumen/blob/main/docs/native-parity/kanban-board.md), and
[KanbanColumn](https://github.com/santi020k/lumen/blob/main/docs/native-parity/kanban-column.md).

`LumenSchedule` adds a controlled day/week time grid using Agenda events, overlap
lanes and accessible host move requests. See the [Schedule contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/schedule.md)
for bounded ranges, wall-clock conversion ownership and adapter APIs.

`LumenColorPicker` provides validated controlled color text, HSV channels and an
optional named palette/alpha. Invalid drafts stay local. See the
[ColorPicker contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/color-picker.md) for supported strings
and latent hue behavior at black, grayscale and zero alpha.

`LumenTreeSelect` selects a stable ID through a hierarchical disclosure panel.
`LumenTransfer` controls source/target membership and staged checks with atomic moves.
Both retain unknown host values and disabled records. See the
[TreeSelect](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tree-select.md) and [Transfer](https://github.com/santi020k/lumen/blob/main/docs/native-parity/transfer.md)
contracts for localization, state guards and adapter APIs.

`LumenCarousel` provides controlled native slide paging and localized navigation. Pass `locale="es"` for Spanish carousel labels and TreeSelect expansion states.
Malformed decoded slide collections, IDs or labels resolve to the existing invalid state before
identity and keyboard state derivation. Decoded tree, table, command, transfer, kanban, tour, stepper
and mentions collections are validated before models, hooks or renderers access their fields.
Non-string QR values use the encoding-error state instead of rendering untrusted values.
Command queries must be strings and calendar weekday labels must contain exactly seven strings.
Malformed optional color swatches are ignored without disabling the editable color field.
`LumenTooltip` provides contextual help with native dismissal and named anchors.
See the [Carousel](https://github.com/santi020k/lumen/blob/main/docs/native-parity/carousel.md) and
[Tooltip](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tooltip.md) contracts for adapter-specific state APIs.

`LumenCommand` scrolls the highlighted command into view and announces a changed count and
selection together. Use `formatCount` and `formatActive` to localize those messages.
`LumenTreeGrid` presents controlled hierarchical records with labeled native cells.
See the [Command](https://github.com/santi020k/lumen/blob/main/docs/native-parity/command.md) and
[TreeGrid](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tree-grid.md) contracts for state, localization and cell guards.

`LumenTour` provides controlled native guidance around host-measured targets.
See the [Tour contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tour.md) for coordinate ownership,
missing-target recovery and accessible dismissal.

`LumenMentions` provides controlled multiline text and UTF-16 selection with literal
suggestions. See the [Mentions contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/mentions.md)
for composition, token boundaries and platform availability.

See the [Rating](https://github.com/santi020k/lumen/blob/main/docs/native-parity/rating.md), [Table](https://github.com/santi020k/lumen/blob/main/docs/native-parity/table.md),
[DataTable](https://github.com/santi020k/lumen/blob/main/docs/native-parity/data-table.md), [Breadcrumb](https://github.com/santi020k/lumen/blob/main/docs/native-parity/breadcrumb.md),
[Stepper](https://github.com/santi020k/lumen/blob/main/docs/native-parity/stepper.md), and [Timeline](https://github.com/santi020k/lumen/blob/main/docs/native-parity/timeline.md)
contracts for controlled state, localization, native composition and verification. Timeline items
accept `isLast` to omit the final connector; application content and ordering remain host-owned.

## AI chat surfaces

`LumenMessage`, `LumenStreamMessage`, `LumenPromptComposer`, `LumenReasoning`, `LumenMessageActions`,
`LumenPromptSuggestions`, `LumenToolActivity`, `LumenApprovalCard`, and `LumenSourceCitation` follow the web
`ai-surfaces` contract in `@santi020k/lumen-core`. The application owns the model, the conversation, the
clipboard, and every decision; the components render state and request work.

```tsx
import * as Clipboard from 'expo-clipboard'
import {
  LumenMessageActions,
  LumenSourceCitation,
  LumenStreamMessage,
  type LumenStreamStatus
} from '@santi020k/lumen-react-native'

export function Reply({ id, status, text }: { id: string; status: LumenStreamStatus; text: string }) {
  return (
    <LumenStreamMessage
      actions={
        <LumenMessageActions copyValue={text} messageId={id} onCopy={({ value }) => Clipboard.setStringAsync(value)} />
      }
      sources={<LumenSourceCitation href="https://lumen.santi020k.com/docs" label="Lumen docs" />}
      status={status}
      statusLabel={status === 'streaming' ? 'Writing…' : 'Done'}
    >
      {text}
    </LumenStreamMessage>
  )
}
```

- `LumenPromptComposer` is controlled through `value` and `onValueChange`. Send turns off while `disabled`,
  while `pending`, for blank text, and past `maxLength` (4000 by default); `onSubmit` receives the trimmed
  prompt, and the host clears `value`. Stop shows only while `pending`. With `submitOnEnter`, the web submits on
  Enter and keeps Shift+Enter for a newline; iOS and Android use the native multiline submit behavior, so their
  Return key submits.
- `LumenReasoning` opens while `status` is `streaming` and closes once when it ends (`collapseOnComplete`). After
  the person toggles it, status changes never move it again. Pass `open` and `onOpenChange` to control it.
- `LumenMessageActions` shows copy only with `onCopy`, because React Native has no clipboard; `expo-clipboard` is
  the usual choice. Return or resolve `false`, or throw, to show the error state for two seconds. Retry and the
  rating pair turn off while `disabled` or without a `messageId`, and pressing the current rating clears it.
- `LumenSourceCitation` opens only absolute `http` and `https` URLs without credentials, through
  `Linking.openURL` or your `onOpen`. Anything else renders an inert chip without a link role.
- Status labels on `LumenStreamMessage`, `LumenToolActivity`, and `LumenApprovalCard` are announced politely when
  they change, never on first render, including while a tool activity is collapsed. Streamed and reasoning content
  is never a live region, and every animation holds still when the system reduces motion.
- The rating pair are toggle buttons: `togglebutton` with a `checked` state on iOS and Android, and `aria-pressed` on
  the web.

## Studio media workspace

Compose MediaViewport, MediaThumbnail, MediaFilmstrip and ImageComparison modes with the
[Studio media workspace recipes](https://github.com/santi020k/lumen/blob/main/docs/studio-media-workspaces.md). Applications retain
media loading, selection, adjustment algorithms, processing, export and persistence.

## Maintainer checks

Maintainers can verify the exact packed package contents, peer installation, and strict external
TypeScript consumption from the repository root with `pnpm run check:react-native-package`.
Release canaries additionally generate clean Expo native projects from that tarball and require
real debug binaries with `pnpm run check:react-native-native-package:android` and
`pnpm run check:react-native-native-package:ios`. The iOS command requires CocoaPods.
After publication, repeat the native proof against the exact npm artifact with
`pnpm run check:react-native-native-release:android -- --version <version>` and
`pnpm run check:react-native-native-release:ios -- --version <version>`.

## Resources

| Guide                                                                                                       | What you will find                                    |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| [Native component reference](https://github.com/santi020k/lumen/blob/main/docs/native-components.md)        | Component coverage and native API responsibilities.   |
| [Native compatibility](https://github.com/santi020k/lumen/blob/main/docs/native-compatibility.md)           | Supported operating systems, peers, and toolchains.   |
| [Device validation evidence](https://github.com/santi020k/lumen/blob/main/docs/native-device-validation.md) | Physical-device checks and outstanding qualification. |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)                                | Setup, checks, and contribution workflow.             |
| [Release history](https://github.com/santi020k/lumen/releases)                                              | Published releases and version notes.                 |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.

## Lumen Classic

Import `classicTheme` from `@santi020k/lumen-react-native/themes/classic` and pass it as
`definition` to `LumenThemeScope`. Register `lumenThemeFontSources(classicTheme)` through
the optional `/fonts` entrypoint and pass `fonts="bundled"` to the provider before rendering
Montserrat on iOS. Android keeps its
system fallback unless static weights are registered using `androidFamily` as described above.
Classic restores warm neutrals, teal actions, and 6/10/12px radii. Native charts use teal
series 1 and the existing named-theme scale mapping; sequential middle/high values are not
an exact copy of historical web gradients. Status contrast safety is retained: the historical
light warning is slightly darkened to meet AA text contrast on Classic surfaces.

## Optional native v6 details

Existing calls keep their controls and layout. Add a localized `trend` to `LumenStat`,
`closeLabel` to `LumenSheet`, `LumenAdaptiveModal` or `LumenAlertDialog`, a `now` marker to
`LumenSchedule`, and `meta` text to `LumenKanbanCard` when those details are available.
`LumenSettingsGroup` frames adjacent rows with hairline separators inset to their text. Menu actions
accept `separatorBefore`; the first action never receives a leading separator.

Other optional details match the web treatments:

- `LumenBadge` accepts `variant="soft"` (the default), `"solid"` or `"outline"`, like web's default
  and outline badges.
- `LumenCheckbox` accepts `indeterminate` for a mixed state. It announces `mixed` and requests
  `true` when pressed.
- `LumenAlert` shows a leading status icon for its variant. Pass `icon` to replace it or
  `icon={false}` to hide it.
- `LumenBreadcrumb` collapses middle locations into a "…" button when space is short, so the current
  location is never clipped mid-word. `overflowLabel` names that button.
- `LumenCalendar` titles the month in the optional `locale`, such as "July 2026".
- `LumenAgenda` and `LumenSchedule` localize their default day headings with `locale`;
  `formatDay` still overrides that formatting.
- `LumenTreeGrid` renders a framed table with a hierarchy column and horizontal scrolling when
  required. Set `treeColumnLabel` for its header and `badgeTone` for status cells, or supply
  `renderCell` for custom content.
- `LumenKanbanCard` accepts a `tag`, shown as a badge under the card title.
- `LumenMediaThumbnail` overlays a brand check when selected and an order chip, keeps a one-line
  caption, and replaces a failed image with a placeholder.
- `LumenShareButton` is an outline action with a leading share icon.

```tsx
<LumenBadge tone="success" variant="solid">Live</LumenBadge>
<LumenCheckbox checked={false} indeterminate label="All platforms" onCheckedChange={selectAll} />
<LumenPieChart label="Issue status" heading="Issue status" centerValue="100" centerLabel="Issues" series={issues} />
```

```tsx
<LumenStat label="Revenue" value="$1,240" trend={{ label: 'Up 12%', direction: 'up', tone: 'success' }} />
<LumenSheet visible={open} onDismiss={close} title="Settings" closeLabel="Close settings">
  <LumenSettingsGroup>
    <LumenSettingsRow title="Notifications" control={notificationControl} />
    <LumenSettingsRow title="Language" control={languageControl} />
  </LumenSettingsGroup>
</LumenSheet>
<LumenSchedule
  label="Today"
  selectedDay={day}
  onSelectedDayChange={setDay}
  events={events}
  now={{ day, minute: 630, label: 'Now, 10:30' }}
/>
```

Trend tones are `neutral` (default), `success`, `warning`, and `danger`; the arrow direction is
independent of tone. Include the direction in the localized label when it conveys meaning.
The clock marker is controlled: update `now` from your application clock and local calendar;
omit it to hide it. Invalid, out-of-range, and other-day markers are hidden. Card metadata is
localized content, retained when a card moves; a custom `renderCard` owns its own metadata.
The visible Kanban move buttons remain available. Sheet close buttons respect `dismissible`
and an adaptive modal's pending confirmation state.

The Classic and Studio named themes set `flatCards`, which keeps full card borders without card
shadows. Other surfaces, controls and overlays retain their own depth treatments.

### Countdown and elapsed time

`LumenTimer` reuses the web Timer's date parsing, formatting and rounding. Pass a stable `to`
instant for a countdown, or `mode="elapsed"` and `from` for elapsed time. Instants accept a
`Date`, epoch milliseconds or an ISO date-time with an explicit offset. Invalid input shows
`--:--`; elapsed time before its start clamps to zero.

```tsx
;<LumenTimer label="Time remaining" to={deadline} announce="minute" completeLabel="Finished" onComplete={finish} />
```

Ticks pause while the app is inactive and refresh immediately on return. `onComplete` fires once
for a running countdown, including one that expires in the background; initially expired timers
stay silent. Changing the target starts a new timer. `announce` is `off` by default, `complete`
for completion only, or `minute` for minute changes and completion. Digits never announce each
second, and updates use no animation. `format="units"`, `units` and `locale` match the web Timer.
The callback is UI feedback, not a guaranteed background alarm or task scheduler.

### Segmented gauges and detailed board moves

`LumenGauge` accepts `segments={5}` for a quota ring. Integer counts from 2 through 24 match web
Meter; invalid counts retain the continuous ring. Gaps do not round partial values. Keep a localized
`valueLabel`, such as "3 of 5 seats", for the single accessible measurement.

`LumenKanbanBoard` and `LumenKanbanColumn` accept `onMove(detail)` in addition to their existing
controlled-state callbacks. `LumenKanbanMoveDetail` is the core shape web Kanban reports:
`itemId`, `fromColumn`, `toColumn`, an optional `beforeId` naming the card the moved card lands
before (left out when it lands last), and `input`, `pointer` for a drag and `keyboard` for the move
buttons.
The detail callback follows the state callback for valid drag or accessible-control requests;
no-op, disabled, read-only or capacity-blocked requests emit nothing. The host still owns persistence
and confirmation: a move request is not evidence that saving succeeded.

## Everyday controls and information

Use unique `value` identifiers within each accordion, toggle group, checkbox group, radio card group,
and tag group. Duplicate identifiers throw a descriptive error instead of creating ambiguous controls.

The native catalog includes `LumenAccordion`, `LumenPopover`, `LumenToggleButton`,
`LumenToggleGroup`, `LumenCheckboxGroup`, `LumenCheckboxCard`, `LumenRadioCardGroup`,
`LumenTagGroup`, `LumenDescriptions`, `LumenStatusDot`, and `LumenTimer`.

```tsx
const [channels, setChannels] = useState(['email'])
const [formats, setFormats] = useState<string[]>([])

<LumenCheckboxGroup
  label="Notifications"
  options={[{ value: 'email', label: 'Email' }, { value: 'push', label: 'Push' }]}
  value={channels}
  onValueChange={setChannels}
/>
<LumenToggleGroup
  label="Formatting"
  items={[{ value: 'bold', label: 'Bold' }, { value: 'italic', label: 'Italic' }]}
  value={formats}
  onValueChange={setFormats}
/>
<LumenAccordion
  type="single"
  variant="flush"
  items={[{ value: 'delivery', title: 'Delivery' }]}
  renderContent={() => 'Orders arrive within three business days.'}
/>
<LumenDescriptions items={[{ label: 'Order', value: '#1042' }]} />
<LumenStatusDot tone="success" label="Connected" />
<LumenTimer label="Time remaining" to={deadline} units={['minutes', 'seconds']} announce="complete" />
```

Accordion and toggle controls accept controlled state or `defaultValue` / `defaultPressed` for
local state. A toggle group contains independent choices; use `LumenSegmentedControl` for one
choice. Toggle groups retain the platform's normal sequential keyboard focus order. Radio cards
support arrow keys, Home, End, and Space on React Native Web, skipping disabled options. A checkbox
card is one control: keep its optional `addon` non-interactive. Checkbox groups and radio card groups
use host-owned selection; `required` describes the checkbox group's requirement and the host provides
its validation message.

`LumenTagGroup` requests removal through `onRemove(value)`; the host removes the tag from `tags`.
After the update, focus moves to the next surviving removable enabled tag, then a previous tag, or
the group when no previous eligible removal control survives.
Without `onRemove`, tags have no remove control. `LumenDescriptions` clamps columns to a positive
integer; its cells announce the term before the value. Each description uses `id ?? label` as its
stable identity. Keep those identities unique; provide an `id` when labels repeat or can change.
Duplicate identities throw a descriptive error. Reordering items with stable identities preserves
their child state. Status dots inherit surrounding content color
by default, remain decorative without a non-empty label, and stop pulsing under reduced motion.

`LumenPopover` takes `open`, `onOpenChange`, `label`, non-interactive `trigger` content, and panel
children. Lumen supplies the trigger button and expanded state. Its panel flips above or below the
anchor, follows RTL start/end alignment, and scrolls when the window cannot contain its content.
React Native presents the anchored panel in a native `Modal`: background interaction and accessibility
follow the platform's modal behavior while it is open. The panel stays in its declaration-site React
tree, so form, application, local Lumen theme, and inherited content contexts remain available without
another provider or context bridge. Outside press, Escape, and Android Back request dismissal.
Provide `initialFocusRef` for the first panel control; otherwise focus enters a named panel header.
Focus returns to the trigger on close. Reduced motion disables its entrance animation.

## Dots

Use `LumenDotVeil` to hide a spoiler or answer until the reader taps the dots or the toggle.
The toggle stays available to screen readers and keyboards. Set `defaultOpen` for the initial state
or control it with `open` and `onOpenChange`. For translated actions pass
`labels={{ show: 'Mostrar {label}', hide: 'Ocultar {label}' }}`. Native views unmount the
covered children after measurement. Keep any draft state in the parent. For a sensitive value
that must load only on request, use `LumenSecretValue`.

```tsx
;<LumenDotVeil label="the answer">
  <LumenText>Jupiter</LumenText>
</LumenDotVeil>
```

The other dot components share a lattice. Loose dots mean pending and settled dots mean done.

```tsx
import { LumenDotField, LumenDotShape, LumenDotStatus, LumenDotSurface } from '@santi020k/lumen-react-native'

<LumenDotField>
  <LumenText variant="title">No projects yet</LumenText>
</LumenDotField>

<LumenDotSurface label={isSaving ? 'Adding card' : 'Card added'} status={isSaving ? 'pending' : 'ready'}>
  <PaymentCard />
</LumenDotSurface>

<LumenDotStatus label="Saving" status="pending" />

<LumenDotShape count={online} label={`${online} people online`} text={String(online)} />
<LumenDotShape label="Favorite" path="M12 2 15 9h7l-6 4 2 8-6-4-6 4 2-8-6-4h7Z" />
```

- `LumenDotField` puts a slow wave of dots behind its content and fades them out around it. A tap sends
  a ripple; taps and scrolling still reach the content. Without children it is a plain background.
- `LumenDotSurface` takes its size from its content. While it is `pending` or in `error` the content
  can't be seen, pressed or reached by a screen reader. Set `cornerRadius` when the content doesn't use
  the large theme radius. On Android a hardware keyboard can still focus a control inside hidden
  content, so also disable the controls until the surface is ready.
- `LumenDotStatus` is a loader whose dots become a check or a cross. Without a `label` it is
  decorative. Use `tone="inherit"` and `size="sm"` inside a button.
- `LumenDotShape` draws one line of text, or one vector `path`, in dots. A new value sends the same dots
  to the new shape. Until the outline can be read, and on React Native Web, the plain text or path shows.

A changed `label` is announced politely. The native animation driver runs the loops, which stop off
screen, in the background and with reduced motion, where each component shows one still frame. The
drawings of one field, surface or shape hold at most 24 MB of bitmaps: a field of 390 by 320 points
holds 16 MB on a screen with three pixels a point, and each ripple adds 3 MB while it runs.

## Card stacks, rewards and rankings

`LumenSwipeCardStack` puts the first item on top and previews up to two more. Give each
item a unique stable ID and keep preview content non-interactive. Dragging, buttons and
accessibility actions share one choice. Remove the item in `onSwipe`, which runs after
the exit animation or immediately with reduced motion.

```tsx
;<LumenSwipeCardStack
  items={projects.map(project => ({
    id: project.id,
    content: <LumenText>{project.title}</LumenText>
  }))}
  startAction={{ label: 'Skip' }}
  endAction={{ label: 'Save' }}
  onSwipe={(id, direction) => {
    review(id, direction)
    setProjects(current => current.filter(project => project.id !== id))
  }}
  empty={<LumenText>All caught up</LumenText>}
/>
```

Set `selectionMotion="pop"` with `variant="tile"` on `LumenCheckboxCard` or
`LumenRadioCardGroup` for a short pulse when a tile becomes selected. Initially checked,
disabled and reduced-motion tiles stay still. The animated wrapper handles horizontal
radio sizing. For standalone checkbox tiles, put outer layout styles on a parent.

`LumenRewardReveal` takes its unlock state from the app. Keep the trigger outside so
focus stays on the button. Opening shakes the cover, lifts the reward and optionally
launches confetti. Closing cancels the animation. Initially open rewards and reduced
motion go straight to the final state.

```tsx
<LumenButton onPress={() => setUnlocked(true)}>Open reward</LumenButton>
<LumenRewardReveal
  revealed={unlocked}
  cover={<LumenText>Sealed</LumenText>}
  announcement="You earned a gold medal"
  confetti
>
  <LumenText variant="title">Gold medal</LumenText>
</LumenRewardReveal>
```

`LumenLeaderboard` shows a short list in the supplied order. Sort and break ties in
the app. Keep IDs stable when scores or positions change. Rows move by their measured
heights and jump to their new positions with reduced motion. Each entry accepts a
decorative `leading` element and a localized `accessibilityLabel` for the full result.

```tsx
;<LumenLeaderboard
  label="Final standings"
  entries={[
    { id: 'sol', label: 'Sol', score: '32 points' },
    { id: 'ana', label: 'Ana', score: '27 points' }
  ]}
/>
```

## Workflow components

`LumenSwipeCard` offers two choices through a swipe, visible buttons or accessibility actions.
The start edge follows reading direction. Use a new key for the next item because each card
commits only once. Use `disabled` to lock every action.

```tsx
;<LumenSwipeCard
  key={project.id}
  startAction={{ label: 'Skip' }}
  endAction={{ label: 'Save', announcement: 'Project saved' }}
  onSwipe={direction => review(project.id, direction)}
>
  <LumenText>{project.title}</LumenText>
</LumenSwipeCard>
```

`LumenInputGroup`, `LumenCharacterCount`, `LumenErrorSummary`, `LumenFilterBar`, `LumenSelectionBar`,
`LumenAttachment`, `LumenAttachmentList`, `LumenFloatingBadge`, `LumenStatGroup`, `LumenSteps`, and
`LumenSpeedDial` follow the web components of the same names. Counting, plural copy, error
normalization, and step numbering come from the `@santi020k/lumen-core` `character-count`,
`selection-bar`, `forms`, and `content-lists` entry points, so every platform agrees.

```tsx
const [bio, setBio] = useState('')

<LumenFieldGroup label="Website">
  <LumenInputGroup label="Website" leadingText="https://" trailingText=".app" value={site} onValueChange={setSite} />
</LumenFieldGroup>
<LumenTextarea label="Bio" value={bio} onChangeText={setBio} />
<LumenCharacterCount text={bio} max={160} />
<LumenErrorSummary errors={result.errors} onSelectError={error => fieldRefs[error.name]?.current?.focus()} />
<LumenSelectionBar count={selected.length} actions={<LumenButton size="sm">Archive</LumenButton>} onClear={clear} />
```

- `LumenInputGroup` is a controlled field (`value`, `onValueChange`) named by `label`, which it doesn't
  draw; pair it with `LumenFieldGroup` for a visible label. `leadingText` and `trailingText` draw muted
  addons and are read after the field name; `leading` takes an icon and `trailing` an action that keeps its
  own name. `invalid`, `readOnly`, and `disabled` follow the text field chrome.
- `LumenCharacterCount` counts grapheme clusters of the `text` you pass and never truncates. It turns
  warning at the first `announceAt` threshold below `max` and danger past it. Typing across a threshold,
  or into or out of the over-limit state, is announced politely; the first render, deletions, and a new
  `max` stay silent. React Native has no IME composition events, so composed text counts as it arrives.
- `LumenErrorSummary` accepts the web `errors` shapes, trims them, drops blanks, and lists form-level
  messages first. Field errors become buttons only with `onSelectError`, which receives the error so the
  host can focus its field. Whenever errors appear, including a first render with errors after a submit,
  accessibility focus moves to its heading (`focusOnAppear`).
- `LumenFilterBar` takes `filters` (`{ id, label, value }`), `onRemoveFilter`, `onReset`, a localized
  `resultLabel` that is announced when it changes, `pending`, and `open` / `defaultOpen` (true) /
  `onOpenChange` for its disclosure. Its children are the filter controls. A filter that repeats an
  earlier `id` is left out.
- `LumenSelectionBar` hides at a `count` of 0. Count changes are announced at most once per
  `announceDelay` (750 ms) with the latest count, and returning to 0 announces `clearedLabel`. Place it
  yourself, for example pinned above the bottom safe area of the screen.
- `LumenAttachment` reads its `name` and `meta` as one element, a button with `onPress`; `trailing`
  actions stay separate. `busy` marks it busy and sweeps a bar along its bottom edge, which holds still
  under reduced motion. Inside `LumenAttachmentList` rows share one frame and dividers.
- `LumenFloatingBadge` wraps an anchor and shows `count` (capped at `max`, 99, as `99+`; hidden at 0 unless
  `showZero`). It is decorative unless you pass `label`, so put the count in the anchor's name.
- `LumenStatGroup` lays `LumenStat` children in equal columns of at least `minimumWidth` (160); with
  `dividers`, those stats drop their cards and share one frame with interior lines.
- `LumenSteps` renders `steps` (`{ id?, title, body? }`) as an ordered list from `start`, with hidden
  markers, an optional `rail`, and `renderBody` for custom content. Each title is a heading that announces
  its displayed number, such as "4. Install".
- `LumenSpeedDial` opens `actions` (`{ label, value?, icon? }`) in a `direction` (`up`, `down`, `left`,
  `right`; left and right mirror in right-to-left layouts) and calls `onAction(value)` after closing. An
  action that repeats an earlier value is left out.
  Outside press, Back, Escape, and the accessibility escape close it; focus moves to the first action and
  back to the trigger. Every animation is off under reduced motion.

## Utility components

`LumenAnimatedNumber`, `LumenChangeSummary`, `LumenToolbar`, `LumenThemeToggle`, `LumenLanguageToggle`,
`LumenSecretValue`, `LumenListBox`, and `LumenToastViewport` follow the web components of the same names.
Odometer planning, secret masks and labels, and locale labels come from the `@santi020k/lumen-core`
`odometer`, `secret-value`, and `language` entry points.

```tsx
const toast = useToast()

<LumenToolbar label="Text formatting">
  <LumenToggleButton icon={LumenLetterBIconGraphic} iconOnly label="Bold" pressed={bold} onPressedChange={setBold} />
  <LumenDivider />
  <LumenIconButton icon={LumenLinkIconGraphic} label="Insert link" onPress={insertLink} />
</LumenToolbar>
<LumenAnimatedNumber decimals={1} suffix="%" value={99.8} />
<LumenSecretValue autoHideAfter={30_000} label="API key" loadValue={fetchKey} onCopy={Clipboard.setStringAsync} />
<LumenListBox label="Team members" multiple options={members} value={selected} onValueChange={setSelected} />
<LumenToastViewport insets={safeAreaInsets} toast={toast} />
```

- `LumenAnimatedNumber` counts from `from` (0) to `value` with `variant="count"`, or rolls each digit on
  its own reel with `variant="odometer"`, over a theme `duration` (`slow`, or `scene` for the odometer).
  Later values animate from the displayed one, and odometer reels keep their place value, so 999 to 1,000
  adds a thousands reel. Assistive technology reads only the final formatted value, the number always reads
  left to right, and reduced motion shows the final value at once. The number takes its alignment from the
  host's layout. Enable `showDelta` to reserve a second line for a signed change such as
  `+25` or `−7` for 1.25 seconds. Each update compares consecutive targets, even during a count.
  The badge uses the number’s formatting and stays still under reduced motion. Use a new React
  key when changing the identity of the metric to start without a badge.
- `LumenChangeSummary` lists host-reported `items` (`{ id, label, before, after, changed }`) under a
  `label` heading and optional `summary`. Changed rows strike the old value; unchanged rows recede. Each
  row reads as one sentence, and repeated items are kept.
- `LumenToolbar` frames its children in a row or column (`orientation`) named by `label`. Inside it,
  `LumenButton` without a `size`, `LumenIconButton`, and `LumenToggleButton` take the compact 32pt toolbar
  size with hit slop up to the platform minimum, `LumenToggleGroup` drops its frame, and `LumenDivider`
  runs across the toolbar. Overlays opened from it, such as popovers, sheets, dialogs, menus, and tours,
  keep their controls at the normal size. On the web, toggles fill on hover like the web toolbar, arrow
  keys, Home, and End move focus between controls, and Tab leaves the toolbar from one stop, following the
  right-to-left direction; text fields inside keep their own arrow keys.
- `LumenThemeToggle` is a 44pt round button, with 2dp of hit slop on Android for the 48dp target, that
  reports the next scheme through `onSchemeChange`; the host applies it. `scheme` defaults to the theme's
  scheme, and the dark scheme reads as pressed.
- `LumenLanguageToggle` cycles through `locales` (`{ label, value }`, English and Español by default) and
  shows the next one. Its accessible name comes from `labelTemplate`, with `{current}` and `{next}`. Blank
  and repeated locales are dropped. A `hitSlop` you pass replaces the toggles' default slop.
- `LumenSecretValue` takes a supplied `value` or a `loadValue` promise that runs on reveal. Every rejection
  of the current load, timeouts and aborts included, shows the error row and reaches `onLoadError`; only a
  load that a hide, another reveal, a new `label`, or an unmount superseded is dropped. `autoHideAfter`
  hides the value again, capped at the 2,147,483,647 ms timer limit, and `cacheOnHide` keeps a loaded one.
  When the app leaves the foreground (`hidesWhenInactive`), a revealed value or an error hides, but a load
  keeps running, because it may be a credential prompt; a value it returns meanwhile appears once the app is
  active again. The `label` names the source: a new label hides the field and drops its value, so change the
  React `key` to switch sources under one label. iOS and Android screen readers hear the label with the
  value, as in "API key, Value hidden". The value can't be selected on iOS and Android; the copy action
  appears while revealed when you pass `onCopy`, which writes the value, for example with `expo-clipboard`.
  Each copy shows its result for two seconds; a copy that settles after the value hid or changed, or after a
  later copy, shows nothing. An error thrown by `onStateChange` or `onLoadError` is reported like any
  uncaught error. Lumen never logs the value or a load error.
- `LumenListBox` keeps `options` (`{ label, value, description?, disabled?, section? }`) visible inside a
  scrolling frame of `maxHeight` (288). Consecutive options with one `section` share a header. Selection
  is controlled (`value`, `onValueChange`) or uncontrolled (`defaultValue`), single or `multiple`. Native
  screen readers read the options as radio buttons or checkboxes, and hear `requiredLabel` ("Required")
  with each option of a `required` list; on the web the list is a listbox with arrow keys, Home, End,
  Space, and typeahead. `loading` and an empty list show status rows; on the web the empty row is a
  disabled option and a loading list leaves the tab order. `disabled` blocks selection and fades each
  option once.
- `LumenToastViewport` renders a `useToast` queue over the app. Render it once, last in the root view; it
  passes touches through outside the toasts. Toasts sit 16pt inside the safe-area `insets` at a
  `placement` edge, at most `maxCount` (3) at once, and pause while touched, hovered, or focused. A toast
  `action` (`{ label, onPress }`) draws a small button, `announce` sets how it is announced (destructive
  toasts are assertive, also after an update makes one destructive), and toasts with an action stay while a
  native screen reader runs. Creating a toast with a queued id moves it to the newest place and announces
  it again, while `update` keeps its place. Durations past the 2,147,483,647 ms timer limit are capped.
  Generated ids never reuse an id you passed. The `toast` prop needs only `toasts`, `dismiss`, `pause`,
  and `resume`, so the whole `useToast()` result fits.

## Page layouts and safe areas

Pass host-provided `safeAreaInsets` to `LumenProvider`. Screens, sheets, dialogs and menus inherit
each edge separately. A local zero removes an already-consumed edge. Custom layouts can read the
same values with `useLumenSafeAreaInsets()`. No safe-area library is required.

```tsx
;<LumenProvider safeAreaInsets={insets}>
  <LumenScreen header={<LumenPageHeader title="Accounts" back={{ label: 'Back', onPress: goBack }} />}>
    <LumenStack gap="md">
      <LumenText variant="headline">Balances</LumenText>
      <LumenText>Updated today</LumenText>
    </LumenStack>
  </LumenScreen>
</LumenProvider>
```

`LumenStack` supports row and column directions, wrapping, alignment and spacing tokens.
`display`, `headline` and `titleSm` use the heading face and default to the header accessibility role.
The stack, page header and insets hook also ship in the `/foundations` entry.

## Workspace panels and support feedback

`LumenWorkspacePanel` keeps heading actions independent of the body. Use `layout="rail"` to
move the heading beside the content on wide panels at normal font scales. Use `padded={false}`
for content with its own insets. For app destinations use `LumenNavigationBar` with
`layout="bar"`, `layout="rail"` or `layout="adaptive"`. `LumenCollapsibleNavigationBar` supports the same choices.

A definition's `typography.headingFamily` names an app-registered heading face. Use
`androidHeadingFamily` for a family with static weights on Android. Both default to the
corresponding body family. On the web, the heading stack falls back through the body face.

This support feedback recipe uses a screen-owned draft. Validate and submit in the app,
prevent duplicate requests, retain the message on failure and show the retry time for a
rate limit. Clear the draft only after success. Omit `mode` for popover help.

```tsx
;<LumenWorkspacePanel title="Support" layout="rail">
  <LumenSectionHeader
    title="Feedback"
    help={{ label: 'What should I include?', message: 'Describe what happened. Omit passwords.', mode: 'inline' }}
  />
  <LumenTextarea label="Message" value={draft} onChangeText={setDraft} editable={!pending} errorMessage={error} />
  <LumenButton loading={pending} disabled={!draft.trim()} onPress={() => submit(draft.trim())}>
    Send feedback
  </LumenButton>
</LumenWorkspacePanel>
```

## Mono typography

Import `monoTheme` from `@santi020k/lumen-react-native/themes/mono` and pass
`definition={monoTheme}` to `LumenProvider`. Register `lumenThemeFontSources(monoTheme)` and
enable `fonts="bundled"` for JetBrains Mono. The system font remains the default.

## Search and editing

`LumenSearchDialog` keeps the query visible while a provider loads. The provider receives the
trimmed query and an `AbortSignal`. Return `LumenCommandItem` records with stable unique IDs in
the order they should appear. The dialog cancels work when the query changes or the dialog closes,
and ignores results from cancelled requests. An error exposes a retry action. The dialog renders
a window of results in ranked order and shows each optional `detail` below its label. Resizing the
window keeps the query. Scrollable sheets keep their body mounted when the heading and actions
move into the scroll area on short screens or at double text size.

```tsx
import { LumenSearchDialog } from '@santi020k/lumen-react-native'

;<LumenSearchDialog
  title="Find a project"
  visible={searchOpen}
  onDismiss={() => setSearchOpen(false)}
  minQueryLength={2}
  hint="Enter at least two characters"
  provider={findProjects}
  onSelect={project => {
    setSearchOpen(false)
    openProject(project.id)
  }}
/>
```

Use `LumenDialogForm` with `visible`, `onDismiss`, `onSubmit` and `pending` to keep a form open
while saving. Forward the trigger's `returnFocusRef` to the modal. For a single field, control
`LumenInlineEdit` with `value`, `editing`, `onEditingChange` and `onSave`. Set `error` and leave
the editor open after a rejected save. Closing the editor discards its local draft.

All three components accept a `locale` such as `es-CO` for the built-in English and Spanish
labels. Pass label overrides for additional languages.

## Control appearances

Pass `appearance` to adjust the presentation of a control without changing its selection or event model.
Existing calls can omit it. Empty enabled checkboxes and radio buttons now use a stronger outline.

| Control               | Appearances                                                            |
| --------------------- | ---------------------------------------------------------------------- |
| LumenCheckbox         | solid, tinted, outlined, compact, rounded, circular, card, descriptive |
| LumenRadioGroup       | ring, solid, trailing, row, tile, icon, horizontal                     |
| LumenTabs             | track, underline, pill, icons, iconLabel, badge, fill                  |
| LumenSegmentedControl | compact, fill, icons                                                   |
| LumenToggle           | standard, compact, icon                                                |
| LumenToggleGroup      | connected, separated, pill                                             |
| LumenSlider           | continuous, stepped, labeled                                           |
| LumenRating           | stars, hearts, numbers                                                 |
| LumenTextField        | outlined, filled, minimal                                              |

Supply an `icon` and a `label` on each icon option. Icon-only tabs keep the accessible name and
fall back to text for a missing graphic. Set `badge` on each option to show a count in badge tabs.
Use `description` to explain a selectable checkbox card or descriptive row. Horizontal radio groups
wrap when space is limited.
Use underline tabs for page navigation and a filled track for switching local views.
