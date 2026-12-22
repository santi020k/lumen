// Parity cases for the lumen-dioxus layout group: disclosure, structure, page headers, content
// lists, panes, carousel, kanban, and message scrolling. Rendered by
// scripts/generate-dioxus-fixtures.mjs into packages/dioxus/tests/fixtures/layout.json and checked
// by packages/dioxus/tests/parity_layout.rs.
const billing = h => [h('summary', { key: 'summary' }, 'Billing'), h('p', { key: 'body' }, 'Invoices and receipts.')]

export default ({ h, L }) => ({
  'accordion-default': h(
    L.Accordion,
    null,
    h('details', { open: true }, ...billing(h)),
    h('details', null, h('summary', null, 'Team'), h('p', null, 'Members and roles.'))
  ),
  'accordion-flush-none': h(
    L.Accordion,
    { className: 'extra', icon: 'none', variant: 'flush' },
    h('details', null, ...billing(h))
  ),
  'accordion-hairline-plus': h(
    L.Accordion,
    { icon: 'plus', variant: 'hairline' },
    h(L.Collapsible, { open: true }, ...billing(h)),
    h(L.Collapsible, { icon: 'chevron' }, h('summary', null, 'Refunds'), h('p', null, 'Within 30 days.'))
  ),
  'affix-bottom': h(L.Affix, { offsetBottom: 16 }, 'Save bar'),
  'affix-default': h(L.Affix, null, 'Header'),
  'affix-top-offset': h(L.Affix, { className: 'extra', offset: 64 }, 'Toolbar'),
  'aspect-ratio-custom': h(
    L.AspectRatio,
    { className: 'extra', ratio: '4 / 3', style: { borderRadius: '8px' } },
    'Media'
  ),
  'aspect-ratio-default': h(L.AspectRatio, null, 'Video'),
  'carousel-composed': h(
    L.Carousel,
    { 'aria-label': 'Featured templates' },
    h('div', { 'data-ui-carousel-viewport': true }, h('article', null, 'Dashboard'), h('article', null, 'Portfolio')),
    h(
      'footer',
      null,
      h(L.Button, { 'data-ui-carousel-prev': true, size: 'sm', variant: 'outline' }, 'Previous'),
      h(L.Button, { 'data-ui-carousel-next': true, size: 'sm', variant: 'outline' }, 'Next')
    )
  ),
  'carousel-glass': h(L.Carousel, { className: 'extra', glass: 'strong' }, 'Slides'),
  'collapsible-default': h(
    L.Collapsible,
    null,
    h('summary', null, 'Advanced filters'),
    h('p', null, 'Region and framework.')
  ),
  'collapsible-open-plus': h(L.Collapsible, { className: 'extra', icon: 'plus', open: true }, ...billing(h)),
  'container-default': h(L.Container, null, 'Content'),
  'container-section-sm': h(L.Container, { as: 'section', className: 'extra', size: 'sm' }, 'Narrow'),
  'direction-default': h(L.Direction, null, 'Text'),
  'direction-rtl': h(L.Direction, { className: 'extra', dir: 'rtl' }, 'نص'),
  'feature-grid-card-4': h(
    L.FeatureGrid,
    { columns: 4, variant: 'card' },
    h(L.FeatureGridItem, { description: 'Shared tokens.', href: '/tokens', icon: '*', title: 'Tokens' }),
    h(L.FeatureGridItem, { headingLevel: 4, index: '02', title: 'Adapters' }, 'Astro, React, and Rust.')
  ),
  'feature-grid-clamped': h(L.FeatureGrid, { className: 'extra', columns: 9 }, h(L.FeatureGridItem, { title: 'Only' })),
  'feature-grid-default': h(
    L.FeatureGrid,
    null,
    h(L.FeatureGridItem, { description: 'Works without JavaScript.', title: 'Static' })
  ),
  'gradient-divider': h(L.GradientDivider, { className: 'extra' }),
  'grid-default': h(L.Grid, null, h('div', null, 'One'), h('div', null, 'Two')),
  'grid-three-min': h(
    L.Grid,
    { as: 'ul', className: 'extra', columns: 3, gap: 'sm', minItemWidth: '12rem' },
    h('li', null, 'Item')
  ),
  'hero-centered': h(
    L.Hero,
    {
      actions: h(L.Button, null, 'Get started'),
      aside: h('img', { alt: 'Preview', src: '/preview.png' }),
      description: 'Accessible primitives.',
      eyebrow: 'Lumen',
      footnote: 'MIT licensed',
      headingLevel: 2,
      id: 'intro',
      layout: 'centered',
      title: 'Build calm interfaces'
    },
    'Body copy'
  ),
  'hero-default': h(L.Hero, { title: 'Welcome' }),
  'kanban-board': h(
    L.KanbanBoard,
    { 'aria-label': 'Workflow' },
    h(L.KanbanColumn, { value: 'planned' }, h('h3', null, 'Planned')),
    h(L.KanbanColumn, { className: 'extra', value: 'done' }, h('h3', null, 'Done'))
  ),
  'kanban-board-tabindex': h(L.KanbanBoard, { className: 'extra', tabIndex: -1 }),
  'message-scroller-auto': h(
    L.MessageScroller,
    { autoScroll: true, 'aria-label': 'Conversation', scrollThreshold: 48 },
    h('p', null, 'Hello')
  ),
  'message-scroller-glass': h(L.MessageScroller, { className: 'extra', glass: 'subtle' }, h('p', null, 'Hi')),
  'page-header-full': h(
    L.PageHeader,
    {
      actions: h(L.Button, null, 'Invite'),
      description: 'Manage members.',
      eyebrow: 'Workspace',
      headingLevel: 9,
      leading: h('span', null, 'W'),
      title: 'Team'
    },
    h('p', null, 'Meta row')
  ),
  'page-header-title': h(L.PageHeader, { className: 'extra', title: 'Settings' }),
  'prose-default': h(L.Prose, null, h('p', null, 'Paragraph')),
  'prose-editorial': h(L.Prose, { appearance: 'editorial', className: 'extra' }, h('p', null, 'Story')),
  'resizable-default': h(L.Resizable, null, h('aside', null, 'Navigation'), h('section', null, 'Editor')),
  'resizable-vertical-limits': h(
    L.Resizable,
    {
      className: 'extra',
      defaultSizes: [28, 44, 28],
      direction: 'vertical',
      maxSize: 70,
      minSize: [18, 24, 18],
      resetOnDoubleClick: false
    },
    h('div', null, 'Top'),
    h('div', { className: 'pane' }, 'Middle'),
    h('div', null, 'Bottom')
  ),
  'scroll-area-default': h(L.ScrollArea, { 'aria-label': 'Notes' }, h('p', null, 'Line')),
  'scroll-area-glass': h(L.ScrollArea, { className: 'extra', glass: true }, h('p', null, 'Line')),
  'section-header-count': h(L.SectionHeader, {
    actions: h(L.Button, null, 'Add'),
    count: 12,
    description: 'Active work.',
    title: 'Projects'
  }),
  'section-header-help': h(L.SectionHeader, { title: 'Members', help: 'Invited members', helpLabel: 'About access' }),
  'section-header-inline-help': h(L.SectionHeader, { title: 'Members', help: 'Invited members', helpMode: 'inline' }),
  'section-header-title': h(L.SectionHeader, { count: '  ', headingLevel: 3, title: 'Members' }),
  'stack-default': h(L.Stack, null, h('div', null, 'One')),
  'stack-page-gap': h(L.Stack, { gap: 'page' }, h('section', null, 'Band')),
  'stack-horizontal': h(
    L.Stack,
    {
      align: 'center',
      as: 'nav',
      className: 'extra',
      direction: 'horizontal',
      gap: 'lg',
      justify: 'between',
      wrap: true
    },
    h('a', { href: '/' }, 'Home')
  ),
  'steps-default': h(
    L.Steps,
    null,
    h(L.StepsItem, { title: 'Install' }, 'Run the installer.'),
    h(L.StepsItem, { title: 'Import' })
  ),
  'steps-rail-start': h(
    L.Steps,
    { className: 'extra', layout: 'rail', start: 3 },
    h(L.StepsItem, { announceMarker: true, headingLevel: 4, marker: 'A', title: 'Configure' }, 'Set the theme.'),
    h(L.StepsItem, { marker: 'B', title: 'Ship' })
  ),
  'toolbar-default': h(L.Toolbar, null, h(L.Button, { size: 'sm' }, 'Bold')),
  'toolbar-vertical': h(
    L.Toolbar,
    { 'aria-label': 'Formatting', className: 'extra', orientation: 'vertical' },
    h(L.Button, { size: 'sm' }, 'Italic')
  ),
  'visually-hidden': h(L.VisuallyHidden, null, 'Skip'),
  'visually-hidden-focusable': h(L.VisuallyHidden, { className: 'extra', focusable: true }, 'Skip'),
  'watermark-custom': h(L.Watermark, { content: 'Draft <A&B>', gap: 80, rotate: 15 }, h('p', null, 'Body')),
  // The percent-encoded SVG splits into fragments that the spell checker flags, and JSON has no comments, so
  // this paragraph carries the in-document directive into the generated fixture.
  'watermark-default': h(
    L.Watermark,
    { className: 'extra' },
    h('p', null, 'cspell:ignore Csvg Ctext Fsvg Ftext Fwww Body')
  ),
  'banner-default': h(L.Banner, null, 'Archive'),
  'workspace-panel-default': h(L.WorkspacePanel, { title: 'Usage' }, h('p', null, 'Chart')),
  'workspace-panel-rail': h(
    L.WorkspacePanel,
    {
      actions: h(L.Button, { size: 'sm' }, 'Export'),
      className: 'extra',
      description: 'Requests in the last 30 days.',
      headingLevel: 3,
      id: 'usage',
      layout: 'rail',
      padded: true,
      title: 'Usage'
    },
    h('p', null, 'Cards')
  )
})
