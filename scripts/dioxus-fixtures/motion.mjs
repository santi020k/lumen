// Parity cases for the lumen-dioxus motion group: dots, the motion toggle, reveals, effects, marquee,
// scroll motion, text motion, animated numbers, and brand decoration. Rendered by
// scripts/generate-dioxus-fixtures.mjs into packages/dioxus/tests/fixtures/motion.json and checked
// by tests/parity_motion.rs.
const dotStatusPatterns = ['ripple', 'orbit', 'scan']
const dotStatusSizes = ['sm', 'md', 'lg']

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
  'dot-field-backdrop': h(L.DotField, { backdrop: true, calm: false, density: 'low', interactive: false }),
  'dot-field-default': h(L.DotField),
  'dot-field-options': h(
    L.DotField,
    { className: 'extra', density: 'high', id: 'hero', tone: 'accent' },
    h('h2', null, 'Hero')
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
  )
})
