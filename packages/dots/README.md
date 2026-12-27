# @santi020k/lumen-dots

Put a Lumen Dot Studio animation behind any element on a web page with one function. The package is a
single ES module with no dependencies and no stylesheet, and importing it changes nothing until you
call `mountDots` or `bindDotScroll`.

It runs the same renderer as Lumen's dot components. Keep your existing Lumen imports if you
already use an adapter. Native apps continue to use Lumen's platform packages.

## Install

```sh
pnpm add @santi020k/lumen-dots
```

## Use

Use a bundler that resolves npm imports. Give the host element a height, then mount the scene
after the element exists.

```html
<section id="hero" style="height: 24rem">
  <h1>Hello</h1>
</section>

<script type="module">
  import { mountDots } from '@santi020k/lumen-dots'

  const stop = mountDots(document.getElementById('hero'), { pattern: 'galaxy' })
  // Later, when the section is removed
  // stop()
</script>
```

`mountDots(element, config)` adds a canvas behind the element's content and returns a function that
removes it. The element keeps its children and its event listeners. The canvas ignores the pointer, so
links, buttons and text inside the element still work.

Give the element a size. The animation fills it and follows it when it resizes.

## Config

Choose a scene or a project.

- A single scene, such as `{ pattern: 'text', text: 'Lumen', colors: ['#9281ff', '#60efe4'] }`.
- A Studio project with up to six `scenes` played in turn, up to three background `layers` and a
  `playback` of `loop`, `reverse`, `ping-pong` or `once`.
- Either one encoded as JSON. The Studio project file uses its own format. Paste a share link into the [web guide](https://dots.santi020k.com/docs#web) to get a ready-to-use example.

```js
mountDots(element, {
  scenes: [{ pattern: 'text', text: 'Hi' }, { pattern: 'heart' }],
  layers: [{ pattern: 'starfield', opacity: 0.4 }],
  playback: 'ping-pong'
})
```

Image scenes made in Studio carry up to 20,000 colored dots in `pixels`. Change `exposure` (0.25–3)
or `contrast` (0.5–2) to adjust their colors. Set `saturation` (0–2, default 1) to 0 for gray dots
or above 1 for deeper colors. Raise `cutoff` (0–1) to
hide dark dots. Increase `tint` (0–1) to mix in the scene palette. Use `backdrop` (0–1) to fade
similar colors connected to the edges of a plain background and `dispersion` (0–1) to scatter dots
in the flow direction. `flowDirection` sets that direction in degrees, clockwise from 0 (right) to
360. `flow` (0–1) sends a gentle wave through the dots in the same direction and completes each
loop where it started. Both default to 0. They are separate from `direction`, which only steers scene
transitions. Use `brilliance` (0–1) to brighten the centers of round dots. Increase `bloom`
(0–1) to surround the brightest areas with light. Both default to zero. `bloomTint` (0–1, default 1)
controls how the light blends. At 0 it follows local colors. At 1 it uses the last palette color.
For a monochrome image layer, set `saturation`, `bloomTint` and `brilliance` to 0.
These adjustments leave the sampled colors and positions intact.

Choose **Image → Afterglow** in Studio before choosing your photo. Portraits with side lighting
and a plain wall work well. Landscapes, rooms and other photos keep their full frame, including a
varied background. Afterglow starts with a subtle rightward flow of 22%. The project stores the
finished dots and remembers `imageStyle` (`photo` or `afterglow`) for the next import. Changing
that field alone leaves the artwork intact.

The Studio **Image palette** menu offers Original, Gold, Ultraviolet, Monochrome and Custom. Each choice
only sets `colors`, `tint`, `saturation` and `bloomTint`, so every value stays editable. Any edit
shows as Custom, and Original restores the import look.

Every field is optional. Lumen supplies defaults and clamps numeric values to their ranges.
Config text longer than 1,800,000 characters, or an object that
can't become JSON, draws the default scene. The TypeScript types (`DotsScene`, `DotsProject`,
`DotsConfig` and the option unions) list every field.

Calling `mountDots` again on the same element replaces the earlier animation.

## Motion and pausing

- The animation stops while the element is off screen or the tab is hidden.
- It holds a still frame when the visitor asks for reduced motion, when the element or an ancestor
  has `data-ui-motion="reduce"`, or while the element has a `data-paused` attribute.
- Pointer movement and taps disturb the dots unless motion is reduced. Taps never block scrolling.

## Assembly and scroll timing

A mounted element reads its `data-assembly` attribute on every frame. The value runs from 0, where
the dots are scattered or hidden, to 1, where the artwork is fully formed. Without the attribute the
artwork is fully formed. Under reduced motion it stays at 1 whatever the attribute says.

`bindDotScroll(root, update)` reports a load intro and the reader's progress through sections. It
draws nothing and returns a cleanup function. Together they let a ribbon gather as the page loads.

```html
<main id="story">
  <div id="stage" style="position: fixed; inset: 0; z-index: -1"></div>
  <section data-dot-stop>Intro</section>
  <section data-dot-stop>Details</section>
</main>

<script type="module">
  import { bindDotScroll, mountDots } from '@santi020k/lumen-dots'

  const stage = document.getElementById('stage')
  const stopDots = mountDots(stage, { pattern: 'ribbon', density: 16800, size: 0.58, glow: 4 })

  const stopScroll = bindDotScroll(document.getElementById('story'), ({ intro, reduced }) => {
    // Ease the linear intro. Reduced motion reports an intro of 1.
    const assembly = reduced ? 1 : 1 - (1 - intro) ** 3

    stage.dataset.assembly = assembly.toFixed(3)
  })

  // Later, when the page is torn down
  // stopScroll()
  // stopDots()
</script>
```

The ribbon pattern accepts a `density` of up to 20,000 dots, the same budget as an image scene.
Other generated patterns stop at 4,000. Higher values are clamped.

- `progress` is a whole number `i` when the top of the `i`th `[data-dot-stop]` inside the root
  meets the top of the viewport. It interpolates between stops, stays at 0 above the first, at the
  last index below the last, and is 0 without stops. `width` and `height` are the viewport size.
- `intro` rises linearly from 0 to 1 over about 1.4 seconds while the root is on screen and the tab
  is visible, so ease it yourself. It finishes within 240 ms once the reader scrolls or when the
  page opens partway down, and never plays again.
- Under reduced motion `intro` is 1 and `reduced` is true. That covers the system setting and
  `data-ui-motion="reduce"` on the root or an ancestor, as set by Lumen's motion toggle. Progress
  still follows the scroll, so show the final state directly. Turning motion back on doesn't replay
  the intro.
- `update` runs in an animation frame and only when a value changed. Scrolling never forces layout.
  Stops are measured when the window, the root, the page or a stop resizes, or when stops are added
  or removed. Nothing runs while the root is off screen or the tab is hidden.
- It reads the window's scroll position and never scrolls or blocks scrolling. It doesn't follow
  scroll containers, `scroll-margin` or sticky headers, so offset those in your renderer.

## Styling

You don't need any CSS. While mounted, `mountDots` sets `position: relative` on a static element and
`isolation: isolate` on the element so the canvas can sit behind the content. The cleanup function
puts back the inline styles and attributes it changed.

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
