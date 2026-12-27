import { checkBundleSize } from './lib/bundle-size.mjs'

// Catalog sizes are reported as the component surface grows. Focused modules and
// selective consumer bundles retain enforced limits; see CONTRIBUTING.md.
const measurements = [
  // 7ac2ff6f7 formatting (+469 raw bytes), the 426042152 reduced-motion zoom fit (+230), and the
  // 7ef2dd51f zoom toolbar with country chips (+3,114), each with a changeset. Lumen 7.1 adds the canvas
  // layer of animated="assemble" with its print and forced-colors fallbacks (+655), then planned and done
  // routes, their room in the land and the lines a canvas draws instead (+870).
  { file: 'packages/lumen/styles/world-map.css', gzip: 2_350, packageName: '@santi020k/lumen', raw: 9_200 },
  { file: 'packages/core/dist/world-map-pan.js', gzip: 1_000, packageName: '@santi020k/lumen-core', raw: 3_000 },
  { file: 'packages/core/dist/world-map-navigation.js', gzip: 1_000, packageName: '@santi020k/lumen-core', raw: 3_000 },
  { file: 'packages/core/dist/world-map-zoom.js', gzip: 1_000, packageName: '@santi020k/lumen-core', raw: 3_000 },
  {
    file: 'packages/core/dist/world-map-data.generated.js',
    gzip: 85_000,
    packageName: '@santi020k/lumen-core',
    raw: 225_000
  },
  // tsc keeps source line breaks here; 7ac2ff6f7 formatting alone moved it from 13,981 to 14,369 raw bytes.
  // Lumen 7.1 loads the dot module for animated="assemble" and stops it on removal: 15,337 raw bytes. Routes,
  // and countries and markers that update without a new map, take it to 20,486.
  {
    file: 'packages/elements/dist/components/world-map.js',
    gzip: 4_700,
    packageName: '@santi020k/lumen-elements',
    raw: 21_000
  },
  { file: 'packages/core/dist/motion.js', gzip: 1_500, packageName: '@santi020k/lumen-core', raw: 4_500 },
  // 7ac2ff6f7 formatting and lint comments (+600 raw bytes) and the b90ac3742 reveal mask fix (+508, with a changeset).
  { file: 'packages/lumen/styles/motion.css', gzip: 1_150, packageName: '@santi020k/lumen', raw: 4_900 },
  { file: 'packages/lumen/styles/route-motion.css', gzip: 1_600, packageName: '@santi020k/lumen', raw: 7_500 },
  { file: 'packages/lumen/styles/page-transitions.css', gzip: 700, packageName: '@santi020k/lumen', raw: 1_800 },
  {
    file: 'packages/elements/dist/consumer-behaviors.js',
    gzip: 1_100,
    packageName: '@santi020k/lumen-elements',
    raw: 3_000
  },
  // Lumen 7.1 loads the dot modules on demand: the binder and engine, then one module per component.
  // dot-model holds the math they share with the native adapters.
  // The 7.1 measurements below use revision 226710ff7, with about 5% headroom for each limit.
  // The binder exports touch previews alongside the drawing loaders (2,952 raw and 988 gzip bytes).
  { file: 'packages/core/dist/dots.js', gzip: 1_040, packageName: '@santi020k/lumen-core', raw: 3_100 },
  // The clock adapts detail to frame time (5,932 raw and 2,212 gzip bytes).
  { file: 'packages/core/dist/dot-clock.js', gzip: 2_320, packageName: '@santi020k/lumen-core', raw: 6_250 },
  // The shared engine handles tap ripples and motion preferences (11,811 raw and 3,921 gzip bytes).
  { file: 'packages/core/dist/dot-engine.js', gzip: 4_120, packageName: '@santi020k/lumen-core', raw: 12_400 },
  { file: 'packages/core/dist/dot-model.js', gzip: 5_000, packageName: '@santi020k/lumen-core', raw: 14_600 },
  { file: 'packages/core/dist/dot-status-lattice.js', gzip: 950, packageName: '@santi020k/lumen-core', raw: 2_550 },
  // Field patterns track pointer position and limit active ripples (7,444 raw and 2,574 gzip bytes).
  { file: 'packages/core/dist/dot-field.js', gzip: 2_700, packageName: '@santi020k/lumen-core', raw: 7_800 },
  { file: 'packages/core/dist/dot-surface.js', gzip: 2_050, packageName: '@santi020k/lumen-core', raw: 5_950 },
  // Interactive shapes respond to taps (9,239 raw and 3,104 gzip bytes).
  { file: 'packages/core/dist/dot-shape.js', gzip: 3_260, packageName: '@santi020k/lumen-core', raw: 9_700 },
  { file: 'packages/core/dist/dot-map.js', gzip: 4_700, packageName: '@santi020k/lumen-core', raw: 14_850 },
  { file: 'packages/core/dist/dot-route-model.js', gzip: 1_450, packageName: '@santi020k/lumen-core', raw: 3_550 },
  // The veil returns keyboard focus to the toggle (7,570 raw and 2,439 gzip bytes).
  { file: 'packages/core/dist/dot-veil.js', gzip: 2_560, packageName: '@santi020k/lumen-core', raw: 7_950 },
  { file: 'packages/core/dist/dot-veil-model.js', gzip: 1_550, packageName: '@santi020k/lumen-core', raw: 3_750 },
  { file: 'packages/core/dist/dot-image.js', gzip: 4_150, packageName: '@santi020k/lumen-core', raw: 13_650 },
  { file: 'packages/core/dist/dot-progress.js', gzip: 2_750, packageName: '@santi020k/lumen-core', raw: 8_400 },
  { file: 'packages/core/dist/dot-progress-model.js', gzip: 610, packageName: '@santi020k/lumen-core', raw: 1_300 },
  { file: 'packages/core/dist/dot-globe.js', gzip: 5_120, packageName: '@santi020k/lumen-core', raw: 17_350 },
  { file: 'packages/core/dist/dot-globe-model.js', gzip: 1_410, packageName: '@santi020k/lumen-core', raw: 4_100 },
  {
    file: 'packages/core/dist/dot-globe-land.generated.js',
    gzip: 2_600,
    packageName: '@santi020k/lumen-core',
    raw: 6_200
  },
  {
    file: 'packages/core/dist/dot-globe-places.generated.js',
    gzip: 4_050,
    packageName: '@santi020k/lumen-core',
    raw: 9_850
  },
  { file: 'packages/core/dist/dot-flow.js', gzip: 2_900, packageName: '@santi020k/lumen-core', raw: 8_550 },
  { file: 'packages/core/dist/dot-flow-model.js', gzip: 1_100, packageName: '@santi020k/lumen-core', raw: 2_550 },
  // Chart exploration supports touch and screen readers (15,319 raw and 4,477 gzip bytes).
  { file: 'packages/core/dist/dot-chart.js', gzip: 4_700, packageName: '@santi020k/lumen-core', raw: 16_100 },
  { file: 'packages/core/dist/dot-chart-model.js', gzip: 1_720, packageName: '@santi020k/lumen-core', raw: 4_650 },
  // Wave playback keeps the focused slider stable during updates (11,307 raw and 3,650 gzip bytes).
  { file: 'packages/core/dist/dot-wave.js', gzip: 3_830, packageName: '@santi020k/lumen-core', raw: 11_850 },
  { file: 'packages/core/dist/dot-wave-options.js', gzip: 810, packageName: '@santi020k/lumen-core', raw: 1_750 },
  { file: 'packages/core/dist/dot-regions.js', gzip: 2_350, packageName: '@santi020k/lumen-core', raw: 6_450 },
  { file: 'packages/core/dist/dot-status.js', gzip: 750, packageName: '@santi020k/lumen-core', raw: 1_750 },
  { file: 'packages/core/dist/motion-pause.js', gzip: 1_250, packageName: '@santi020k/lumen-core', raw: 3_500 },
  { file: 'packages/react/dist/dots.js', gzip: 1_800, packageName: '@santi020k/lumen-react', raw: 5_600 },
  { file: 'packages/react/dist/dot-views.js', gzip: 2_780, packageName: '@santi020k/lumen-react', raw: 10_500 },
  {
    file: 'packages/elements/dist/components/dots.js',
    gzip: 3_050,
    packageName: '@santi020k/lumen-elements',
    raw: 13_500
  },
  {
    file: 'packages/elements/dist/components/dot-views.js',
    gzip: 4_400,
    packageName: '@santi020k/lumen-elements',
    raw: 20_900
  },
  { file: 'packages/astro/runtime/controllers/dots.ts', gzip: 500, packageName: '@santi020k/lumen-astro', raw: 900 },
  {
    file: 'packages/astro/runtime/controllers/dot-veil.ts',
    gzip: 1_000,
    packageName: '@santi020k/lumen-astro',
    raw: 2_100
  },
  { file: 'packages/core/dist/chart-activation.js', gzip: 1_300, packageName: '@santi020k/lumen-core', raw: 4_500 },
  { file: 'packages/react/dist/chart-recipes.js', gzip: 700, packageName: '@santi020k/lumen-react', raw: 1_800 },
  {
    file: 'packages/elements/dist/chart-activation.js',
    gzip: 1_500,
    packageName: '@santi020k/lumen-elements',
    raw: 5_000
  },
  { file: 'packages/core/dist/virtual-window.js', gzip: 2_200, packageName: '@santi020k/lumen-core', raw: 7_000 },
  { file: 'packages/core/dist/virtual-collection.js', gzip: 2_500, packageName: '@santi020k/lumen-core', raw: 9_000 },
  { file: 'packages/react/dist/virtual-list-data.js', gzip: 2_000, packageName: '@santi020k/lumen-react', raw: 6_000 },
  // Lumen 7 splits the flag artwork into one module per region, which browsers load on demand. The
  // loader map and the largest flag (Diego Garcia, 3,772 raw bytes) bound what a phone input fetches.
  // About half of the loader's raw size is documentation comments, which bundlers strip.
  { file: 'packages/core/dist/phone-flags.js', gzip: 800, packageName: '@santi020k/lumen-core', raw: 2_000 },
  {
    file: 'packages/core/dist/phone-flag-loaders.generated.js',
    gzip: 2_000,
    packageName: '@santi020k/lumen-core',
    raw: 15_000
  },
  {
    file: 'packages/core/dist/phone-flags/dg.generated.js',
    gzip: 3_300,
    packageName: '@santi020k/lumen-core',
    raw: 4_200
  },
  // Lumen 7 also loads the phone engine, libphonenumber-js with its metadata (about 53 KB gzip), on
  // demand. A browser phone field loads these first: the loader, country helpers and calling codes.
  { file: 'packages/core/dist/phone-loader.js', gzip: 700, packageName: '@santi020k/lumen-core', raw: 1_400 },
  // 4020e294f shares Backspace and caret handling across phone fields. The country helpers grew
  // from 3,097 raw and 1,136 gzip bytes to 4,684 raw and 1,639 gzip bytes. Allow about 5% headroom.
  { file: 'packages/core/dist/phone-countries.js', gzip: 1_725, packageName: '@santi020k/lumen-core', raw: 4_920 },
  {
    file: 'packages/core/dist/phone-countries.generated.js',
    gzip: 1_600,
    packageName: '@santi020k/lumen-core',
    raw: 4_200
  },

  // Option objects, the clear button and no-match message (805514802, df01d5993) and select mode
  // (3e0214748) took React to 12,757 raw and 3,602 gzip bytes and core to 15,289 raw and 3,866 gzip
  // bytes. Timing result announcements around rendering (4224534fa) brought core to 16,395 raw
  // and 4,229 gzip bytes.
  { file: 'packages/react/dist/combobox.js', gzip: 3_800, packageName: '@santi020k/lumen-react', raw: 13_400 },
  { file: 'packages/core/dist/combobox.js', gzip: 4_440, packageName: '@santi020k/lumen-core', raw: 17_200 },
  { file: 'packages/core/dist/virtual-list.js', gzip: 2_200, packageName: '@santi020k/lumen-core', raw: 7_000 },
  { file: 'packages/react/dist/virtual-list.js', gzip: 1_000, packageName: '@santi020k/lumen-react', raw: 3_000 },
  { file: 'packages/react/dist/rich-text-editor.js', gzip: 2_500, packageName: '@santi020k/lumen-react', raw: 10_000 },
  // 80bc1d141 added expandable records, a selection column and multi-sort: 9,173 to 13,223 raw bytes.
  // v6 table polish (record slots, secondary folds, loading and empty rows, sticky-header regions)
  // took it to 17,149 raw and 5,072 gzip bytes; the budget keeps about 5% headroom.
  { file: 'packages/react/dist/data-table.js', gzip: 5_300, packageName: '@santi020k/lumen-react', raw: 18_000 },
  { file: 'packages/react/dist/floating-panel.js', gzip: 2_100, packageName: '@santi020k/lumen-react', raw: 7_000 },
  // 258bacad5 imports the FilterBar close icon granularly instead of the whole catalog: 2,078 raw bytes.
  { file: 'packages/react/dist/dashboard.js', gzip: 800, packageName: '@santi020k/lumen-react', raw: 2_200 },
  { file: 'packages/react/dist/change-summary.js', gzip: 550, packageName: '@santi020k/lumen-react', raw: 1_500 },
  { file: 'packages/elements/dist/chart-html.js', gzip: 4_300, packageName: '@santi020k/lumen-elements', raw: 20_000 },
  // defineLumenElements loads these on demand: 11,042 and 3,946 gzip bytes in December 2026.
  {
    file: 'packages/elements/dist/chart-elements.js',
    gzip: 12_000,
    packageName: '@santi020k/lumen-elements',
    raw: 68_000
  },
  {
    file: 'packages/elements/dist/phone-elements.js',
    gzip: 4_400,
    packageName: '@santi020k/lumen-elements',
    raw: 21_000
  },
  {
    file: 'packages/astro/runtime/controllers/data-table.ts',
    gzip: 1_450,
    packageName: '@santi020k/lumen-astro',
    raw: 4_500
  },
  { file: 'packages/astro/runtime/UIPrimitives.astro', kind: 'catalog', packageName: '@santi020k/lumen-astro' },
  {
    file: 'packages/astro/runtime/controllers/back-to-top.ts',
    gzip: 1_400,
    packageName: '@santi020k/lumen-astro',
    raw: 4_000
  },
  {
    file: 'packages/astro/runtime/controllers/marquee.ts',
    gzip: 700,
    packageName: '@santi020k/lumen-astro',
    raw: 1_800
  },
  {
    file: 'packages/astro/runtime/controllers/motion.ts',
    gzip: 1_900,
    packageName: '@santi020k/lumen-astro',
    raw: 6_200
  },
  {
    file: 'packages/astro/runtime/controllers/share-links.ts',
    gzip: 900,
    packageName: '@santi020k/lumen-astro',
    raw: 2_400
  },
  {
    file: 'packages/astro/runtime/controllers/dialogs.ts',
    gzip: 2_000,
    packageName: '@santi020k/lumen-astro',
    raw: 6_000
  },
  // 6cfff7959 clears the pending scroll-progress mark after the first update: 1,508 gzip bytes.
  {
    file: 'packages/astro/runtime/controllers/document-navigation.ts',
    gzip: 1_600,
    packageName: '@santi020k/lumen-astro',
    raw: 5_000
  },
  // 7ac2ff6f7 formatting alone moved this source from 2,963 to 3,053 raw bytes.
  {
    file: 'packages/astro/runtime/controllers/file-upload.ts',
    gzip: 1_100,
    packageName: '@santi020k/lumen-astro',
    raw: 3_300
  },
  // 7ac2ff6f7 split the inline imports into lint-clean helpers (979 to 1,356 raw bytes) with no behavior change.
  {
    file: 'packages/astro/runtime/controllers/optional-media.ts',
    gzip: 500,
    packageName: '@santi020k/lumen-astro',
    raw: 1_500
  },
  {
    file: 'packages/astro/runtime/controllers/comparison-reset.ts',
    gzip: 400,
    packageName: '@santi020k/lumen-astro',
    raw: 800
  },
  {
    file: 'packages/astro/runtime/controllers/image-comparison.ts',
    gzip: 900,
    packageName: '@santi020k/lumen-astro',
    raw: 2_000
  },
  { file: 'packages/lumen/styles.css', kind: 'catalog', packageName: '@santi020k/lumen' },
  { file: 'packages/react/dist/components.js', kind: 'catalog', packageName: '@santi020k/lumen-react' },
  {
    file: 'packages/react/dist/hooks.js',
    kind: 'catalog',
    packageName: '@santi020k/lumen-react',
    relatedFiles: [
      'packages/react/dist/toast-context.js',
      'packages/react/dist/toast-provider.js',
      'packages/react/dist/select-form.js'
    ]
  },
  { file: 'packages/elements/dist/define.js', kind: 'catalog', packageName: '@santi020k/lumen-elements' },
  {
    label: 'React ImageComparison consumer',
    contents: "export { ImageComparison } from '@santi020k/lumen-react/components/image-comparison'",
    resolveDirectory: 'packages/react',
    packageName: '@santi020k/lumen-react',
    raw: 5_500,
    gzip: 2_500
  },
  // Internal icons use granular icon data. A name lookup here pulled the whole icon catalog (172 KB gzip).
  // ThemeToggle includes 2,850 bytes of living-icon.js in its 10,113 raw bytes (4,007 gzip).
  {
    label: 'React ThemeToggle consumer',
    contents: "export { ThemeToggle } from '@santi020k/lumen-react'",
    resolveDirectory: 'packages/react',
    packageName: '@santi020k/lumen-react',
    raw: 10_600,
    gzip: 4_210
  },
  // Each of these drew a built-in icon by name; with the catalog the four came to about 180 KB gzip apiece.
  // The four controls include living-icon.js (2,877 bytes) and liquid-button.js (969 bytes).
  // Together the controls measure 57,708 raw and 20,358 gzip bytes.
  {
    label: 'React Code, DatePicker, FileUpload and PasswordField consumer',
    contents: "export { Code, DatePicker, FileUpload, PasswordField } from '@santi020k/lumen-react'",
    resolveDirectory: 'packages/react',
    packageName: '@santi020k/lumen-react',
    raw: 60_600,
    gzip: 21_380
  },
  {
    label: 'Elements VirtualList consumer',
    contents:
      "import { defineLumenVirtualList } from '@santi020k/lumen-elements/components/virtual-list'; defineLumenVirtualList()",
    resolveDirectory: 'packages/elements',
    packageName: '@santi020k/lumen-elements',
    raw: 9_000,
    gzip: 3_500
  }
]

await checkBundleSize(measurements)
