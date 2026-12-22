// Parity cases for the lumen-dioxus navigation and action components. Rendered by
// scripts/generate-dioxus-fixtures.mjs into packages/dioxus/tests/fixtures/navigation.json and
// checked by tests/parity_navigation.rs.
// cspell:words Français
//
// Share URLs use numeric hosts so their percent-encoded forms pass the spell checker.
// Raw elements stand in for Dioxus-only parts that lumen-react leaves to plain markup:
// MenubarItem, NavigationMenuLink, and the Command parts.
const pageHref = page => `?page=${String(page)}`

export default ({ h, L }) => ({
  'anchor-default': h(L.Anchor, {
    items: [
      { href: '#install', label: 'Install' },
      { depth: 2, href: '#usage', label: 'Usage' }
    ]
  }),
  'anchor-details': h(
    L.Anchor,
    {
      activationOffset: 120,
      'aria-label': 'Contents',
      items: [{ description: 'Set up the crate', href: '#setup', index: '1', label: 'Setup' }]
    },
    h('p', null, 'Back to top')
  ),
  'anchor-empty': h(L.Anchor, { className: 'extra' }),
  'app-header-full': h(L.AppHeader, { actions: 'Actions', leading: 'Menu', status: 'Live', sticky: true }, 'Dashboard'),
  'app-header-title': h(L.AppHeader, null, 'Dashboard'),
  'back-to-top-plain': h(L.BackToTop, { 'aria-label': 'Back to top' }, 'Top'),
  'back-to-top-reveal': h(L.BackToTop, { className: 'extra', revealAfter: 300 }, 'Top'),
  'breadcrumb-items': h(L.Breadcrumb, {
    items: [
      { href: '/', label: 'Home' },
      { href: '/docs', label: 'Docs' },
      { href: '/docs/nav', label: 'Navigation' }
    ]
  }),
  'breadcrumb-marked-current': h(L.Breadcrumb, {
    'aria-label': 'You are here',
    items: [{ href: '/', label: 'Home' }, { current: true, href: '/docs', label: 'Docs' }, { label: 'Draft' }]
  }),
  'breadcrumb-slot': h(
    L.Breadcrumb,
    { className: 'extra' },
    h('ol', null, h('li', null, h('a', { href: '/' }, 'Home')))
  ),
  'breadcrumb-empty-items': h(L.Breadcrumb, { items: [] }),
  'button-group': h(
    L.ButtonGroup,
    { 'aria-label': 'Alignment', role: 'group' },
    h(L.Button, null, 'Left'),
    h(L.Button, null, 'Right')
  ),
  'button-link-ghost-icon': h(L.ButtonLink, { 'aria-label': 'Home', href: '/', shape: 'icon', variant: 'ghost' }, 'H'),
  'button-link-inline-icon': h(L.ButtonLink, { href: '/', shape: 'icon', variant: 'inline' }, 'Inline'),
  'button-link-outline': h(L.ButtonLink, { href: '/blog/rss.xml', variant: 'outline' }, 'Follow via RSS'),
  'button-link-primary': h(L.ButtonLink, { href: '/start' }, 'Get started'),
  'button-link-secondary-class': h(L.ButtonLink, { className: 'extra', href: '/docs', variant: 'secondary' }, 'Docs'),
  'button-link-unstyled': h(L.ButtonLink, { href: '/', variant: 'unstyled' }, 'Plain'),
  command: h(
    L.Command,
    null,
    h(L.Input, { 'aria-label': 'Command search', placeholder: 'Type a command...', type: 'search' }),
    h(
      'div',
      { 'data-slot': 'command-list' },
      h('button', { 'data-ui-command-item': true, type: 'button' }, 'Open documentation'),
      h('button', { 'data-ui-command-item': true, disabled: true, type: 'button' }, 'Toggle theme')
    ),
    h('p', { 'data-slot': 'command-empty', hidden: true, role: 'status' }, 'No results')
  ),
  'command-glass': h(L.Command, { className: 'extra', glass: 'strong' }, 'Body'),
  'context-navigation': h(
    L.ContextNavigation,
    { context: h('span', null, 'Web') },
    h(
      L.NavigationMenu,
      { 'aria-label': 'Web documentation' },
      h('a', { 'aria-current': 'page', href: '/docs' }, 'Overview')
    )
  ),
  'context-navigation-unstyled': h(L.ContextNavigation, { variant: 'unstyled' }, 'Links'),
  'copy-button-custom': h(
    L.CopyButton,
    { className: 'extra', copiedLabel: 'Done', label: 'Copy token', size: 'sm', value: 'abc', variant: 'ghost' },
    'Copy token'
  ),
  'copy-button-default': h(L.CopyButton, { value: 'npm install' }),
  'copy-button-recovery': h(L.CopyButton, { recoveryLabel: 'Copy manually', value: 'abc' }),
  'heading-anchor-default': h(L.HeadingAnchor, { id: 'install' }, 'Install'),
  'heading-anchor-level-label': h(
    L.HeadingAnchor,
    { id: 'a b', label: 'Usage notes', level: 3, linkLabel: 'Permalink: {heading}' },
    'Usage'
  ),
  'heading-anchor-no-copy': h(L.HeadingAnchor, { copy: false, id: 'api', level: 4 }, 'API'),
  'heading-anchor-no-id': h(L.HeadingAnchor, { id: '  ' }, 'Untitled'),
  'language-toggle-links': h(L.LanguageToggle, {
    locales: [
      { label: 'English', value: 'en', href: '/en' },
      { label: 'Español', value: 'es', href: '/es' }
    ],
    value: 'en',
    variant: 'segmented'
  }),
  'language-toggle-default': h(L.LanguageToggle),
  'language-toggle-locales': h(L.LanguageToggle, {
    defaultValue: 'fr',
    labelTemplate: 'Switch to {next}',
    locales: [
      { label: 'English', value: 'en' },
      { label: 'Français', value: 'fr' },
      { label: 'Español', value: 'es' }
    ]
  }),
  'language-toggle-custom': h(L.LanguageToggle, { value: 'es' }, 'Idioma'),
  'link-default': h(L.Link, { href: '/docs' }, 'Docs'),
  'link-inherit-new-tab': h(
    L.Link,
    { href: 'https://example.com', newTab: true, rel: 'me', variant: 'inherit' },
    'Site'
  ),
  'link-target': h(L.Link, { className: 'extra', href: '/a', rel: 'next', target: '_self' }, 'Next'),
  'load-more-default': h(L.LoadMore, { target: 'feed' }),
  'load-more-done': h(L.LoadMore, { doneLabel: 'All caught up', hasMore: false }),
  'load-more-error': h(L.LoadMore, { error: 'Network failed' }),
  'load-more-href-loading': h(L.LoadMore, { className: 'extra', focusNewItems: true, href: '?page=2', loading: true }),
  'load-more-unsafe-href': h(L.LoadMore, { href: 'javascript:alert(1)', label: 'More' }),
  menubar: h(
    L.Menubar,
    { 'aria-label': 'Application' },
    h('button', { role: 'menuitem', type: 'button' }, 'File'),
    h('button', { disabled: true, role: 'menuitem', type: 'button' }, 'Edit')
  ),
  'menubar-glass': h(L.Menubar, { glass: 'subtle' }, h('button', { role: 'menuitem', type: 'button' }, 'View')),
  'navigation-menu': h(
    L.NavigationMenu,
    { 'aria-label': 'Primary' },
    h('a', { 'aria-current': 'page', href: '/docs' }, 'Docs'),
    h('a', { href: '/components' }, 'Components')
  ),
  'navigation-menu-unstyled-glass': h(
    L.NavigationMenu,
    { glass: true, variant: 'unstyled' },
    h('a', { href: '/' }, 'Home')
  ),
  'page-nav-both': h(L.PageNav, {
    next: { href: '/b', title: 'Buttons' },
    position: 'Part 2 of 5',
    previous: { href: '/a', title: 'Alerts' }
  }),
  'page-nav-labels': h(L.PageNav, {
    'aria-label': 'Series',
    labels: { next: 'Siguiente', previous: '  ' },
    next: { href: 'https://example.com/c', title: ' Cards ' },
    previous: { href: 'javascript:alert(1)', title: 'Unsafe' }
  }),
  'pagination-custom': h(L.Pagination, {
    boundaries: 2,
    current: 6,
    href: page => `/blog/${String(page)}/`,
    labels: { navigation: 'Pages', next: 'Newer', page: 'Go to page {page}', previous: 'Older' },
    siblings: 1,
    total: 12
  }),
  'pagination-data': h(L.Pagination, { current: 5, href: pageHref, total: 10 }),
  'pagination-first': h(L.Pagination, { current: 1, href: pageHref, total: 3 }),
  'pagination-slot': h(L.Pagination, { className: 'extra' }, h('a', { href: '?page=2' }, 'Next')),
  'pagination-unsafe': h(L.Pagination, {
    current: 3,
    href: page => (page === 3 ? 'javascript:x' : `/blog/${String(page)}`),
    total: 3
  }),
  'selection-bar-closed': h(L.SelectionBar, { count: 0 }),
  'selection-bar-open': h(L.SelectionBar, { count: 3, onClear: () => undefined }, h(L.Button, null, 'Archive')),
  'selection-bar-plural': h(L.SelectionBar, {
    clearLabel: 'Deselect',
    count: 1,
    label: { one: '{count} file', other: '{count} files' },
    onClear: () => undefined,
    placement: 'viewport',
    regionLabel: 'File actions'
  }),
  'share-links-custom': h(L.ShareLinks, {
    copy: false,
    labels: { whatsapp: 'Send on WhatsApp' },
    targets: ['whatsapp', 'reddit', 'bluesky'],
    text: 'Read this',
    title: 'Lumen',
    url: 'https://2026.Example.com',
    variant: 'stacked'
  }),
  'share-links-default': h(L.ShareLinks, { title: 'Lumen', url: 'https://127.0.0.1/Docs' }),
  'share-links-native': h(L.ShareLinks, {
    'aria-label': 'Share this page',
    nativeShare: true,
    url: 'https://127.0.0.1'
  }),
  'share-links-unsafe': h(L.ShareLinks, { url: '/relative' }),
  'sidebar-collapse-none': h(L.Sidebar, { 'aria-label': 'Workspace', collapse: 'none' }, 'Links'),
  'sidebar-default': h(L.Sidebar, { 'aria-label': 'Workspace' }, h('nav', null, 'Links')),
  'sidebar-glass-unstyled': h(L.Sidebar, { className: 'extra', glass: 'strong', variant: 'unstyled' }, 'Links'),
  'sidebar-item-disabled': h(L.SidebarItem, { disabled: true, href: '/inbox', label: 'Inbox' }),
  'sidebar-item-full': h(L.SidebarItem, {
    badge: 0,
    current: true,
    description: 'All mail',
    href: '/inbox',
    icon: h('svg', null),
    label: 'Inbox'
  }),
  'sidebar-item-unsafe': h(L.SidebarItem, { badge: '  ', description: ' ', href: 'javascript:x', label: 'Inbox' }),
  'sidebar-sheet': h(L.Sidebar, { 'aria-label': 'App', collapse: 'sheet', id: 'app-nav' }, h('nav', null, 'Links')),
  'sidebar-sheet-glass-unstyled': h(
    L.Sidebar,
    { className: 'extra', collapse: 'sheet', glass: 'subtle', id: 'app-nav', variant: 'unstyled' },
    'Links'
  ),
  'sidebar-trigger-children': h(
    L.SidebarTrigger,
    { className: 'extra', label: 'Ignored', target: 'app-nav' },
    h('span', null, 'Navigation')
  ),
  'sidebar-trigger-close': h(L.SidebarTrigger, { action: 'close', label: '   ', target: 'app-nav' }),
  'sidebar-trigger-default': h(L.SidebarTrigger, { target: 'app-nav' }),
  'sidebar-trigger-label': h(L.SidebarTrigger, { label: '  Open navigation  ', target: 'app-nav' }),
  'site-footer-colophon': h(L.SiteFooter, { colophon: '© 2026 Acme', legal: h('a', { href: '/privacy' }, 'Privacy') }),
  'site-footer-colophon-only': h(L.SiteFooter, { colophon: '© 2026 Acme' }),
  'site-footer-empty': h(L.SiteFooter, { legal: 'Legal' }),
  'site-footer-full': h(
    L.SiteFooter,
    { brand: 'Lumen', legal: '© 2026', navLabel: 'Site' },
    h('div', { 'data-slot': 'site-footer-group' }, h('h2', null, 'Docs'))
  ),
  'site-footer-group-children': h(
    L.SiteFooterGroup,
    { className: 'extra', headingLevel: 9, title: 'Company' },
    h('li', null, h('a', { href: '/about' }, 'About'))
  ),
  'site-footer-group-links': h(L.SiteFooterGroup, {
    headingLevel: 3,
    links: [
      { href: '/docs', label: ' Docs ' },
      { href: 'https://example.com', label: 'Example' },
      { href: 'javascript:alert(1)', label: 'Unsafe' },
      { href: '/blank', label: '  ' }
    ],
    title: 'Product'
  }),
  'site-header-submenu': h(L.SiteHeader, {
    id: 'pages',
    currentPath: '/docs/',
    collapsed: h('a', { href: '/all' }, 'All'),
    items: [
      {
        label: 'Explore',
        children: [
          { label: 'Docs', href: '/docs' },
          { label: 'Unsafe', href: 'javascript:void(0)' }
        ]
      }
    ]
  }),
  'site-header-default': h(L.SiteHeader, { actions: 'Theme', brand: 'Lumen' }, h('a', { href: '/' }, 'Home')),
  'site-header-id': h(
    L.SiteHeader,
    { id: 'top', menuLabel: 'Open menu', navLabel: 'Primary', sticky: false },
    h('a', { href: '/' }, 'Home')
  ),
  'site-header-sheet': h(
    L.SiteHeader,
    { actions: 'Theme', brand: 'Lumen', collapse: 'sheet' },
    h('a', { href: '/' }, 'Home')
  ),
  'site-header-sheet-labels': h(
    L.SiteHeader,
    {
      className: 'extra',
      closeLabel: 'Close navigation',
      collapse: 'sheet',
      id: 'top',
      menuLabel: 'Open menu',
      navLabel: 'Primary',
      sticky: false
    },
    h('a', { href: '/' }, 'Home')
  ),
  'skip-link': h(L.SkipLink, { className: 'extra', href: '#main' }, 'Skip to content'),
  'speed-dial-default': h(L.SpeedDial, {
    actions: [
      { icon: 'pencil', label: 'Edit' },
      { label: 'Share', value: 'share' }
    ]
  }),
  'speed-dial-open': h(
    L.SpeedDial,
    { className: 'extra', defaultOpen: true, direction: 'left', label: 'Create' },
    h('li', null, 'More')
  ),
  'stepper-default': h(L.Stepper, { 'aria-label': 'Checkout', steps: ['Cart', 'Shipping', 'Payment'] }),
  'stepper-vertical': h(
    L.Stepper,
    { currentStep: 1, orientation: 'vertical', steps: ['Account', { description: 'Pick a plan', title: 'Plan' }] },
    h('li', null, 'Extra')
  ),
  'swipe-card-custom': h(
    L.SwipeCard,
    {
      className: 'extra',
      endAction: { announcement: 'Liked', label: 'Like', tone: 'success' },
      hint: 'Swipe or use the buttons.',
      label: 'Recipe',
      startAction: { label: 'Pass', tone: 'danger' }
    },
    'Pasta'
  ),
  'swipe-card-default': h(L.SwipeCard, null, 'Card'),
  'theme-toggle-dark': h(L.ThemeToggle, { 'aria-pressed': 'true', className: 'extra' }),
  'theme-toggle-light': h(L.ThemeToggle, { 'aria-pressed': 'false' }),
  'toggle-controlled': h(L.Toggle, { 'aria-label': 'Bold', controlled: true, pressed: true }, 'B'),
  'toggle-default': h(L.Toggle, null, 'Bold'),
  'toggle-disabled': h(L.Toggle, { className: 'extra', disabled: true }, 'Italic'),
  'toggle-group': h(
    L.ToggleGroup,
    { 'aria-label': 'Text style', role: 'group' },
    h(L.Toggle, null, 'Bold'),
    h(L.Toggle, { pressed: true }, 'Italic')
  )
})
