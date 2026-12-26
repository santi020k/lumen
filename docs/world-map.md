# WorldMap

<!-- cspell:words hecho latitud longitud Machu Picchu planeado Viajes -->

WorldMap is a reusable SVG visualization for travel, coverage, or geographic storytelling. The
consumer owns country selection, labels, destination metadata, and navigation. Lumen provides the
map appearance and accessible interaction; it does not fetch data, track visitors, or infer visits.

```astro
---
import { UIPrimitives, WorldMap } from '@santi020k/lumen-astro'
import { lumenWorldMapCountries } from '@santi020k/lumen-core/world-map-data'
---

<WorldMap
  countries={lumenWorldMapCountries}
  label="Countries I have visited"
  highlightedCountries={['CO', 'JP', 'PT']}
  markers={[{ id: 'tokyo', label: 'Tokyo', latitude: 35.68, longitude: 139.69 }]}
/>
<UIPrimitives />
```

Import the world dataset explicitly. It is never included by the core, Astro, React, or Elements
root exports. The component has no mapping dependency and makes no runtime network requests.
Custom `countries` can supply a subset or alternative SVG geometry using the documented 1000 × 400
equirectangular projection. See [map data provenance](../maps/README.md) for the dataset, license,
coordinate bounds, generator, and territory conventions. Small countries remain selectable through
the country chooser even when their shapes are too small to tap comfortably.

Use `initialView="highlighted"` (Elements: `initial-view="highlighted"`) to start fitted to the
highlighted country geometry. The Fit highlighted countries button repeats the fit; an empty set
leaves the full world visible. Add a localized `fit` label through `zoomLabels`.

Hold Ctrl or Cmd while scrolling over the map to zoom toward the cursor. Ordinary scrolling remains
available for navigation. Browsers that report trackpad pinch as Ctrl-wheel use the same behavior.

Zoom controls are enabled by default: zoom from 100% to 800% in 50% steps, zoom out, or reset.
Drag an enlarged map with a mouse or pen to pan without changing the country selection.
The focused viewport supports native keyboard scrolling; touch and trackpad scrolling also let you
explore an enlarged map. Controls preserve the center while changing scale and stop at both limits.
Set `zoomable={false}` (Elements: `zoomable="false"`) to hide the controls. Localize their accessible
names with `zoomLabels={{ zoomIn: 'Acercar', zoomOut: 'Alejar', reset: 'Restablecer', level: 'Zoom',
viewport: 'Mapa' }}` or Elements `zoom-labels` JSON. Country selection remains independent of zoom.

Use `variant="solid"` for filled country silhouettes; `dotted` is the default. Set `interactive={false}`
for a display-only map, and `animated={false}` to stop entrance and marker animations. Reduced-motion
preferences always disable animation. Highlighted country names remain visible without JavaScript
in Astro, and markers have a screen-reader list outside the SVG image. The Astro chooser becomes
available when `UIPrimitives` enhances the page.

## Assembling dots

Set `animated="assemble"` on a dotted map to gather its dots from loose positions when it first
scrolls into view. Highlighted countries keep their color, and selecting a country sends one
ripple out from it. The dots land exactly on the SVG pattern, which stays in place without JavaScript,
in forced colors and under reduced motion. A solid map treats `assemble` as `true`. In Dioxus, set
`entrance: WorldMapEntrance::Assemble`.

```astro
<WorldMap
  animated="assemble"
  countries={lumenWorldMapCountries}
  highlightedCountries={['CO', 'JP', 'PT']}
  label="Countries I have visited"
/>
```

## Routes

Set `routes` to draw lines between places, such as trips that are planned or done:

```astro
<WorldMap
  countries={lumenWorldMapCountries}
  label="My trips"
  routes={[
    { from: 'CO', to: 'JP' },
    { from: 'CO', to: 'PT', status: 'done' },
    {
      from: { label: 'Bogotá', latitude: 4.71, longitude: -74.07 },
      to: { label: 'Cusco', latitude: -13.53, longitude: -71.97 },
      label: 'Hike to Machu Picchu'
    }
  ]}
/>
```

- `from` and `to` take a country ID, or a coordinate with an optional `label`. A country ID must be
  in `countries`.
- `status` is `planned` by default and draws a dotted line. `done` draws a solid one, so the status
  doesn't depend on color.
- `label` names the route in place of its two places.
- `id` is optional. Without one, a route gets an ID from its places, such as `CO-JP`.

Each line bends toward the top of the map, and the land under it gives way so it stays visible over
a highlighted country. The way back, or another trip between the same places, takes its own curve.
Routes never wrap around the edge of the map: a route from Fiji to Samoa crosses all of it.

Routes work in both variants and need no JavaScript in Astro. They are still unless you [set them in
motion](#moving-routes), and they don't react to the pointer, so a press selects the country below.
Screen readers get a list with one sentence for each route, such as "Colombia to Japan, planned".
Country names come from `labels`, and `routeLabels` translates the rest:

```tsx
routeLabels={{
  list: 'Viajes',
  planned: 'planeado',
  done: 'hecho',
  route: 'De {from} a {to}, {status}',
  labeled: '{label}, {status}',
  coordinates: 'latitud {latitude}, longitud {longitude}'
}}
```

`coordinates` names a coordinate without a label. A route is dropped when a country is missing, a
coordinate is outside the map, both ends are the same place, the status is unknown, or its ID is
already taken. The map reads the first 300 entries.

Elements takes the `routes` property or JSON attribute, and `route-labels` JSON. New `routes`,
`markers` or `countries` keep the zoom, the selection and the keyboard focus.

### Moving routes

Set `animated="assemble"` on a dotted map to move its routes too:

- The dots of a planned route drift slowly from `from` to `to`.
- A new route draws from its start. On the first view it waits until the land has arrived.
- When the `status` of a route changes to `done`, its dots settle into a solid line and one ripple
  leaves its end. A done route is still.

```tsx
;<WorldMap
  animated="assemble"
  countries={lumenWorldMapCountries}
  label="My trips"
  routes={[{ from: 'CO', to: 'JP', status: hasLanded ? 'done' : 'planned' }]}
/>
```

A map without planned routes stops drawing once the land, the lines and any ripple have settled, so it
costs nothing at rest. Planned routes keep it drawing, at about 30 frames a second, while the map is on
screen. It stops off screen and in hidden tabs. Planned routes have no end, so give the page a
[pause control](visual-interactions.md#pause-motion).

Reduced motion, print, forced colors and pages without JavaScript show the complete lines. A solid map
has no moving routes.

## Colors and localization

Customize colors on the map or an ancestor:

```css
.travel-map {
  --ui-world-map-land: #c5c9cf;
  --ui-world-map-highlight: #167d61;
  --ui-world-map-marker: #d34f27;
  --ui-world-map-route-done: #0f5c47;
  --ui-world-map-route-planned: #8a5a00;
  --ui-world-map-surface: #f7faf9;
}
```

Map styling is loaded automatically by the normal Lumen stylesheet and can also be imported from
`@santi020k/lumen/styles/world-map.css` alongside the foundation styles. Defaults follow Lumen's semantic theme tokens. `labels={{ CO: 'Colombia', JP: '日本' }}` overrides
country names. Localize `label`, `listLabel`, optional figure copy, and marker labels in the consumer.
Country codes are trimmed, uppercased, and deduplicated; unknown highlighted codes are dropped.
Markers require unique IDs, nonempty labels, and finite coordinates within longitude −180…180 and
the visible latitude band −60…84. Invalid markers are dropped. Antarctica is excluded.

React uses the same props, plus `onCountrySelect(detail)` and controlled `selectedCountry` or
uncontrolled `defaultSelectedCountry`. Import `WorldMap` from `@santi020k/lumen-react` or its granular
`components/world-map` export. Import the dataset separately from core as above.

Use `onSelectedCountryChange(countryId)` for controlled selection requests, including clearing.
Store the requested ID in `selectedCountry`; use `''` for a controlled empty selection.
The map retains the host's value until it accepts a request. `onCountrySelect(detail)` continues
to report only nonempty country selections, so existing detail callbacks keep their contract.

Astro and Elements emit a bubbling `ui:world-map-select` event when a different country is selected:
`{ countryId, highlighted, label }`. The consumer decides whether to open a travel entry or update
other UI. Hover labels are decorative; the labeled country picker provides the keyboard path. Astro enhances it with Lumen Select.

For Web Components, register only the map when desired:

```ts
import { defineLumenWorldMap, LumenWorldMapElement } from '@santi020k/lumen-elements/components/world-map'
import { lumenWorldMapCountries } from '@santi020k/lumen-core/world-map-data'
import '@santi020k/lumen-elements/styles.css'

defineLumenWorldMap()
const map = document.querySelector('lumen-world-map')
if (map instanceof LumenWorldMapElement) {
  map.countries = lumenWorldMapCountries
  map.highlightedCountries = ['CO', 'JP', 'PT']
}
```

```html
<lumen-world-map label="Countries I have visited" variant="dotted"></lumen-world-map>
```

Elements supports `countries`, `highlightedCountries`, `markers`, `routes`, and `labels` properties,
or JSON attributes (`countries`, `highlighted-countries`, `markers`, `routes`, `labels`). Prefer
properties for large geometry. Use `selectedCountry` or `selected-country`, `list-label`, `variant`,
`interactive="false"`, and `animated="false"`. Malformed JSON becomes an empty collection. Assign
properties after registration. Content inside the element is replaced by its renderer; put headings
and captions outside it and provide an authored fallback for JavaScript-disabled pages.

See the [navigation guide](https://lumen.santi020k.com/docs/web/world-map) and
[destination examples](https://lumen.santi020k.com/docs/web/world-map/destinations) for live regional usage.
