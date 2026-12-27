# @santi020k/lumen-dots

Put a Lumen Dot Studio animation behind any element on a web page with one function. The package is a
single ES module with no dependencies and no stylesheet, and importing it changes nothing until you
call `mountDots`, `bindDotScroll` or `DotSequence`.

It runs the same renderer as Lumen's dot components. Keep your existing Lumen imports if you
already use an adapter. Native apps continue to use Lumen's platform packages.

Dense ribbon and image animations without glow or bloom can render in a Web Worker using
OffscreenCanvas. If the browser lacks support or blocks blob workers, playback continues on the
main thread. First frames, seeks, and exports still use the synchronous renderer.

## Quick start

1. Install the package in a project with a bundler that resolves npm imports.

   ```sh
   pnpm add @santi020k/lumen-dots
   ```

2. Give the host element a height. The animation fills it and follows it when it resizes.

   ```html
   <section id="hero" style="height: 24rem">
     <h1>Hello</h1>
   </section>
   ```

3. Mount a scene after the element exists, for example in your browser entry file.

   ```js
   import { mountDots } from '@santi020k/lumen-dots'

   const stop = mountDots(document.getElementById('hero'), { pattern: 'galaxy' })
   ```

You should see swirling dots behind the heading. The canvas ignores the pointer, so links, buttons and
text inside the element keep working, and the element keeps its children and event listeners.

## Use your Studio artwork

1. In [Dot Studio](https://dots.santi020k.com/studio), show the layers you want to include and select **Share**.
2. Paste the entire link into the [web guide](https://dots.santi020k.com/docs/web) and select **Preview scene**.
3. Select **Copy JavaScript** and use that code in place of step 3 above. It targets the same `#hero` element.

Pass the generated configuration to `mountDots`. A share URL and a **Save project** file each use a
different format from the configuration. Keep the project file to reopen your work in Studio with
hidden layers, names and lock states intact.

Anyone with the full share link can read the scene, including sampled images and drawings. Keep
sensitive work in a local project file.

## Config

`mountDots(element, config)` accepts a single scene, a project, or either one encoded as JSON.

To try a sequence, replace the galaxy call in the quick start with this project. It plays up to
six scenes over up to three background layers.

```js
const stop = mountDots(document.getElementById('hero'), {
  scenes: [{ pattern: 'text', text: 'Hi' }, { pattern: 'heart' }],
  layers: [{ pattern: 'starfield', opacity: 0.4 }],
  playback: 'ping-pong'
})
```

- Choose `loop` (default), `reverse`, `ping-pong` or `once` for `playback`.
- Every field is optional. Lumen supplies defaults and clamps numeric values to their ranges.
- `colors` takes up to six `#rrggbb` values.
- `ribbon` accepts a `density` of up to 20,000 dots. Other generated patterns stop at 4,000.
- Config text longer than 1,800,000 characters, or an object that can't become JSON, draws the
  default scene.
- The TypeScript types `DotsScene`, `DotsProject`, `DotsConfig` and the option unions list every field.

### Image settings

Image scenes made in Studio carry up to 20,000 colored dots in `pixels`. These settings change how
those dots look and leave the sampled colors and positions intact.

| Field           | Range                | Default | Effect                                                                                      |
| --------------- | -------------------- | ------- | ------------------------------------------------------------------------------------------- |
| `exposure`      | 0.25–3               | 1       | Brightness                                                                                  |
| `contrast`      | 0.5–2                | 1       | Contrast                                                                                    |
| `saturation`    | 0–2                  | 1       | 0 is gray, above 1 deepens colors                                                           |
| `cutoff`        | 0–1                  | 0       | Hides dots darker than this                                                                 |
| `tint`          | 0–1                  | 0       | Mixes in the scene palette                                                                  |
| `backdrop`      | 0–1                  | 0       | Fades similar colors connected to the edges of a plain background                           |
| `dispersion`    | 0–1                  | 0       | Scatters dots in the flow direction                                                         |
| `flow`          | 0–1                  | 0       | Sends a looping wave through the dots in the flow direction                                 |
| `flowDirection` | 0–360                | 0       | Degrees clockwise from 0 (right). Separate from `direction`, which steers scene transitions |
| `brilliance`    | 0–1                  | 0       | Brightens the centers of round dots                                                         |
| `bloom`         | 0–1                  | 0       | Surrounds the brightest areas with light                                                    |
| `bloomTint`     | 0–1                  | 1       | 0 follows local colors and 1 uses the last palette color                                    |
| `imageStyle`    | `photo`, `afterglow` | —       | Studio's choice for the next import. Changing it alone leaves the artwork intact            |

For a monochrome image layer, set `saturation`, `bloomTint` and `brilliance` to 0.

In Studio, choose **Image → Afterglow** before choosing a photo. Portraits with side lighting and a
plain wall work well. Other photos keep their full frame. Afterglow starts with a subtle rightward
flow of 22%. The **Image palette** menu (Original, Gold, Ultraviolet, Monochrome, Custom) only sets
`colors`, `tint`, `saturation` and `bloomTint`, so every value stays editable. Choose Original to restore the import look.

## Lifecycle

| To                   | Do                                                                            |
| -------------------- | ----------------------------------------------------------------------------- |
| Change the scene     | Call `mountDots` again on the same element. It replaces the earlier animation |
| Hold a still frame   | Set a `data-paused` attribute on the element. Remove it to resume             |
| Remove the animation | Call `stop()` before removing the element. Calling it again does nothing      |

The cleanup removes the canvas and its listeners and restores the inline styles and attributes
`mountDots` changed. In a component framework, mount after the element renders and call the cleanup
on unmount.

The animation also stops by itself while the element is off screen or the tab is hidden. It holds a
still frame when the visitor asks for reduced motion or the element or an ancestor has
`data-ui-motion="reduce"`. Pointer movement and taps disturb the dots unless motion is reduced. Taps
never block scrolling.

## Assembly and scroll timing

A mounted element reads its `data-assembly` attribute on every frame. The value runs from 0, where
the dots are scattered or hidden, to 1, where the artwork is fully formed. Without the attribute the
artwork is fully formed. Under reduced motion it stays at 1 whatever the attribute says.

`bindDotScroll(root, update)` reports a load intro and the reader's progress through the
`[data-dot-stop]` sections inside `root`. It draws nothing and returns a cleanup function.

The ribbon gathers on load and scatters as you scroll from Details to the final section.
Scroll back to bring it together again. With reduced motion it stays fully formed.

```html
<main id="story">
  <div id="stage" style="position: fixed; inset: 0; z-index: -1"></div>
  <section data-dot-stop style="min-height: 100vh">Intro</section>
  <section data-dot-stop style="min-height: 100vh">Details</section>
  <section data-dot-stop style="min-height: 100vh">End</section>
</main>

<script type="module">
  import { bindDotScroll, mountDots } from '@santi020k/lumen-dots'

  const stage = document.getElementById('stage')
  const stopDots = mountDots(stage, { pattern: 'ribbon', density: 16800, size: 0.58, glow: 4 })

  const stopScroll = bindDotScroll(document.getElementById('story'), ({ intro, progress, reduced }) => {
    // Progress reaches 1 at Details and 2 at End.
    const remaining = Math.min(1, 2 - progress)
    const gathered = 1 - (1 - intro) ** 3
    stage.dataset.assembly = String(reduced ? 1 : gathered * remaining)
  })

</script>
```

Call `stopScroll()` and `stopDots()` when removing the story.

The update function receives `{ intro, progress, reduced, width, height }`.

- `progress` is a whole number `i` when the top of the `i`th `[data-dot-stop]` (from 0) meets the
  top of the viewport. It interpolates between stops, stays at 0 above the first and at the last
  index below the last, and is 0 without stops. `width` and `height` are the viewport size.
- `intro` rises linearly from 0 to 1 over about 1.4 seconds while the root is on screen and the tab
  is visible. It finishes within 240 ms once the reader scrolls or when the page opens partway down,
  and never plays again.
- Under reduced motion `intro` is 1 and `reduced` is true. That covers the system setting and
  `data-ui-motion="reduce"` on the root or an ancestor, as set by Lumen's motion toggle. Progress
  still follows the scroll. Turning motion back on doesn't replay the intro.
- `update` runs in an animation frame and only when a value changed. Scrolling never forces layout.
  Stops are measured when the window, the root, the page or a stop resizes, or when stops are added
  or removed. Nothing runs while the root is off screen or the tab is hidden.
- It reads the window's scroll position and never scrolls or blocks scrolling. It doesn't follow
  scroll containers, `scroll-margin` or sticky headers, so offset those in your renderer.

## Scroll transitions

`DotSequence(root, update, options)` builds on `bindDotScroll` for artwork that flies from one
section to the next, such as a wave that becomes a portrait and then lettering. It tells your
renderer which transition to draw and how far it has played. It draws nothing and returns a cleanup
function.

```js
import { DotSequence } from '@santi020k/lumen-dots'

const stop = DotSequence(
  document.getElementById('story'),
  ({ transition, progress, reduced }) => {
    // transition is undefined between flights, or { leg, t } with t between 0 and 1.
    if (transition && !reduced) drawFlight(transition.leg, transition.t)
    else drawScenes(progress)
  },
  // The first flight plays from 10% to 84.5% of the way to stop 1, the second from 1.12 to 1.865.
  {
    transitions: [
      { start: 0.1, end: 0.845 },
      { start: 0.12, end: 0.865 }
    ]
  }
)
```

Supply `drawFlight` and `drawScenes` from your renderer. Call `stop()` when you remove the story.
The update function receives everything `bindDotScroll` sends, with `progress` unchanged for your
other effects, and three more fields.

| Field        | Value                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------ |
| `transition` | `undefined` outside the windows, or `{ leg, t }` with `leg` from 1 and `t` between 0 and 1 |
| `position`   | Transitions played, from 0 to the number of windows. Whole numbers are rests between them  |
| `settling`   | `true` while the transition catches up with the scroll or completes a release              |

- Each entry in `transitions` is a window from `start` to `end` (0–1) within one interval between
  stops. The first entry covers stop 0 to stop 1, the next stop 1 to stop 2. Intervals past the last
  window, including extra sections, have no transition. Without the option each whole interval is
  one transition. Windows outside 0 ≤ `start` < `end` ≤ 1 throw a `TypeError`.
- Regular scrolling drives the transition directly in both directions, so a visitor can scrub it
  slowly. A faster flick eases it to catch up with the page.
- Pause within the first or last 15% of a transition and the artwork eases to that end after
  about 125 ms. Flick toward that end and it continues on the next frame.
  The page itself stays where the visitor left it. Scroll on in the same
  direction and the completed transition waits for the page. Turn back and it follows again.
- A jump of a whole transition or more, such as a link to a later section, finishes or resets every
  transition it passes and eases only within the one it lands in.
- It never scrolls, never blocks scrolling and never moves focus. It animates only while catching
  up, from the readings `bindDotScroll` already takes, so it adds no layout reads.
- Under reduced motion the transition follows the scroll without easing or completing.

## Styling and accessibility

You don't need any CSS. While mounted, `mountDots` sets `position: relative` on a static element and
`isolation: isolate` on the element so the canvas can sit behind the content.

The canvas has `aria-hidden="true"`. Describe any meaning the animation carries in the page itself.

Don't mount on an element whose `data-slot` names a Lumen dot component, such as `dot-signature`;
that slot changes how the dots behave.

## Browser support

Any browser with `ResizeObserver` and `IntersectionObserver`. Where those are missing, or on the
server, `mountDots` draws nothing and returns a cleanup function that does nothing.
On the server `bindDotScroll` also returns a cleanup that does nothing. Without the observers it
still follows scroll and window resizes, but treats the root as always on screen.

## License

MIT
