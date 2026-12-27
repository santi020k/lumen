# Visual interactions

Lumen's web adapters share coordinated motion, optional semantic effects, and AI-facing surfaces.
Astro is the reference implementation. Native adapters retain their existing platform motion APIs.

Try the [interaction playground](https://lumen.santi020k.com/playground) to route a sample order,
compare liquid progress for water and file transfers, pair icons, trim a local chime or build a dot
sequence. Open **Use this in Astro** to copy the current settings. The recorder demo uses sample
audio. Your own app requests microphone access when the user starts recording.

Start with a focused guide for a live preview, copyable setup and starter code, usage notes, and
component API links:

- [Motion](https://lumen.santi020k.com/docs/visual-playground/motion)
- [Effects](https://lumen.santi020k.com/docs/visual-playground/effects)
- [Chart animation](https://lumen.santi020k.com/docs/visual-playground/charts)
- [AI interfaces](https://lumen.santi020k.com/docs/visual-playground/ai)
- [Product recipes](https://lumen.santi020k.com/docs/visual-playground/recipes)

The [visual guides overview](https://lumen.santi020k.com/docs/visual-playground) is a directory of these
five topics. Demos and code live on the individual guides; original workbench section links open the
corresponding guide.

## Setup and motion

Import the framework stylesheet once. Astro applications mount `UIPrimitives` once in their layout;
React components own their effects; Elements applications register the components once with
`defineLumenElements`. No animation SDK is required for the standard components.

### Motion intensity

Set `data-ui-motion="calm"`, `"standard"` or `"expressive"` on the document root or any subtree to
choose how much components move. It sits beside `data-ui-motion="reduce"`, which still wins.

| Intensity    | Durations | Press scale | Card hover lift | Moves and press feedback    |
| ------------ | --------- | ----------- | --------------- | --------------------------- |
| `calm`       | × 0.75    | 0.985       | none            | fast spring                 |
| `standard`   | × 1       | 0.975       | 2px             | standard spring, fast press |
| `expressive` | × 1.2     | 0.95        | 4px             | bouncy spring for both      |

The scale applies to every `--ui-duration*` token, so `MotionGroup` and other script-driven motion
follow it too. Moves such as dialogs, toasts, the toast stack and shared-element morphs read
`--ui-spring-move`; press feedback reads `--ui-spring-press` and `--ui-press-scale`; interactive cards
read `--ui-hover-lift`. Without the attribute, the Aura and Signal presets default to expressive and
Studio to calm. `readLumenMotionIntensity(element)` and `lumenMotionIntensityModels` from
`@santi020k/lumen-core/motion-intensity` give scripts the same model. Try the three intensities and
reduced motion in the [motion playground](https://lumen.santi020k.com/docs/motion-playground).

SwiftUI, Compose and React Native use the same defaults for named themes. Each scope follows its
own preset until you override it with `.lumenMotionIntensity(_:)`, `LocalLumenMotionIntensity` or
the `motionIntensity` prop on `LumenProvider`. An explicit standard setting also overrides a preset.
ArkUI hosts can pass their preset name to `lumenMotionIntensityValues(undefined, 'studio')`.

Buttons, toggles, toggle groups, segmented controls, selection cards and tab triggers press in
under the pointer. The menu toggle of `SiteHeader` folds into a cross with the move spring, and the
check that answers a copy in `Code`, `SecretValue`, `MessageActions` and `ShareLinks`, like the
revealed eye of `PasswordField`, settles in instead of swapping. `hideOnScroll` on a sticky
`SiteHeader` slides it away while the page scrolls down and brings it back on any scroll up.

The toast stack and client-sorted `DataTable` rows glide into place in Astro, React and Elements.
Tables over 100 visible rows reorder immediately. Removing a `TagGroup` item moves the remaining
tags in Astro and React. Give each direct React tag a stable `key` and `role="listitem"`.
Wrap application-owned lists such as `Kanban` columns in `MotionGroup` with stable
`data-ui-motion-key` values for the same effect.

In Dioxus, browsers and webviews animate `ToastViewport`, sorted tables with up to 100 visible
records, tag removals and keyed `MotionGroup` children. Dioxus Native and reduced motion apply
the new order immediately.

### Curved sections and headings

Try [Motion Studio](https://lumen.santi020k.com/docs/motion-playground#motion-studio) with your
own heading. Start with a regular section and add a curve to its top, bottom or both edges.

```astro
<ViewProgress as="section" data-curve="both" data-surface="surface"
  style="--ui-curve-depth: 8rem; --ui-curve-rest: 1rem; --ui-curve-range: 80vh">
  <SplitText as="h2" text="Selected work" by="char" trigger="visible"
    data-effect="wave" duration="entrance" stagger={25} maxDelay={900} />
</ViewProgress>
```

Use `canvas`, `surface` or `surface-muted` to match the surrounding theme. Each edge changes
depth as it travels up the screen and reverses on the way back. Set `--ui-curve-overlap` only
where the previous section has enough empty space. Inside a scrolling preview, use a length
relative to that preview for `--ui-curve-range`. Keep the heading and its controls in normal flow.
The [optional Astro hero](../apps/docs/src/components/MotionHero.astro) takes a title and an
array of local image URLs. It keeps the images hidden on phones and with motion paused.

Choose `wave`, `ripple`, `cascade`, `blur`, `roll`, `scatter` or `dots` for `data-effect`.
Use `data-direction="reverse"` to change the order. Choose `trigger="load"` for an opening or
`trigger="visible"` for a one-time entrance. For reversible scroll motion, use `trigger="none"`
and `data-scrub="true"` on the same heading. Keep a single accessible text label. With reduced
motion, headings stay readable and the curve stays still. One-time reveals in the shared web
controller also skip delays after a fast window scroll or anchor jump.

### Living icons

Set `living` on `Icon` and let the control supply the current `state`. The glyph stays decorative
beside a visible label. Keep that label in sync, especially for a play button that becomes Pause.

| Preset       | States in order                   |
| ------------ | --------------------------------- |
| `copy`       | `idle`, `copied`                  |
| `download`   | `idle`, `progress`, `complete`    |
| `play`       | `paused`, `playing`               |
| `bookmark`   | `idle`, `saved`                   |
| `microphone` | `idle`, `listening`, `processing` |

```tsx
;<Button onClick={togglePlayback}>
  <Icon decorative living="play" state={playing ? 'playing' : 'paused'} />
  {playing ? 'Pause' : 'Play'}
</Button>
```

In Astro, change `data-ui-living-state` on the rendered icon. In React update the prop.
In Elements update the `state` attribute of `lumen-icon`. For a download, pass `progress`
from 0 to 100 during the progress state. Leave it out when the total is unknown.
The host owns the operation, its accessible progress and its announcements.

For custom artwork, pass names such as `living={['sun', 'moon']}` and choose a name or index
in `state`. Elements accepts `living="sun moon"`. For direct updates to custom Astro layers
use an index, starting at `0`. Choose `fade`, `scale`, `rotate`, `slide`, `drop`, `draw` or `pop` as the
`transition`. The icon stays in place when motion is reduced. Set `paused` to stop loops.

### Shared elements and loading

Give `Card`, `CardTitle`, `Image`, `MediaThumbnail` or `Avatar` a `transitionName` in Astro or React
or `transition_name` in Dioxus to make it a shared element. The same name on the next page, or after an update inside
`runLumenViewTransition`, morphs the element from its old place and size with the move spring.
Import `@santi020k/lumen/styles/page-transitions.css` once to turn on cross-document transitions for
same-origin navigations. Names must be unique on a page; `normalizeLumenTransitionName` turns any
string into a valid name. In Elements, set `view-transition-name` and `view-transition-class: ui-shared`
in the style attribute.

`Skeleton` with `loaded` wraps the real content: `loaded={false}` hides it and lets the placeholder
take its size, and `loaded={true}` fades the placeholder out as the content fades in. `TextRoll`
without `text` rolls its children or default slot as one line, so a label can carry styled inline
text; chars mode still needs `text`.

`MotionGroup` animates direct children with unique `data-ui-motion-key` identities. Applications own
DOM order and list state. Keep a key stable when an item changes; missing and duplicate keys skip
ambiguous animation. Use `duration="fast"`, `"standard"`, or `"slow"` and the existing
`--ui-duration`, `--ui-duration-fast`, `--ui-duration-slow`, and `--ui-ease` tokens. Set
`enterExit={false}` in Astro/React or `enter-exit="false"` in Elements to omit presence fades.
`stagger` (milliseconds, up to 1000) lets entering items rise one after another in document order,
while items already showing never replay an entrance, as a search list redrawn on every keystroke
needs. `maxDelay` (`max-delay` in Elements, up to 2000) caps how long any entering item waits and
defaults to eight staggers, so a long list enters together after that point instead of trailing.
Waiting items hold their hidden first frame; focusing or pressing one shows it at once. Running
entrances never interrupt the next update: they are committed and the update staggers its own new
items.
Rapid interruptions cancel the old animation and commit the newest list immediately. Exit fades skip
custom elements and active media to avoid replaying their lifecycle or requests.
The core `createLumenMotionGroupController` exposes `update(change)` for imperative DOM updates
that need to preserve focus during reordering. Destroy manual controllers before removing a view.

`runLumenViewTransition(document, update)` runs an application update exactly once, using the native
View Transition API when available. Give the corresponding old and new surface the same unique CSS
`view-transition-name`. Await the application's render inside `update` if it commits asynchronously.
Do not reuse one name on multiple simultaneous surfaces. Application exceptions remain observable.

Page transitions can read as one connected map with the opt-in
`@santi020k/lumen/styles/route-motion.css` (also `@santi020k/lumen-core/styles/route-motion.css`).
It acts only while the root carries `data-ui-route-motion`: `next` and `prev` pan along sections in
navigation order or, with `archivePages: true`, through numbered archive pages such as `/blog/2/`
(mirrored on right-to-left pages), `deeper` rises into a page opened from another, `up` settles back
to an enclosing page, and `fade` swaps the same page under another prefix such as a locale. Only the
root snapshots move; reduced motion, system or `data-ui-motion="reduce"`, keeps them still. Tune the
travel with `--ui-route-pan` and `--ui-route-rise`. `resolveLumenRouteMove({ from, to, direction,
sections, normalizePath, archivePages })` decides the move, replaying it in reverse for a history
step back, and `runLumenViewTransition(document, update, { routeMove })` marks the root for one
transition and clears it when the transition settles; it also sets `data-ui-route-glide` when the
current section changes, for a shared section marker the application styles. In Astro, call
`bindLumenRouteMotion()` from `@santi020k/lumen-astro/route-motion` once with the `ClientRouter`,
and mark section links with `data-ui-route-section`. The presets live in the `lumen.components`
layer, so an application's unlayered `::view-transition-old(root)` or `::view-transition-new(root)`
rules override them; remove those rules when adopting the presets.

Set `indicator` on `Tabs` to add a moving decorative selection underline while retaining the existing
keyboard and focus behavior. Manual integrations can use `bindLumenTabIndicator` and its cleanup.

Accordion and Collapsible resize their content by default in browsers with
`interpolate-size` and `::details-content`. Other browsers open and close immediately.
Import `@santi020k/lumen/styles/motion.css` for the broader CSS reduction scope. Existing button loading and status compositions provide pending/success feedback.
All animation respects the system reduced-motion preference. A subtree with `data-ui-motion="reduce"`
provides an additional static preview; it never overrides a system preference to enable motion.

## Liquid interactions

Try the [water tracker](https://lumen.santi020k.com/docs/motion-playground#liquid) in Aura or
Luminous. Each effect is independent. Use the `liquid` prop in Astro and React, the `liquid`
attribute in Elements, or `liquid: true` in Dioxus.

- `Button` sends one wave from the press location. Enter and Space start it in the center.
- `Tabs` stretches the selection underline as the active tab changes. It includes `indicator`.
- `Progress` fills a circle from the bottom up. Set `--ui-liquid-size` to change its diameter
  from `7rem`. Keep a visible count beside the circle or use `showValue`.
- `DotTransition` reveals changed text, children or `phase` with a wave from the reading edge.
  Focusing content inside the wrapper shows it immediately.

```astro
<Button liquid>Add a glass</Button>
<Progress liquid value={3} max={8} showValue valueLabel="3 of 8 glasses" aria-label="Water" />
<DotTransition liquid><p>3 glasses today</p></DotTransition>
```

Keep the action and its result independent of motion. The label and actual progress value update
at once. Reduced motion skips the waves and moves the indicator directly to the selected tab.
Dioxus Native keeps the controls usable without the browser effects.

## Threads

Use a `Thread` to show how an action relates to another part of the page. Place it beside both
endpoints in a positioned container. Pass their unique IDs without a leading `#`.

```astro
<div style="position: relative; display: flex; justify-content: space-between">
  <Button id="save">Save to favorites</Button>
  <Thread from="save" to="saved" variant="dotted" />
  <Badge id="saved" role="status">Favorites 3</Badge>
</div>
```

The line follows the controls through scrolling and resizing. It disappears if an endpoint is
missing or hidden. `variant` takes `solid`, `dotted`, `dashed` or `glow`. The default `motion="pulse"`
sends a signal when the source is activated, including with a keyboard. A pulse shows the direction
of the action. The application still updates the count and announces whether the save succeeded.

Set `motion="none"` for a static line or `motion="flow"` for a continuous signal between workflow
steps. Provide a [pause control](#pause-motion) for continuous movement. Reduced motion keeps
only the line. The entire effect is decorative, so make the relationship clear without the drawing.

React accepts the same props. Elements uses
`<lumen-thread from="save" to="saved" variant="dotted"></lumen-thread>`. With granular styles, import
`styles/components/thread.css` alongside the foundation. Use [DotTrail](#interactive-dots) for a fixed route.

## Visual effects

`VisualEffect` supports `mesh`, `aurora`, `spotlight`, `grain`, `border`, `draw`, and `depth`.
Its colors use semantic tokens; `intensity` is bounded to 0–1. Effects sit behind readable content
and do not handle application clicks. `animated` defaults to false. Enable it deliberately and
provide a [pause control](#pause-motion) for continuing movement. Aurora movement is a CSS loop; drawing is finite;
depth uses a native scroll timeline when available. Unsupported features retain a static treatment.

For drawing, supply an ordinary SVG path with `pathLength="1"`. The library does not rewrite artwork.
Spotlight pointer tracking skips touch and reduced motion, batches work into one animation frame,
and resets on pointer leave. Forced colors hide decoration while retaining the content.

## Dots

Forty components share a dot motif. On the web, all but `DotStatus`, `DotTransition`, `DotReveal` and `DotDissolve`
draw on a canvas that loads after the page, stops off
screen and in hidden tabs, and takes its colors from the theme. Without JavaScript, and in forced
colors, each one shows its text, its content, a plain shape or a native control instead.

Astro runs them through `UIPrimitives`. React and Elements load the drawing code on demand from
`@santi020k/lumen-core/dots`. Use one large drawing per view.

Dioxus has all forty. React Native, SwiftUI, Compose, ArkUI and GPUI have `DotField`, `DotSurface`,
`DotStatus` and `DotShape`. See [native dots](native-components.md#dots) for what differs on each
platform.

On the web, set `--ui-dot-tone` to an HSL channel triple, such as `262 83% 58%`, to use a color
outside the `brand`, `accent` and `neutral` tones.

On touch screens, tap `DotSpectrum`, dotted lettering or an interactive `DotShape`, `DotText` or
`DotMorph` to send a ripple through the dots. A new tap restarts the wave at your finger. Dragging
still scrolls the page. `DotBorder` lights up briefly on tap, and `DotDissolve` restores its surface
automatically. Paused and reduced motion keep these effects still. Drawing and chart controls
retain their own gestures.

### Dot Studio and particle animations

`DotScene` draws one composition with up to three optional background layers. `DotSequence` moves
the same particles between up to six scenes. Astro and React accept a project object or JSON string as `config`.
Use JSON in Web Components and Dioxus. Choose `loop`, `once`,
`reverse` or `ping-pong` for playback. Times are in seconds and key positions range from 0 to 1.

```tsx
import type { DotProjectInput } from '@santi020k/lumen-core/dot-studio'

const config = {
  scenes: [
    { pattern: 'text', text: 'Lumen', seconds: 3, colors: ['#957fff', '#46ebdf'] },
    {
      pattern: 'sphere',
      seconds: 3,
      duration: 1,
      gesture: 'swirl',
      keyframes: [{ property: 'rotation', at: 0.8, value: 1.6 }]
    }
  ],
  playback: 'ping-pong'
} satisfies DotProjectInput

;<DotSequence config={config} position={0.5} />
```

Set `paused` to freeze playback. For a timeline, connect a Lumen `Slider` to `position` and divide
its percentage by 100. The example holds the start of the second scene, three seconds into a
six-second project. Layers follow the same timeline. Remove `position` to resume from that frame
unless paused. Reduced motion keeps automatic playback still and allows manual seeking.

`DotGeometry` projects a torus, sphere, helix, terrain or galaxy. `DotAudio` takes an array of
normalized `levels` and a duration in `seconds`. It does not request microphone access.
`DotGradient` interpolates hexadecimal color stops. `DotPhysics` responds to pointer movement
and taps. `DotIllustration` draws a book, palette, dashboard, phone, code brackets or layers.
Draw in `DotSignature` or supply the name as `text`. The `ui:signature-change` event carries
the sampled `pixels`. Treat an actual signature as private data.

Use `CanvasToolbar` for named actions, `GradientEditor` with color pickers, and `PresetGallery`
with a search input and buttons marked `data-preset`. `AnimationTimeline` accepts a slider and
numbered `data-scene` buttons. Drag or use Alt plus an arrow key. Handle `ui:timeline-reorder`
with `detail.from` and `detail.to`. `KeyframeEditor` displays the position of its first range.
Keep the scene list and key values in application state. Give every control a visible label or
accessible name. The editors preserve native input and change events.

[Dot Studio](https://lumen.santi020k.com/dots) exports editable project files, interactive HTML
and silent visual formats. Source files stay on your device. A shared URL contains the actual text,
drawing, color samples and audio levels. For long or sensitive presets use a local project file.

#### Remix a layered scene

Open **Presets** and choose **Cosmic Lumen** to start with lettering over a spiral galaxy and
a field of stars. **Layers** shows the foreground first and up to three backgrounds in front-to-back
order. The foreground follows the scene strip. Each background repeats across the sequence.

Select a background and choose **Edit layer** to change its source, style, motion, cycle length
or keyframes. **Foreground** returns to the selected scene. Use the up and down buttons to move
a background, or press Space on its handle, move with the arrow keys and press Space again to
drop it. Escape cancels a move. **Lock** protects a layer from edits. **Hide** leaves it in the
local project and removes it from previews, links, component code and exports.

The docs site and playground use the same `DotStudio.astro` editor. Its `studioUrl` and `embedUrl`
props accept paths or absolute HTTP(S) URLs and default to `/dots` and `/dots/embed`. The editor
reads public presets such as `?preset=cosmic-lumen` and `?mode=text&word=Lumen` only on the
configured Studio route. An embedded playground can supply `initialScenes` instead. A shared
`#mode=` fragment takes priority over both. Anyone with the link can read its visible artwork.

### Dotted lettering and artwork

- `DotTypography text` draws the words in the current typeface and follows the line breaks.
  Set `--ui-dot-type-size` on the root to size the sample. Changing the text reforms the letters.
- `DotScramble` resolves a short word from scattered dots. `DotMagnet` draws dots toward the
  pointer and scatters them when pressed. Keep important actions on a link or button.
- `DotPageTransition text="Guides" from="Docs"` starts from the previous heading. It leaves
  navigation, focus, scroll position and history to the router.
- `DotCounter value` draws a number. `DotTicker text` moves a line at the given `speed`
  (0.25 to 2). Give moving displays a nearby `MotionToggle`. Keep the names available as text.
- `DotPoster seed` gives each article a repeatable design. Use a stable key such as a slug.
  `DotReadingProgress target` takes an element ID without a hash and follows that section. Omit
  `target` to follow the entire document.
- Wrap a preview in `DotReveal` to bring it into view through dots, or in `DotDissolve` to break
  it into dots on hover or focus. Change `phase` to replay the reveal. The content stays in place.
- `DotDrawing` uses a square grid. Add `data-dot-stretch` to spread the same 36 by 36 cells across
  a rectangular drawing surface.

### Dot text, changing marks and pointer trails

Use `DotText` for a short, selectable word. Its dots arrive from left to right by default or
from the baseline up with `reveal="rise"`. For a changing icon or logo, use `DotMorph` with a
filled SVG `path`, a `viewBox` (default `0 0 24 24`) and an accessible `label`. Update the path
and label together on the same root. The default 640 dots move to the new positions.
With reduced motion the text and mark settle immediately.

`DotCursor` traces a mouse or pen inside one region. It leaves the system pointer visible,
ignores touch and reduced motion, and never takes clicks from the content underneath.

### Interactive dots

Choose **Add scene** in [Dot Studio](https://lumen.santi020k.com/dots) to duplicate the current
scene. Edit its source, appearance and motion. Choose a morph, fade, wipe or zoom for each
transition. Use **Play** to preview the sequence or move the playback slider to a specific time.
With reduced motion or motion paused, **Next** advances one scene at a time. Copying code includes
the whole sequence. Remix links open the selected artwork in the editor.

**PNG** and **SVG** capture the selected scene with a solid or transparent background.
**Social card** renders a 1200 × 630 PNG on the dark stage. **Print** prints the selected scene.
GIF and animated SVG export up to eight seconds at preview resolution. Video records up to
30 seconds in the format supported by the browser. Choose HTML for an interactive version.

- Wrap an action in `DotBorder` for hover and focus or `DotBurst` for activation. Keep the
  action's own focus and success feedback.
- Give `DotConstellation` direct links or buttons with `data-dot-group` and meaningful labels.
  Hide filtered items with `hidden`. Arrow keys move through the visible groups.
- Give `DotDrawing` a `label` with keyboard instructions. Arrows move, Space toggles a cell,
  Shift with arrows draws and Delete clears the grid. Listen for `ui:dot-drawing-change`.
  Its detail includes a `value` of base-36 coordinate pairs and a filled SVG `path` for
  `DotMorph` with `viewBox="0 0 36 36"`.
- Pass up to eight SVG outlines separated by `|` to `DotScroll paths`. It follows the viewport
  unless you set `progress` from 0 to 1. Use `DotTrail path` for a single moving trace.
  Both use a 100 × 100 coordinate system.
- Set `DotSpectrum speed` between 0.25 and 2 to control the ribbon of theme colors.
- Wrap changing content in `DotTransition`. Text, child changes or a new `phase` reveal the
  next state. The underlying content stays in the document.

### Dot field

Adjust `speed` from 0.25 to 2 for slower or faster ambient motion. The default is 1. The
[dot playground](https://lumen.santi020k.com/docs/motion-playground#dots) lets you copy the
current pattern, density, tone, speed and interaction settings.

`DotField` is a lattice behind content. `density` sets the space between dots. `calm`, on by
default, thins the dots behind the text so it stays easy to read. `interactive`, also on, moves
dots away from the pointer and sends a ripple from each press. `backdrop` fills the parent and
stays behind its content.

In Astro, React, Elements and Dioxus webviews, `pattern` also accepts `knot`, `orbit` and `wave`.
Give a knot or orbit a roughly square area. A wave fills a wide section. The default is `lattice`,
which is also the fallback without JavaScript. Changing between the three shapes moves the dots
to their new positions. With reduced motion the new shape appears immediately.

```astro
<section class="hero">
  <DotField backdrop density="low" tone="accent" />
  <h1>Where I have been</h1>
</section>
```

`DotField` replaces `Particles`, which is deprecated since Lumen 7.1 and keeps working for the rest
of Lumen 7. To move over:

1. Rename the import and the tag. `density` accepts the same values. In Elements, use
   `<lumen-dot-field density="low">` instead of `data-ui-particles="low"` on `<lumen-particles>`.
2. Replace classes that stretch the field behind a section with `backdrop`.
3. In React and Elements, import `styles/components/dot-field.css` instead of `particles.css`.
4. Check the content inside the field. `Particles` hid it from screen readers, and `DotField`
   lets them read it.

`lumen doctor` lists what is left as `deprecated-particles`.

### Dot surface

`DotSurface` wraps content that arrives after a wait, such as a card being added to a wallet. The
dots take the size and corners of the content, then settle into its colors.

```tsx
;<DotSurface label={added ? 'Card added' : 'Adding your card'} status={added ? 'ready' : 'pending'}>
  <PaymentCard last4="4242" />
</DotSurface>
```

- `status` is `pending`, `ready` or `error`. Set it from the real request, never from a timer.
- `label` is announced when it changes. Update it together with `status`.
- Content that isn't ready can't be seen, focused or read, so render it with its final size.
- On `error`, the dots hold their shape in the danger color. Put the reason and a retry button
  beside the surface.

Keep `Skeleton` for ordinary page loading, and `Progress` when you know how much is done.

### Dot veil

`DotVeil` covers content that is already on the page, such as a spoiler, a quiz answer or a guest
Wi-Fi password, until someone asks for it. The dots follow the lines of text and the pictures inside.

```astro
<DotVeil label="the ending">
  <p>The keeper wrote every letter herself.</p>
</DotVeil>
```

It hides content from view and does not protect it, because the page contains the content. Use
[`SecretValue`](https://lumen.santi020k.com/docs/components/secret-value) for a value that must not be
in the page; it requests the value when someone reveals it.

- `label` names what is covered. The button adds "Show" or "Hide" to it, so write "the ending" or
  "password". `labels={{ show: 'Reveal {label}', hide: 'Cover {label}' }}` replaces the text. Elements
  takes `show-label` and `hide-label`.
- Covered content keeps its size but can't be seen, focused, read by a screen reader or found in the
  page. Pressing the dots does the same as pressing the button.
- Opening the veil puts the content within reach at once. Only the dots take 0.7 seconds to clear.
- `open` starts it open in Astro. React takes `defaultOpen`, or `open` with `onOpenChange`. In Elements,
  `open` follows the button. Astro and Elements send `ui:dot-veil-change` with `detail.open`.
- Without JavaScript the content shows and the button is hidden. In forced colors and in print, a closed
  veil is an empty dashed outline.

Set `dots` on `SecretValue` to draw its mask the same way. The dots take the place of the mask
characters, so `mask` or `maskLength` sets their width and they say nothing about the length of the
value. The value is still requested only when someone reveals it.

```tsx
;<SecretValue dots label="Recovery code" loadValue={loadCode} maskLength={12} />
```

The dots of a closed veil and of a mask move slowly while they are on screen, so give the page a
[pause control](#pause-motion). With reduced motion they are still and clear at once.

### Dot status

`DotStatus` is a small square of dots that moves while `status` is `pending` and settles into a
check or a cross on `success` or `error`. It needs no script. Choose a `ripple`, `orbit` or `scan`
pattern, and `tone="inherit"` inside a button. It's decoration next to a visible label. Set
`label` when no other text gives the status.

### Dot shape

`DotShape` gathers dots into a short `text` or one inline SVG, and flows from one text to the next
when `text` changes. `count` fixes the number of dots, up to 5,000. An SVG needs a `label` unless
it's decoration; `text` is already readable.

```astro
<DotShape text="320" />
<DotShape label="Star"><svg viewBox="0 0 24 24"><path d="…" /></svg></DotShape>
```

### Dot image

`DotImage` gathers loose dots into a picture. The `<img>` is always in the page, so the `alt` text,
the size and the picture without JavaScript come from it. `variant="dots"` keeps the picture as a
halftone in its own colors, and `variant="theme"` draws it in one theme color.

```astro
<DotImage alt="A mountain lake at dusk" height={960} src="/lake.webp" width={1440} />
```

The component reads the colors of the picture, so a picture from another origin needs
`crossorigin="anonymous"` and a server that allows it. Otherwise the plain picture shows.

### Dot progress

`DotProgress` fills a circle, or one inline SVG of your own, with dots. `pending` is an amount on
its way: its dots stay loose above the level and never count toward `value`. `count` fixes the
number of dots, so one can stand for one seat. Reaching `max` sends one ripple.

```tsx
;<DotProgress label="Trip savings" max={1000} pending={80} value={620} valueLabel="€620 of €1,000, €80 on the way" />
```

Show the confirmed and pending amounts beside the drawing and include both in `valueLabel`.
Without it, screen readers only hear the percentage. In Astro, update the visible amounts together
with `aria-valuenow`, `aria-valuetext` and `data-pending` on the root. When a button changes the
amount, announce the result in a nearby status so people can keep focus on the button.

### Dot globe

`DotGlobe` turns to a few routes. Done routes are settled lines, and planned ones flow. Routes take
the country ids of `WorldMap`, or a latitude and a longitude with a label. Set `selected` to the id
of a route to turn to it.

```tsx
;<DotGlobe
  label="Trips so far and next"
  routes={[
    { from: 'CO', to: 'ES', status: 'done' },
    { from: 'CO', to: { label: 'Kyoto', latitude: 35, longitude: 135.8 }, status: 'planned' }
  ]}
  selected="CO-ES"
/>
```

People turn it by dragging or with the arrow keys. The same routes are a list for screen readers.
The selected route has `aria-current="true"`. When people choose a trip, show its full route and
status beside the globe so they can still read it after turning the destination out of view.
Its land is a small dot map in the package, so it needs no geography import. Use `WorldMap` when
people have to choose or compare countries.

### Dot flow

`DotFlow` joins the amounts in `from` into one stream and splits it into the amounts in `to`. The
larger side sets the scale. `status: 'pending'` keeps a stream loose until the money moves, and
`unit` sets what one dot is worth. Each outgoing amount is a button that follows its stream.

```tsx
;<DotFlow
  from={[{ label: 'Salary', value: 3200, valueLabel: '€3,200' }]}
  label="Budget for July"
  to={[
    { label: 'Rent', value: 1400, valueLabel: '€1,400' },
    { label: 'Travel', status: 'pending', value: 800, valueLabel: '€800' }
  ]}
/>
```

### Dot chart

`DotChart` draws one dot for each item, up to 2,000. `groupBy` gathers them, `colorBy` picks their
color and shape, and a new `groupBy` moves the same dots to their new groups. The counts and the
legend are text. A dot with `pending: true` stays loose. Give items a `label` so people can tap
or hover over a dot to see its name, group and series. Tap again to dismiss it. The chart adds
one slider for all labeled items in their original order. Use the arrow keys or a screen reader's
adjust gesture to move through them. Escape closes the label.

```tsx
;<DotChart colorBy="reply" data={replies} groupBy="city" label="Replies to the invitation" />
```

Only the fields you name reach the page. In Astro, list the others a script will use in `fields`,
then set `data-group-by` on the root.

### Voice recorder

Offer a text field next to `VoiceRecorder` so a denied microphone request never blocks a reply.
The browser asks for permission only when someone starts recording. Use HTTPS or localhost and
mount `UIPrimitives` in Astro. Recordings stay on the device until your application submits them.

```astro
<Form method="post" enctype="multipart/form-data" action="/messages">
  <Label for="message">Message</Label>
  <Textarea id="message" name="message" />
  <VoiceRecorder name="voice" label="Voice note" maxSeconds={60} />
  <Button type="submit">Send</Button>
</Form>
```

Pause and resume as needed, then stop to review the clip with `DotWave`. Trim the beginning or
end to replace the attached file with the edited audio. The default limit is two minutes and the
maximum is five. Discarding the note or resetting the form clears it. The multipart field holds
a mono PCM WAV. Check the file's size, format and duration on the server.

In a React chat, keep the name of the attachment visible in the composer. Read the actual file
from the form when sending. The user can still send just the prompt.

```tsx
import { useState } from 'react'
import { Attachment, PromptComposer, VoiceRecorder } from '@santi020k/lumen-react'

function MessageDraft() {
  const [note, setNote] = useState<File | null>(null)
  return (
    <PromptComposer action="/chat" encType="multipart/form-data" label="Message">
      <VoiceRecorder name="voice" label="Add a voice note" onRecordingChange={({ file }) => setNote(file)} />
      {note && <Attachment>{note.name}</Attachment>}
    </PromptComposer>
  )
}
```

Astro and Elements emit `ui:voice-recorder-change` on the recorder. Its detail includes `file`,
`duration` in seconds and `peaks` for a later `DotWave` preview. A cleared recording has a null
file. Include a transcript alongside voice messages that other people will play.

### Dot wave

`DotWave` is an audio player. The part you have heard is settled, and the rest is loose.
The wave stays still until you play the recording and stops moving when you pause. On the
position control, each arrow press moves one second. Drag to seek more precisely. Without
JavaScript the browser shows its own audio controls.

```tsx
;<DotWave duration={184} label="Rain in the old town" peaks={peaks} src="/rain.mp3" />
```

Pass `peaks`, loudness from 0 to 1 along the sound, for anything longer than a short clip. Without
them the browser downloads the whole sound to measure it. Give a transcript beside the player when
the recording has speech.

## Theme changes

`ThemeToggle` takes `transition`: `circle` (the default) shrinks the old page color toward the button,
`dots` spreads the new theme from the button as a halftone, and `none` switches at once. React passes
it to `useThemeToggle({ transition: 'dots' })`, and `lumen-theme-toggle` takes a `transition`
attribute.

```astro
<ThemeToggle transition="dots" />
```

The dots use the View Transitions API and take about 0.8 seconds. The theme is saved and announced once,
about a frame after the press, and presses are ignored until the dots settle. Browsers without the API,
reduced motion, `data-ui-motion="reduce"` and forced colors switch the theme at once. The styles apply
only while the root carries `data-ui-theme-dots`, so your own view transitions keep theirs. They live in
the `lumen.components` layer, like the route motion presets, so unlayered `::view-transition-old(root)`
or `::view-transition-new(root)` rules override them. An element with its own `view-transition-name`
fades to the new theme by itself, above the dots. With granular React imports and a button of your own
instead of `ThemeToggle`, import `@santi020k/lumen-react/styles/components/theme-toggle.css`.

## Pause motion

Give a page that keeps moving for more than five seconds a way to stop. Place one `MotionToggle`
in the header or the footer. It sets `data-ui-motion="reduce"` on the page, saves the choice in
`localStorage` under `lumen-motion`, and puts back the earlier intensity when motion resumes.

```astro
<head>
  <ThemeScript motionStorageKey="lumen-motion" storageKey="application-theme" />
</head>
<footer>
  <MotionToggle />
</footer>
```

`ThemeScript motionStorageKey` applies a saved pause before the first paint. Every toggle on the
page stays in step, and each change emits `ui:motion-change` with `{ paused, storageKey }`. In
React, `useMotionToggle()` returns `paused` and `setPaused` for your own control. The button keeps
the name "Pause motion" and reports its state with `aria-pressed`. When the system already asks
for reduced motion, the toggle is hidden, because there is nothing left to pause.

## Charts

Wrap `LineChart` (including its filled area) or `BarChart` in `ChartMotion` to animate stable SVG marks during value changes or appended points.
Series IDs and datum IDs identify marks. When an ID is absent, a typed category key supplies identity;
explicit IDs are preferable when categories can change. Duplicate keys skip ambiguous animation.
The SVG transition does not delay tables, summaries, activation payloads, or inspection values.
Path interpolation requires browser support; point geometry and immediate fallback remain usable.

Keep data transport in the application. Use the chart's existing `interactive` and `syncGroup` props
(`sync-group` in Elements) for coordinated inspection. Show loading status with `aria-busy` and a
concise status message; keep the previous data while refreshing when appropriate. Empty series use
the chart's existing empty state. Compose loading and ready status messages in a keyed `MotionGroup`
and set `aria-busy` on the chart region while a request is pending, as the playground demonstrates.
Destroy manual `bindLumenChartMotion` bindings on view removal.

The playground uses a stable line-chart domain and a 900 ms `--ui-duration` override so changes
are easy to follow. It includes line, area, and bar examples, live playback, and an immediate
reduced-motion comparison. Playback pauses while the page is hidden or data is loading and is
disabled when the system requests reduced motion. Accessible data updates without waiting for
animation. The effects preview amplifies the aurora locally, exposes cycle timing, and supports
pause/resume and replay without changing the library's default treatment.

## AI surfaces

- `PromptComposer` owns a labeled textarea, input limits, send validity, and pending/stop affordances.
  `submitOnEnter` is opt-in; modified Enter and text composition retain native editing behavior.
  React exposes `onPromptSubmit({ text })`, `onStop`, and `onValueChange`. Astro and Elements emit
  `ui:prompt-submit` and `ui:prompt-stop`. Cancel the submit event when handling it yourself.
  An explicit native form `action` works without the Astro controller; requests use POST.
- `PromptSuggestions` offers starter prompts for an empty conversation. Choosing one fills the
  PromptComposer named by `target` and moves focus to its text; `submitOnSelect` also sends it.
  React exposes `onSuggestionSelect({ value })`; Astro and Elements emit a cancelable
  `ui:prompt-suggestion`. Cancel it to handle the prompt yourself.
- `StreamMessage` keeps token updates outside a live region. Supply a concise localized `statusLabel`
  and `status` (`idle`, `streaming`, `complete`, `error`, or `canceled`). Compose `MessageActions` in its
  actions slot/prop and sources in its sources slot/prop. Elements exposes a plain-text `text` property.
- `Reasoning` is a disclosure for model reasoning above the answer. It opens while `status` is
  `streaming` and closes once when streaming ends, unless the person already opened or closed it.
  Its content is never a live region. Localize `label`, such as "Thought for 12 seconds".
- `MessageActions` groups Copy, Retry, and a good or bad rating. `disabled` turns off Retry and rating
  while the answer streams. React exposes `onRetry` and `onFeedback`, with controlled `feedback` or
  `defaultFeedback`; Astro and Elements emit `ui:message-retry` and a cancelable `ui:message-feedback`.
  The application regenerates responses, stores ratings, and asks any follow-up question.
- `SourceCitation` accepts safe HTTP(S) URLs without embedded credentials and local absolute paths.
  Invalid URLs render inert text. Link names should describe the evidence, not just its numeric index.
- `ToolActivity` is an ordinary disclosure with application-owned progress and result content.
- `ApprovalCard` emits a decision for a `requestId`; it does not execute an operation or grant authority.
  React uses `onResponse({ requestId, response })`; other adapters emit `ui:approval-response`.
  Set the application-owned status to `approved` or `rejected` to disable completed decisions.

Consumers own models, streaming, cancellation, retries, server validation, authorization, storage,
and rendering/sanitization of untrusted Markdown. No primitive contacts an AI service.

## Installable product blocks

```bash
lumen add interactive-pricing --target astro
lumen add feature-preview --target react
lumen add guided-onboarding --target elements
lumen add command-center --target react
```

All four recipes support Astro, React, and Elements. They compose public components and use fictional
local state. Pricing switches illustrative billing periods and requests a plan selection; feature
preview selects a workflow stage; onboarding preserves an editable workspace draft; command center
filters and activates keyboard-accessible commands. React callbacks and bubbling DOM events keep
checkout, persistence, navigation, and authorization application-owned.

The pricing recipe shows three illustrative plans: a free Starter, a recommended Pro marked "Most
popular", and Team. In Astro and React the plans are typed data at the top of the file, with a name,
pitch, monthly and annual price, features, and button label each; the Elements recipe keeps them in
its markup. A `Segmented` control named "Billing period" switches between `monthly` and `annual`,
and a success badge notes the two free months with annual billing. `FormattedNumber` renders prices
in whole US dollars, so screen readers hear "12 US dollars per month". Annual billing shows the
per-month equivalent and the yearly total. Each plan is an `article` Card with a feature list, and its
button requests a selection without navigating: React calls `onSelect({ billing, plan })`; Astro and
Elements dispatch `ui:plan-select` with the same detail. A status line announces billing changes and
selections.

Pricing also installs a scoped `interactive-pricing.css`. It sets a display-size price with tabular
figures, check-marked feature lists, a brand ring on the recommended plan, and full-width buttons
aligned to the bottom of each card. Astro imports it from the component and the Elements markup links
it; React applications import it once beside the recipe. Change the `lumen-interactive-pricing__*`
rules to restyle the plans without touching Lumen's component CSS.

The React command-center recipe handles search locally. Arrow Down moves from search to the
first result; arrow keys, Home, and End navigate results; Enter selects the focused command;
Escape returns to search. An empty result explains how to recover.

Astro recipe scripts initialize on `astro:page-load` and release their listeners before a view swap.
Elements recipes require a module bundler to compile the installed `product-blocks.ts` module and
resolve package imports. Native form/label children follow Elements' documented form contract.
Include the Lumen stylesheet once in the application shell.
Mount each recipe once per view and dispose manual `mountProductBlocks` bindings before replacing it.
DOM events are `ui:plan-select`, `ui:onboarding-complete`, and `ui:workspace-command`. Cancel onboarding
completion when a consumer must finish a request before showing its own success/error state. Cancel
`ui:plan-select` to keep the recipe's status line unchanged while your checkout reports progress.

## Optional Motion integration

Install `motion` 14 or 15 only in React applications that need spring, layout, or gesture composition.
Import `LumenMotionConfig`, `MotionButton`, `MotionCard`, and `MotionStack` from
`@santi020k/lumen-react/motion`. The optional entry point wraps public Lumen components and preserves
native semantics and tokens. The configuration fixes `reducedMotion="user"`; MotionButton removes
hover/tap transforms for reduced motion. Use Motion's `AnimatePresence`, `LayoutGroup`, and motion
values directly rather than introducing a second state model.

```tsx
import { LumenMotionConfig, MotionButton } from '@santi020k/lumen-react/motion'

;<LumenMotionConfig transition={{ type: 'spring', stiffness: 360, damping: 30 }}>
  <MotionButton whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
    Save
  </MotionButton>
</LumenMotionConfig>
```

The integration uses the public API that Motion 14 and 15 share, checked against the installed
Motion 15 types. See the official
[Motion component documentation](https://motion.dev/docs/react-motion-component) and
[release notes](https://motion.dev/changelog). SDK code is not imported by the ordinary Lumen entry.

## Optional Rive integration

Install `@rive-app/canvas@^2.44.0` in applications using licensed `.riv` assets. Import
`createLumenRiveController` from `@santi020k/lumen-core/rive` only on the client when needed.
Supply a canvas, asset URL, and state-machine name. The controller uses current data binding with
`autoBind`, not deprecated state-machine inputs. `setValue(path, value)` accepts finite numbers,
booleans, and strings; `trigger(path)` activates a bound trigger. Missing or incompatible properties
return false. Playback is opt-in and pauses for hidden documents and reduced motion.

```ts
import { createLumenRiveController } from '@santi020k/lumen-core/rive'

const controller = createLumenRiveController({
  canvas,
  src: '/illustrations/workspace.riv',
  stateMachine: 'Workspace',
  onStatus: status => {
    fallback.hidden = status === 'ready'
  }
})
// After ready, update a data-bound property and explicitly start playback.
controller.setValue('progress', 0.5)
controller.play()
// On unmount, disconnect, or Astro view swap:
controller.destroy()
```

Keep a meaningful static fallback and use external semantic controls for important actions.
Handle `loading`, `ready`, `error`, and `destroyed` status; the library does not expose sensitive loader
errors to users. Consumer assets and WASM hosting remain application-owned. Configure the SDK's
runtime loader when a project requires self-hosted WASM or restrictive CSP; do not assume a CDN is
permitted. See [Rive's web runtime documentation](https://rive.app/docs/runtimes/web/web-js) and
[current release notes](https://github.com/rive-app/rive-wasm/releases).

## Performance boundaries

Standard visual effects use CSS. Pointer effects share at most one pending frame per surface;
keyed motion measures only direct keyed children; chart motion visits only explicitly keyed SVG marks.
Avoid motion wrappers on thousands of elements: window large datasets and animate only visible marks.
Decorative effects should be applied selectively, especially on scrolling/mobile pages.
Optional SDKs have their own bundle/runtime cost; load them only on routes that use them.
The repository's selective-import and bundle-size checks remain the package performance gates.
