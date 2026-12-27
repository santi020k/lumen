// Parity cases for the lumen-dioxus content group: text, conversation, code, media, formatting,
// QR codes, testimonials, and secret values. Rendered by scripts/generate-dioxus-fixtures.mjs into
// packages/dioxus/tests/fixtures/content.json and checked by tests/parity_content.rs.
const photo = (h, alt) => h('img', { alt, src: `/${alt.toLowerCase().replaceAll(' ', '-')}.png` })

const codeItems = [
  { code: 'npm install @santi020k/lumen', label: 'npm', language: 'bash', value: 'npm' },
  { code: 'pnpm add @santi020k/lumen', label: 'pnpm', language: 'bash', value: 'pnpm' }
]

const terminalLines = [
  { text: 'pnpm install' },
  { kind: 'output', text: 'Done in 2.1s', tone: 'success' },
  { kind: 'comment', text: '# start the docs' },
  { text: 'pnpm run dev' }
]

const testimonialItems = [
  { author: 'Ada Lovelace', authorRole: 'Analyst', initials: 'AL', quote: 'It reads well.' },
  { author: 'Grace Hopper', context: 'Compiler team', quote: 'Ship it.' },
  { author: 'Alan Turing', avatarSrc: '/alan.png', cite: 'https://example.com/quote', quote: 'Clear.' }
]

export default ({ h, L }) => ({
  'agenda-default': h(L.Agenda, { 'aria-label': 'Today' }, h('ol', null, h('li', null, '09:00 Standup'))),
  'agenda-glass': h(L.Agenda, { className: 'extra', glass: 'subtle' }, 'Agenda'),
  'attachment-article': h(L.Attachment, null, 'report.pdf'),
  'attachment-link-glass': h(L.Attachment, { glass: true, href: '/files/report.pdf' }, 'report.pdf'),
  'attachment-list': h(L.AttachmentList, { 'aria-label': 'Files' }, h('li', null, 'diagram.png')),
  'attachment-preview-ready': h(L.AttachmentPreview, { alt: 'Diagram', caption: 'diagram.png', src: '/diagram.png' }),
  'attachment-preview-unavailable': h(L.AttachmentPreview, {
    actions: h(L.Button, null, 'Download'),
    alt: 'Report',
    contentType: 'application/pdf',
    src: '/report.pdf'
  }),
  'attachment-preview-loading': h(L.AttachmentPreview, {
    alt: 'Chart',
    labels: { loading: 'Fetching' },
    src: '/chart.png',
    state: 'loading'
  }),
  'attachment-preview-error': h(
    L.AttachmentPreview,
    { alt: 'Chart', className: 'extra', state: 'error' },
    'Retry later'
  ),
  'bubble-default': h(L.Bubble, null, 'Hello'),
  'bubble-user-glass': h(L.Bubble, { from: 'user', glass: 'strong' }, 'Hi'),
  'code-inline': h(L.Code, null, 'npm install'),
  'code-inline-code-prop': h(L.Code, { className: 'extra', code: 'let x = 1', language: 'ts', theme: 'lumen' }),
  'code-block-plain': h(L.Code, { variant: 'block' }, 'plain text'),
  'code-block-tokens': h(L.Code, { code: 'const answer = 42 // the answer', language: 'ts', variant: 'block' }),
  'code-block-copy-label': h(L.Code, {
    code: 'pnpm add @santi020k/lumen',
    copy: true,
    label: 'Install',
    language: 'bash',
    variant: 'block'
  }),
  'code-block-editorial': h(L.Code, {
    appearance: 'editorial',
    code: '{ "name": "lumen" }',
    copy: true,
    copyLabel: 'Copy JSON',
    language: 'json',
    theme: 'santi020k',
    variant: 'block',
    wrap: true
  }),
  'code-block-highlighted': h(
    L.Code,
    { highlighted: true, label: 'Prebuilt', variant: 'block' },
    h('pre', null, h('code', null, 'x'))
  ),
  'code-tabs': h(L.CodeTabs, { items: codeItems, storageKey: 'package-manager' }),
  'code-tabs-initial': h(L.CodeTabs, {
    ariaLabel: 'Install',
    copy: false,
    initialValue: 'pnpm',
    items: codeItems,
    wrap: false
  }),
  'cover-image-default': h(L.CoverImage, null, photo(h, 'Cover')),
  'cover-image-hover-gradient': h(
    L.CoverImage,
    { className: 'extra', hover: true, showBottomGradient: true },
    photo(h, 'Cover')
  ),
  'device-frame-default': h(L.DeviceFrame, null, 'Screen'),
  'device-frame-iphone-landscape': h(
    L.DeviceFrame,
    { color: '#ff0000', device: 'iphone', orientation: 'landscape', scroll: false, tone: 'light' },
    'Phone'
  ),
  'device-frame-custom-size': h(
    L.DeviceFrame,
    { color: 'red', device: 'tablet', screenHeight: 600, screenWidth: 900 },
    'Tablet'
  ),
  eyebrow: h(L.Eyebrow, null, 'New release'),
  'floating-badge': h(L.FloatingBadge, { className: 'extra' }, '3'),
  'floating-badge-placement': h(L.FloatingBadge, { placement: 'top-end' }, '3'),
  'formatted-date': h(L.FormattedDate, { dateTime: '2026-12-01' }, 'Dec 1, 2026'),
  'formatted-number-decimal': h(L.FormattedNumber, { value: 1234.5 }),
  'formatted-number-compact-currency': h(L.FormattedNumber, {
    currency: 'USD',
    format: 'currency',
    notation: 'compact',
    value: 1234
  }),
  'formatted-number-percent': h(L.FormattedNumber, { format: 'percent', maximumFractionDigits: 1, value: 0.256 }),
  'formatted-number-unit': h(L.FormattedNumber, { format: 'unit', unit: 'kilobyte', value: 12 }),
  'formatted-number-string-sign': h(L.FormattedNumber, { className: 'extra', signDisplay: 'always', value: '2e3' }),
  'formatted-number-currency-code': h(L.FormattedNumber, {
    currency: 'EUR',
    currencyDisplay: 'code',
    format: 'currency',
    value: -9.5
  }),
  'formatted-number-invalid': h(L.FormattedNumber, { value: 'abc' }),
  'formatted-number-fallback': h(L.FormattedNumber, { fallback: 'n/a', value: Number.NaN }),
  'image-default': h(L.Image, { alt: 'Team', src: '/team.jpg' }),
  'image-contain': h(L.Image, {
    alt: 'Logo',
    fit: 'contain',
    height: 200,
    invertOnDark: true,
    loading: 'eager',
    radius: 'sm',
    src: '/logo.svg',
    width: 320
  }),
  'image-comparison-default': h(L.ImageComparison, {
    after: photo(h, 'After'),
    before: photo(h, 'Before'),
    label: 'Compare edits'
  }),
  'image-comparison-side-by-side': h(L.ImageComparison, {
    after: photo(h, 'After'),
    afterLabel: 'Edited',
    before: photo(h, 'Before'),
    beforeLabel: 'Original',
    fit: 'contain',
    label: 'Compare',
    mode: 'side-by-side',
    name: 'reveal',
    ratio: 4 / 3,
    value: 30
  }),
  'image-comparison-before-disabled': h(
    L.ImageComparison,
    {
      after: photo(h, 'After'),
      before: photo(h, 'Before'),
      defaultValue: 120,
      disabled: true,
      label: 'Compare',
      mode: 'before'
    },
    h('span', null, 'Caption')
  ),
  'install-command-managers': h(L.InstallCommand, { command: 'lumen', managers: true, operation: 'dev' }),
  'install-command-default': h(L.InstallCommand, { command: 'pnpm add @santi020k/lumen' }),
  'install-command-labelled': h(L.InstallCommand, {
    className: 'extra',
    command: 'npm i x',
    label: 'npm command',
    prompt: ''
  }),
  'install-command-custom-labels': h(L.InstallCommand, {
    command: 'cargo add lumen-dioxus',
    copiedLabel: 'Copied',
    copyLabel: 'Copy cargo command',
    errorLabel: 'Copy failed',
    prompt: '>'
  }),
  'install-command-empty': h(L.InstallCommand, { command: '   ' }),
  'item-default': h(L.Item, null, 'Row'),
  'item-li-glass': h(L.Item, { as: 'li', className: 'extra', glass: true }, 'Row'),
  kbd: h(L.Kbd, null, 'Ctrl K'),
  'marker-default': h(L.Marker, null, '1'),
  'marker-success': h(L.Marker, { variant: 'success' }, 'Done'),
  'media-viewport-default': h(L.MediaViewport, { label: 'Product photo' }, photo(h, 'Product')),
  'media-viewport-zoomed': h(
    L.MediaViewport,
    {
      className: 'extra',
      defaultValue: { x: 0.5, y: 0, zoom: 2 },
      labels: { fit: 'Reset' },
      label: 'Map',
      maxZoom: 2,
      ratio: 1
    },
    photo(h, 'Map')
  ),
  'media-viewport-disabled': h(L.MediaViewport, { disabled: true, label: 'Scan', ratio: 20 }, photo(h, 'Scan')),
  'media-thumbnail-selected': h(
    L.MediaThumbnail,
    { label: 'Photo 1', mediaId: 'p1', order: 1, selected: true },
    photo(h, 'Photo 1')
  ),
  'media-thumbnail-loading': h(L.MediaThumbnail, { label: 'Photo 2', order: 0, state: 'loading' }, photo(h, 'Photo 2')),
  'media-thumbnail-error': h(L.MediaThumbnail, {
    className: 'extra',
    label: 'Photo 3',
    state: 'error',
    stateLabel: 'Failed'
  }),
  'media-filmstrip': h(
    L.MediaFilmstrip,
    { label: 'Photos', selectionLabel: '1 selected' },
    h('li', null, h(L.MediaThumbnail, { label: 'Photo 1', selected: true }, photo(h, 'Photo 1')))
  ),
  'message-default': h(L.Message, null, 'Answer'),
  'message-user': h(L.Message, { className: 'extra', from: 'user' }, 'Question'),
  'note-label': h(L.Note, { label: 'Note' }, 'Read the guide first.'),
  'note-right': h(L.Note, { borderPosition: 'right', className: 'extra' }, 'Aside'),
  'note-none': h(L.Note, { borderPosition: 'none' }, 'Plain'),
  'pill-default': h(L.Pill, null, 'Draft'),
  'pill-brand-count': h(L.Pill, { count: 3, variant: 'brand' }, 'Inbox'),
  'pill-link-outline': h(L.Pill, { className: 'extra', count: '12', href: '/tags/rust', variant: 'outline' }, 'Rust'),
  'qr-code-value': h(L.QRCode, { size: 120, value: 'https://lumen.santi020k.com' }),
  'qr-code-bars-radial': h(L.QRCode, {
    caption: 'Scan to join',
    color: '#0f766e',
    corners: 'circle',
    gradient: 'radial',
    gradientColor: '#1d4ed8',
    label: 'Join the workspace',
    quietZone: 3,
    shape: 'bars',
    value: 'HTTPS://LUMEN.SANTI020K.COM/JOIN'
  }),
  'qr-code-dots-logo': h(L.QRCode, { logo: '/logo.svg', logoSize: 0.15, shape: 'dots', value: '日本語 Lumen' }),
  'qr-code-error': h(L.QRCode, { showValue: false, value: '9'.repeat(8000) }),
  'qr-code-fluid-logo': h(L.QRCode, {
    background: '#faf5ff',
    color: '#4c1d95',
    gradientColor: '#be185d',
    logo: '/logo.svg?a=1&b=2',
    shape: 'fluid',
    // Version 14 and up has several alignment marks around the logo.
    value: 'https://lumen.santi020k.com/'.repeat(8)
  }),
  'qr-code-leaf-colors': h(L.QRCode, {
    background: '#123',
    color: '#9a3412',
    cornerColor: '#fde68a',
    correction: 'Q',
    shape: 'leaf',
    showValue: false,
    value: '0123456789'
  }),
  'qr-code-rounded': h(L.QRCode, { corners: 'square', shape: 'rounded', value: 'https://lumen.santi020k.com' }),
  'qr-code-src': h(L.QRCode, { className: 'extra', size: 100, src: '/qr.png' }),
  'qr-code-children': h(L.QRCode, null, h('span', null, 'No code')),
  'schedule-default': h(L.Schedule, { 'aria-label': 'Week' }, h('div', { 'data-ui-schedule-grid': '' }, 'Grid')),
  'schedule-glass': h(L.Schedule, { glass: 'strong' }, 'Week'),
  'secret-value-default': h(L.SecretValue, { label: 'API key', value: 'sk_test_123' }),
  'secret-value-custom': h(L.SecretValue, {
    className: 'extra',
    copy: false,
    label: 'Token',
    labels: { hidden: 'Token hidden', show: 'Reveal' },
    maskLength: 4,
    value: 'abc'
  }),
  'secret-value-dots': h(L.SecretValue, { dots: true, label: 'API key', value: 'sk_test_123' }),
  'secret-value-mask': h(L.SecretValue, { label: 'PIN', mask: '****', value: '1234' }),
  'terminal-lines': h(L.Terminal, { copy: true, lines: terminalLines, title: 'Setup' }),
  'terminal-children': h(L.Terminal, { className: 'extra', label: 'Build output', prompt: '>' }, 'Compiling lumen'),
  'terminal-copy-value': h(L.Terminal, {
    copiedLabel: 'Copied',
    copy: true,
    copyLabel: 'Copy script',
    copyValue: 'make all',
    lines: [{ kind: 'output', text: 'ok' }],
    prompt: ''
  }),
  'testimonial-full': h(
    L.Testimonial,
    {
      author: 'Ada Lovelace',
      authorRole: 'Analyst',
      avatarSrc: '/ada.png',
      cite: 'https://Example.com',
      context: 'Engine notes',
      featured: true,
      lang: 'en-GB'
    },
    h('p', null, 'It reads well.')
  ),
  'testimonial-initials-unsafe-cite': h(
    L.Testimonial,
    { author: 'Grace Hopper', cite: 'javascript:alert(1)', initials: 'GH' },
    'Ship it.'
  ),
  'testimonial-minimal': h(L.Testimonial, { author: 'Alan Turing', cite: '/quotes/1', className: 'extra' }, 'Clear.'),
  'testimonial-group-items': h(L.TestimonialGroup, { items: testimonialItems, label: ' Customers ' }),
  'testimonial-group-grid-children': h(
    L.TestimonialGroup,
    { className: 'extra', layout: 'grid' },
    h(L.Testimonial, { author: 'Ada Lovelace' }, 'One')
  ),
  typography: h(L.Typography, null, h('h2', null, 'Title'), h('p', null, 'Body')),
  'typography-variant': h(L.Typography, { className: 'extra', variant: 'title-sm' }, h('h3', null, 'Plan'))
})
