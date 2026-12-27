// Parity cases for the lumen-dioxus motion group: dots, the motion toggle, reveals, effects, marquee,
// scroll motion, text motion, animated numbers, and brand decoration. Rendered by
// scripts/generate-dioxus-fixtures.mjs into packages/dioxus/tests/fixtures/motion.json and checked
// by tests/parity_motion.rs.
// cspell:words Ahorro Escuchar España hecho llegar Lluvia Machu Otra Pausar Picchu Presupuesto
// cspell:words Grabar mensaje Respuestas Rutas Todas Vuelos
const dotStatusPatterns = ['ripple', 'orbit', 'scan']
const dotStatusSizes = ['sm', 'md', 'lg']

const dotChartData = [
  { answer: 'yes', city: 'Bogotá', label: 'Ana "A"' },
  { answer: 'no', city: 'Lima', label: 'Luis' },
  { answer: 'yes', city: 'Quito', pending: true },
  { answer: null, city: 'Lima' },
  { answer: 'maybe <later>', city: '', label: 'Eva' }
]

const dotFlowSources = [
  { label: 'Salary', value: 3200, valueLabel: '€3,200' },
  { label: 'Refund', status: 'pending', value: 140.5 },
  { label: ' ', value: 9 }
]

const dotFlowTargets = [
  { id: 'home', label: 'Rent', value: 1100 },
  { label: 'Food', value: 480 },
  { label: 'Food', value: 1 / 3 },
  { label: 'Nothing', value: 0 }
]

const dotGlobeRoutes = [
  { from: 'co', status: 'done', to: 'JP' },
  { from: 'CO', to: 'ES' },
  { from: { latitude: 4.6097, longitude: -74.0817 }, to: { label: 'Oslo', latitude: 59.91, longitude: 10.75 } },
  { from: 'CO', id: 'trip', label: 'Machu Picchu', status: 'done', to: 'PE' },
  { from: 'CO', id: 'trip', to: 'AR' },
  { from: 'CO', to: 'CO' },
  { from: 'CO', to: 'XX' }
]

export default ({ h, L }) => ({
  'animated-logo-default': h(L.AnimatedLogo, null, h('svg', { 'aria-hidden': true, viewBox: '0 0 24 24' })),
  'animated-logo-sequence': h(L.AnimatedLogo, { animation: 'sequence', className: 'extra' }, 'Lumen'),
  'animated-number-default': h(L.AnimatedNumber, { value: 1234.5 }),
  'animated-number-locale': h(L.AnimatedNumber, { decimals: 1, locale: 'de-DE', value: 1234567.5 }),
  'animated-number-negative': h(L.AnimatedNumber, { value: -2.5 }),
  'animated-number-options': h(L.AnimatedNumber, {
    className: 'extra',
    decimals: 2,
    duration: 'scene',
    from: 10,
    prefix: '$',
    suffix: ' USD',
    value: 42.125
  }),
  'animated-portrait': h(L.AnimatedPortrait, { className: 'extra' }, h('img', { alt: 'Portrait', src: 'p.png' })),
  'backdrop-default': h(L.Backdrop, null, 'Content'),
  'backdrop-options': h(
    L.Backdrop,
    { className: 'extra', intensity: 'strong', tone: 'neutral', variant: 'rays' },
    'Rays'
  ),
  'dot-chart-children': h(
    L.DotChart,
    { className: 'extra', data: [], groupBy: 'city', id: 'empty', label: 'Replies' },
    h('figcaption', null, 'No replies yet')
  ),
  'dot-chart-default': h(L.DotChart, { data: dotChartData.slice(0, 2), label: 'Replies' }),
  'dot-chart-fields': h(L.DotChart, { colorBy: 'answer', data: dotChartData, groupBy: 'city', label: 'Replies' }),
  'dot-chart-labels': h(L.DotChart, {
    colorBy: 'answer',
    data: dotChartData,
    label: 'Respuestas',
    otherLabel: 'Otra',
    pendingLabel: 'Pendiente',
    tone: 'accent',
    totalLabel: 'Todas'
  }),
  'dot-chart-same-field': h(L.DotChart, { colorBy: 'city', data: dotChartData, groupBy: 'city', label: 'Replies' }),
  'dot-chart-styles': h(L.DotChart, {
    colorBy: 'day',
    data: Array.from({ length: 8 }, (_, day) => ({ day })),
    label: 'Days'
  }),
  'dot-border': h(L.DotBorder, null, 'Explore'),
  'dot-burst': h(L.DotBurst, null, 'Explore'),
  'dot-constellation': h(L.DotConstellation, null, h('a', { href: '#web', 'data-dot-group': 'Web' }, 'Web')),
  'dot-drawing': h(L.DotDrawing, { label: 'Sketch', value: '33445566778899' }),
  'dot-scroll': h(L.DotScroll, {
    paths:
      'M10 20H90V80H10ZM10 35H90M32 35V80M42 68L55 50L64 59L78 43|M31 7H69Q74 7 74 12V88Q74 93 69 93H31Q26 93 26 88V12Q26 7 31 7ZM40 14H60M42 86H58'
  }),
  'dot-counter': h(L.DotCounter, { value: 280 }),
  'dot-dissolve': h(L.DotDissolve, null, 'Explore'),
  'dot-magnet': h(L.DotMagnet, { text: 'Lumen' }),
  'dot-page-transition': h(L.DotPageTransition, { text: 'Guides', from: 'Docs' }),
  'dot-poster': h(L.DotPoster, { seed: 'Aurora' }),
  'dot-reading-progress': h(L.DotReadingProgress, null),
  'dot-reveal': h(L.DotReveal, null, 'Explore'),
  'dot-scramble': h(L.DotScramble, { text: 'Hello' }),
  'dot-ticker': h(L.DotTicker, { text: 'Design · Build · Share ·' }),
  'dot-typography': h(L.DotTypography, { text: 'Hello world' }),
  'dot-scene': h(L.DotScene),
  'dot-sequence': h(L.DotSequence),
  'dot-geometry': h(L.DotGeometry),
  'dot-audio': h(L.DotAudio),
  'dot-physics': h(L.DotPhysics),
  'dot-illustration': h(L.DotIllustration),
  'dot-gradient': h(L.DotGradient),
  'dot-signature': h(L.DotSignature),
  'animation-timeline': h(L.AnimationTimeline, null, 'Editor'),
  'keyframe-editor': h(L.KeyframeEditor, null, 'Editor'),
  'gradient-editor': h(L.GradientEditor, null, 'Editor'),
  'canvas-toolbar': h(L.CanvasToolbar, null, 'Editor'),
  'preset-gallery': h(L.PresetGallery, null, 'Editor'),
  'dot-spectrum': h(L.DotSpectrum, { speed: 1.5 }),
  'dot-trail': h(L.DotTrail, { path: 'M4 73C19 73 17 15 40 24S56 94 78 52L96 19' }),
  'dot-transition': h(L.DotTransition, null, 'Explore'),
  'dot-cursor': h(L.DotCursor, null, 'Move here'),
  'dot-morph': h(L.DotMorph, { label: 'Diamond', path: 'M12 1 23 12 12 23 1 12Z' }),
  'dot-text': h(L.DotText, { reveal: 'rise', text: 'Hello' }),
  'dot-field-backdrop': h(L.DotField, { backdrop: true, calm: false, density: 'low', interactive: false }),
  'dot-field-default': h(L.DotField),
  'dot-field-options': h(
    L.DotField,
    { className: 'extra', density: 'high', id: 'hero', pattern: 'knot', speed: 1.5, tone: 'accent' },
    h('h2', null, 'Hero')
  ),
  'dot-flow-default': h(L.DotFlow, { from: dotFlowSources, label: 'Budget', to: dotFlowTargets }),
  'dot-flow-empty': h(L.DotFlow, { from: [], label: 'Budget', to: [] }),
  'dot-flow-options': h(L.DotFlow, {
    className: 'extra',
    from: dotFlowSources,
    fromLabel: 'Entra',
    id: 'budget',
    interactive: false,
    label: 'Presupuesto',
    pendingLabel: 'Por llegar',
    to: [{ label: 'Ahorro', status: 'pending', value: 5000 }],
    toLabel: 'Sale',
    tone: 'neutral',
    unit: 12.5
  }),
  'dot-globe-default': h(L.DotGlobe, { label: 'Flights', routes: dotGlobeRoutes }),
  'dot-globe-options': h(L.DotGlobe, {
    className: 'extra',
    countryLabels: { ES: 'España', JP: ' ' },
    interactive: false,
    label: 'Vuelos',
    labels: { done: 'hecho', list: 'Rutas', planned: ' ', route: '{from} → {to} ({status})' },
    routes: dotGlobeRoutes,
    selected: 'CO-JP',
    tone: 'accent'
  }),
  'dot-image-default': h(L.DotImage, { alt: 'Harbor', src: 'harbor.jpg' }),
  'dot-image-options': h(L.DotImage, {
    alt: '',
    className: 'extra',
    crossOrigin: 'anonymous',
    decoding: 'sync',
    fetchPriority: 'high',
    height: 480,
    id: 'cover',
    interactive: false,
    loading: 'eager',
    sizes: '100vw',
    src: 'https://example.com/a.jpg?w=640&q=80',
    srcSet: 'a.jpg 1x, b.jpg 2x',
    tone: 'accent',
    variant: 'theme',
    width: 640
  }),
  'dot-progress-default': h(L.DotProgress),
  'dot-progress-pending': h(L.DotProgress, {
    count: 12,
    label: 'Trip savings',
    max: 900,
    pending: 80,
    style: { color: 'red' },
    tone: 'accent',
    value: 620,
    valueLabel: '€620 of €900, €80 on the way'
  }),
  'dot-progress-svg': h(
    L.DotProgress,
    { className: 'extra', max: -4, pending: 90, value: 33.3 },
    h('svg', { viewBox: '0 0 24 24' }, h('path', { d: 'M4 4h16v16H4z' }))
  ),
  'dot-shape-count': h(L.DotShape, { count: 12, text: '248' }),
  'dot-shape-count-high': h(L.DotShape, { count: 9000, text: '9,000', tone: 'neutral' }),
  'dot-shape-count-zero': h(L.DotShape, { count: 0, text: '0' }),
  'dot-shape-svg': h(
    L.DotShape,
    { className: 'extra', interactive: false, label: 'Lumen', tone: 'accent' },
    h('svg', { viewBox: '0 0 24 24' }, h('path', { d: 'M4 4h16v16H4z' }))
  ),
  'dot-shape-text': h(L.DotShape, { text: 'Lumen' }),
  ...Object.fromEntries(
    dotStatusPatterns.flatMap(pattern =>
      dotStatusSizes.map(size => [`dot-status-${pattern}-${size}`, h(L.DotStatus, { pattern, size })])
    )
  ),
  'dot-status-default': h(L.DotStatus),
  'dot-status-error': h(L.DotStatus, { className: 'extra', label: 'Card declined', status: 'error' }),
  'dot-status-success': h(L.DotStatus, { label: '', status: 'success', tone: 'inherit' }),
  'dot-surface-default': h(L.DotSurface, null, h('p', null, 'Card')),
  'dot-surface-error': h(L.DotSurface, {
    className: 'extra',
    label: 'Card declined',
    status: 'error',
    tone: 'neutral'
  }),
  'dot-surface-ready': h(L.DotSurface, { label: 'Card added', status: 'ready', tone: 'accent' }, 'Card'),
  'dot-veil-default': h(L.DotVeil, { label: 'the ending' }, h('p', null, 'It was a dream.')),
  'dot-veil-open': h(
    L.DotVeil,
    {
      className: 'extra',
      defaultOpen: true,
      id: 'answer',
      label: 'the answer',
      labels: { hide: 'Cover {label} again', show: 'Reveal {label}' },
      tone: 'accent'
    },
    '42'
  ),
  'dot-wave-default': h(L.DotWave, { label: 'Rain', src: 'rain.mp3' }),
  'dot-wave-options': h(L.DotWave, {
    className: 'extra',
    duration: 3723.4,
    id: 'rain',
    label: 'Lluvia',
    labels: { pause: 'Pausar', play: 'Escuchar', position: '{current} de {duration}', seek: ' ' },
    peaks: [0, 0.126, 1 / 3, 1, 7, -2, Number.NaN],
    preload: 'none',
    src: 'rain.mp3',
    tone: 'neutral'
  }),
  'graphic-default': h(L.Graphic, null, 'G'),
  'graphic-labelled': h(L.Graphic, { label: 'Logo', size: 'lg', tone: 'accent', variant: 'grid' }, 'G'),
  'illustration-default': h(L.Illustration),
  'illustration-error': h(L.Illustration, { variant: 'error' }),
  'illustration-offline': h(L.Illustration, { className: 'extra', size: 'lg', tone: 'neutral', variant: 'offline' }),
  'illustration-success-labelled': h(L.Illustration, { label: 'Done', size: 'sm', tone: 'brand', variant: 'success' }),
  'marquee-empty': h(L.Marquee, { items: [' ', ''] }),
  'marquee-items': h(L.Marquee, { items: ['Rust', 'Dioxus', 'Lumen'] }),
  'marquee-items-accessible': h(L.Marquee, {
    decorative: false,
    direction: 'up',
    duration: 12.5,
    fade: true,
    gap: 'lg',
    items: [' Rust ', '', 'Dioxus', 'Lumen'],
    label: ' Partners ',
    outline: 'alternate',
    pauseLabel: 'Stop',
    pauseOnHover: false,
    separator: '/',
    speed: 'fast'
  }),
  'marquee-list': h(L.Marquee, { label: 'Partners' }, h('li', null, 'Acme'), h('li', null, 'Harbor')),
  'marquee-list-decorative': h(L.Marquee, { decorative: true, speed: 'slow' }, h('li', null, 'Acme')),
  'marquee-no-control': h(L.Marquee, {
    className: 'extra',
    duration: 1,
    items: ['A', 'B'],
    pauseControl: false,
    separator: '',
    style: { color: 'red' }
  }),
  'motion-group': h(L.MotionGroup, { className: 'list' }, h('div', { 'data-ui-motion-key': 'a' }, 'A')),
  'motion-group-options': h(L.MotionGroup, { duration: 'slow', enterExit: false }, 'B'),
  'motion-toggle-default': h(L.MotionToggle),
  'motion-toggle-options': h(L.MotionToggle, {
    className: 'extra',
    id: 'motion',
    label: 'Stop the dots',
    storageKey: 'site'
  }),
  'parallax-clip-zoom': h(
    L.Parallax,
    { clip: true, from: -80, style: { color: 'red' }, to: 12.345, zoom: 1.2 },
    'Frame'
  ),
  'parallax-default': h(L.Parallax, null, h('img', { alt: '', src: 'a.png' })),
  'particles-default': h(L.Particles),
  'particles-high-children': h(L.Particles, { className: 'extra', density: 'high' }, h('span', null, 'Hero')),
  'reveal-group-default': h(L.RevealGroup, null, h('p', null, 'One'), h('p', null, 'Two')),
  'reveal-group-options': h(
    L.RevealGroup,
    {
      animation: 'scale',
      className: 'extra',
      delay: 40,
      distance: 'sm',
      duration: 'fast',
      once: false,
      stagger: 120,
      threshold: 0.5
    },
    h('p', null, 'One')
  ),
  'scroll-reveal-default': h(L.ScrollReveal, null, 'Content'),
  'scroll-reveal-negative-delay': h(L.ScrollReveal, { animation: 'rule', delay: -20, threshold: 0.4 }, 'Rule'),
  'scroll-reveal-options': h(
    L.ScrollReveal,
    {
      animation: 'curtain',
      className: 'extra',
      delay: 120,
      distance: 'lg',
      duration: 'entrance',
      once: false,
      style: { color: 'red' },
      threshold: 2
    },
    'Curtain'
  ),
  'split-text-chars-h2': h(L.SplitText, {
    as: 'h2',
    by: 'char',
    className: 'extra',
    duration: 'fast',
    offset: 3,
    stagger: 60,
    text: 'Hi there',
    trigger: 'load'
  }),
  'split-text-default': h(L.SplitText, { text: 'Ship it now' }),
  'split-text-empty': h(L.SplitText, { text: '', trigger: 'none' }),
  'split-text-spaces': h(L.SplitText, { as: 'p', stagger: 0, style: { color: 'red' }, text: ' Ship it  now ' }),
  'text-roll-blank-chars': h(L.TextRoll, { mode: 'chars', text: '   ' }),
  'text-roll-chars': h(L.TextRoll, { mode: 'chars', stagger: 24.5, text: 'Go on' }),
  'text-roll-chars-style': h(L.TextRoll, {
    className: 'extra',
    mode: 'chars',
    stagger: 99,
    style: { color: 'red' },
    text: 'Hi'
  }),
  'text-roll-line': h(L.TextRoll, { text: 'Read more' }),
  'thread-dashed': h(L.Thread, { from: 'source', to: 'target', variant: 'dashed' }),
  'thread-default': h(L.Thread, { from: 'save', to: 'saved' }),
  'thread-options': h(L.Thread, {
    className: 'extra',
    from: 'plan "a"',
    motion: 'flow',
    to: 'plan <b>',
    variant: 'glow'
  }),
  'thread-still': h(L.Thread, { from: 'source', motion: 'none', to: 'target', variant: 'dotted' }),
  'view-progress-default': h(L.ViewProgress, null, 'Bar'),
  'view-progress-exit': h(L.ViewProgress, { className: 'extra', range: 'exit' }, 'Bar'),
  'visual-effect-default': h(L.VisualEffect, null, 'Hero'),
  'visual-effect-grain-invalid': h(L.VisualEffect, { intensity: Number.NaN, variant: 'grain' }),
  'visual-effect-spotlight': h(
    L.VisualEffect,
    {
      animated: true,
      className: 'extra',
      intensity: 2,
      style: { minHeight: '10rem' },
      variant: 'spotlight'
    },
    'Spot'
  ),
  'voice-recorder-default': h(L.VoiceRecorder, { label: 'Voice note', name: 'voice' }),
  'voice-recorder-options': h(L.VoiceRecorder, {
    disabled: true,
    fallback: 'Escribe un mensaje.',
    label: 'Nota de voz',
    labels: { record: 'Grabar "ya"', pause: 'Pausar' },
    maxSeconds: 12.5,
    name: 'nota'
  })
})
