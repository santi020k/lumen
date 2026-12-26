// cspell:words encontrada
// Parity cases for the lumen-dioxus overlays group: feedback states, progress bars, toasts,
// dialogs, search dialogs, menus, popovers, tooltips, tours, and confirmation popovers. Rendered by
// scripts/generate-dioxus-fixtures.mjs into packages/dioxus/tests/fixtures/overlays.json and checked
// by packages/dioxus/tests/parity_overlays.rs. Open states are left out: lumen-dioxus renders a
// dismiss layer and the `open` attribute in the tree instead of the top layer, so those states are
// covered by packages/dioxus/tests/overlays_behavior.rs. RouteProgress is checked there too,
// because lumen-dioxus marks its root `data-ui-owner="dioxus"` instead of "react".
export default ({ h, L }) => {
  const dialogParts = [
    h(L.DialogHeader, { key: 'header' }, h(L.DialogTitle, { id: 'profile-title' }, 'Edit profile')),
    h(L.DialogBody, { key: 'body' }, 'Update your display name.'),
    h(L.DialogFooter, { key: 'footer' }, h(L.DialogClose, { variant: 'secondary' }, 'Close'))
  ]

  // biome-ignore lint/correctness/noComponentHookFactories: fixture modules receive React's `h` and the lumen-react build at runtime, so cases that call hooks are defined inside the factory.
  const SheetCase = () => {
    const sheet = L.useDialog()

    return h(
      'div',
      null,
      h(L.Button, { ...sheet.triggerProps, variant: 'outline' }, 'Open details'),
      h(
        L.Sheet,
        { ...sheet.dialogProps, 'aria-labelledby': 'details-title' },
        h('h2', { id: 'details-title' }, 'Details')
      )
    )
  }

  // biome-ignore lint/correctness/noComponentHookFactories: fixture modules receive React's `h` and the lumen-react build at runtime, so cases that call hooks are defined inside the factory.
  const StartSheetCase = () => {
    const sheet = L.useDialog()

    return h(
      L.Sheet,
      { ...sheet.dialogProps, 'aria-label': 'Navigation', className: 'extra', glass: 'subtle', side: 'start' },
      'Links'
    )
  }

  // biome-ignore lint/correctness/noComponentHookFactories: fixture modules receive React's `h` and the lumen-react build at runtime, so cases that call hooks are defined inside the factory.
  const DrawerCase = () => {
    const drawer = L.useDialog()

    return h(L.Drawer, { ...drawer.dialogProps, glass: 'subtle' }, 'Filters')
  }

  // biome-ignore lint/correctness/noComponentHookFactories: fixture modules receive React's `h` and the lumen-react build at runtime, so cases that call hooks are defined inside the factory.
  const ContextMenuCase = () => {
    const menu = L.useContextMenu()

    return h(
      'div',
      null,
      h(L.Button, { ...menu.triggerProps, variant: 'outline' }, 'Project actions'),
      h(
        L.ContextMenu,
        { ...menu.menuProps, 'aria-label': 'Project actions' },
        h('button', { role: 'menuitem', type: 'button' }, 'Duplicate'),
        h('button', { role: 'menuitem', type: 'button' }, 'Rename')
      )
    )
  }

  const dropdownItems = [
    h(L.DropdownMenuItem, { key: 'edit' }, 'Edit'),
    h(L.DropdownMenuItem, { key: 'duplicate', status: 'Ctrl+D' }, 'Duplicate'),
    h(L.DropdownMenuSeparator, { key: 'separator' }),
    h(L.DropdownMenuItem, { disabled: true, key: 'delete' }, 'Delete')
  ]

  return {
    'alert-dialog-closed': h(
      L.AlertDialog,
      { 'aria-describedby': 'confirm-body', 'aria-labelledby': 'confirm-title' },
      h('h2', { id: 'confirm-title' }, 'Delete project?'),
      h('p', { id: 'confirm-body' }, 'This cannot be undone.')
    ),
    'alert-dialog-glass': h(L.AlertDialog, { className: 'extra', glass: 'strong' }, 'Confirm'),
    'callout-default': h(L.Callout, null, 'Read the migration guide first.'),
    'callout-labelled': h(L.Callout, { 'aria-label': 'Tip', className: 'extra' }, 'Tip'),
    'callout-with-label': h(L.Callout, { label: 'Compatibility' }, 'Requires Safari 16.4 or newer.'),
    'context-menu-controlled': h(ContextMenuCase),
    'context-menu-glass': h(
      L.ContextMenu,
      { 'aria-label': 'Actions', glass: 'subtle' },
      h('button', { role: 'menuitem', type: 'button' }, 'Copy')
    ),
    'context-menu-static': h(
      L.ContextMenu,
      { 'aria-label': 'Project actions', id: 'project-menu' },
      h('button', { role: 'menuitem', type: 'button' }, 'Duplicate'),
      h('button', { role: 'menuitem', type: 'button' }, 'Delete')
    ),
    'dialog-alert-responsive': h(L.Dialog, { alert: true, layout: 'responsive' }, 'Alert'),
    'dialog-closed': h(L.Dialog, { 'aria-labelledby': 'profile-title' }, ...dialogParts),
    'dialog-form-alert': h(
      L.AlertDialog,
      { 'aria-labelledby': 'delete-title' },
      h(
        L.DialogForm,
        null,
        h(L.DialogHeader, null, h(L.DialogTitle, { id: 'delete-title' }, 'Delete project?')),
        h(
          L.DialogFooter,
          null,
          h(L.DialogClose, { variant: 'secondary' }, 'Cancel'),
          h(L.Button, { type: 'submit', variant: 'destructive' }, 'Delete')
        )
      )
    ),
    'dialog-form-closed': h(
      L.Dialog,
      { 'aria-labelledby': 'rename-title' },
      h(L.DialogForm, { id: 'rename-form' }, ...dialogParts)
    ),
    'dialog-form-render': h(L.DialogForm, { className: 'extra' }, ({ errors, pending }) => [
      h(L.ErrorSummary, { errors, id: 'rename-errors', key: 'summary' }),
      h(L.Button, { key: 'submit', loading: pending, type: 'submit' }, 'Save')
    ]),
    'dialog-fullscreen-glass': h(L.Dialog, { className: 'extra', glass: true, layout: 'fullscreen' }, 'Full'),
    'dialog-title-h3': h(L.DialogTitle, { as: 'h3', className: 'extra' }, 'Section'),
    'drawer-dialog': h(DrawerCase),
    'dropdown-menu-closed': h(
      L.DropdownMenu,
      null,
      h(L.DropdownMenuTrigger, { className: 'ui-button ui-button--outline' }, 'Actions'),
      h(L.DropdownMenuContent, { 'aria-label': 'Project actions' }, ...dropdownItems)
    ),
    'dropdown-menu-glass': h(
      L.DropdownMenu,
      { className: 'extra', glass: 'strong' },
      h(L.DropdownMenuTrigger, null, 'More'),
      h(L.DropdownMenuContent, null, h(L.DropdownMenuItem, null, 'Archive'))
    ),
    'empty-compact-glass': h(L.Empty, { glass: 'subtle', variant: 'compact' }, h('p', null, 'Nothing yet.')),
    'empty-default': h(L.Empty, null, h('h3', null, 'No results'), h('p', null, 'Try another search.')),
    'error-state-assertive': h(L.ErrorState, {
      announce: 'assertive',
      graphic: false,
      headingLevel: 3,
      title: 'Payment failed'
    }),
    'error-state-default': h(L.ErrorState, { title: 'Something went wrong' }),
    'error-state-full': h(
      L.ErrorState,
      {
        actions: h(L.Button, null, 'Retry'),
        description: 'Check your connection and try again.',
        id: 'sync-error',
        kind: 'offline',
        layout: 'compact',
        reference: 'ERR-42',
        referenceLabel: 'Request',
        title: 'You are offline'
      },
      h('p', null, 'Changes are saved locally.')
    ),
    'error-state-not-found': h(L.ErrorState, { homeHref: '/', kind: 'not-found', layout: 'page' }),
    'error-state-not-found-localized': h(L.ErrorState, {
      actions: h(L.Button, null, 'Buscar'),
      description: '',
      headingLevel: 1,
      homeHref: 'https://example.com',
      homeLabel: 'Ir al inicio',
      kind: 'not-found',
      title: 'Página no encontrada'
    }),
    'error-state-unsafe-home': h(L.ErrorState, { homeHref: 'javascript:alert(1)', title: 'Something went wrong' }),
    'error-state-polite-page': h(L.ErrorState, {
      announce: 'polite',
      className: 'extra',
      graphic: h('span', null, '!'),
      headingLevel: 1,
      layout: 'page',
      title: 'Page unavailable'
    }),
    'hover-card-closed': h(
      L.HoverCard,
      null,
      h(L.PopoverTrigger, { variant: 'link' }, '@santi020k'),
      h(L.PopoverPanel, null, 'Design systems and tooling.')
    ),
    'hover-card-glass': h(L.HoverCard, { glass: true }, h(L.PopoverTrigger, null, 'Preview')),
    'popconfirm-closed': h(L.Popconfirm, null, 'Delete'),
    'popconfirm-custom': h(
      L.Popconfirm,
      { cancelLabel: 'Keep', className: 'extra', confirmLabel: 'Remove', disabled: true, title: 'Remove this member?' },
      'Remove member'
    ),
    'popover-closed': h(
      L.Popover,
      null,
      h(L.PopoverTrigger, { variant: 'outline' }, 'Open details'),
      h(L.PopoverPanel, { 'aria-label': 'Details' }, 'Panel content')
    ),
    'popover-glass': h(L.Popover, { className: 'extra', glass: 'subtle' }, h(L.PopoverTrigger, null, 'Glass')),
    'scroll-progress-bottom-tone': h(L.ScrollProgress, {
      'aria-label': 'Article progress',
      position: 'bottom',
      targetId: 'article',
      tone: 'success'
    }),
    'scroll-progress-default': h(L.ScrollProgress),
    'search-dialog-default': h(L.SearchDialog, { id: 'site-search' }),
    'search-dialog-labels': h(L.SearchDialog, {
      'aria-describedby': 'search-hint',
      className: 'docs-search',
      id: 'docs-search',
      labels: {
        close: 'Done',
        empty: ' ',
        failure: 'Offline.',
        field: 'Query',
        loading: 'Loading…',
        results: '{count} pages',
        retry: 'Try again',
        title: ' Find docs '
      },
      shortcut: false
    }),
    'search-dialog-trigger-children': h(
      L.SearchDialogTrigger,
      { fallbackHref: '/search', target: 'site-search' },
      h('span', { className: 'extra' }, 'Find pages')
    ),
    'search-dialog-trigger-default': h(L.SearchDialogTrigger, { fallbackHref: '/search', target: 'site-search' }),
    'search-dialog-trigger-label': h(L.SearchDialogTrigger, {
      'aria-label': 'Search the docs',
      className: 'nav-search',
      fallbackHref: '/search?from=nav',
      label: ' Find ',
      target: 'site-search'
    }),
    'sheet-dialog': h(SheetCase),
    'sheet-start-glass': h(StartSheetCase),
    'skeleton-circle-named': h(L.Skeleton, {
      'aria-label': 'Loading avatar',
      animation: 'none',
      height: 48,
      shape: 'circle',
      width: 48
    }),
    'skeleton-default': h(L.Skeleton),
    'skeleton-solid': h(L.Skeleton, { pattern: 'solid' }),
    'skeleton-dots': h(L.Skeleton, { animation: 'pulse', loaded: false, pattern: 'dots', shape: 'text' }, 'Ada'),
    'skeleton-text-pulse': h(L.Skeleton, {
      animation: 'pulse',
      className: 'extra',
      height: '0.75rem',
      shape: 'text',
      width: '60%'
    }),
    'skeleton-unsafe-size': h(L.Skeleton, { height: 'url(x)', width: '1rem; color: red' }),
    'status-dot-blank-label': h(L.StatusDot, { label: '   ', tone: 'danger' }),
    'status-dot-default': h(L.StatusDot),
    'status-dot-labelled': h(L.StatusDot, { className: 'extra', label: 'Online', pulse: true, tone: 'success' }),
    'toast-default': h(L.Toast, null, h('strong', null, 'Saved'), h('p', null, 'Your changes are live.')),
    'toast-destructive-glass': h(L.Toast, { glass: true, variant: 'destructive' }, 'Build failed'),
    'toast-overrides': h(
      L.Toast,
      { 'aria-live': 'off', className: 'extra', role: 'log', variant: 'success' },
      'Synced'
    ),
    'toast-provider-empty': h(L.ToastProvider, null, h('p', null, 'App')),
    'toast-provider-top-left': h(L.ToastProvider, { maxCount: 2, placement: 'top-left' }, 'App'),
    'toast-viewport-custom': h(L.ToastViewport, { 'aria-label': 'Alerts', maxCount: 2, placement: 'top-left' }),
    'toast-viewport-default': h(L.ToastViewport),
    'tooltip-closed': h(
      L.Tooltip,
      null,
      h(L.Button, { 'aria-label': 'Copy', size: 'icon', variant: 'ghost' }, 'C'),
      h(L.TooltipContent, { className: 'extra' }, 'Copy to clipboard')
    ),
    'tour-hidden': h(L.Tour, {
      steps: [
        { content: 'Search every component.', target: '#search', title: 'Search' },
        { content: 'Switch themes here.', target: '#theme' }
      ]
    }),
    'tour-open-labels': h(
      L.Tour,
      {
        className: 'extra',
        closeLabel: 'Skip',
        defaultOpen: true,
        id: 'welcome-tour',
        nextLabel: 'Continue',
        steps: [{ content: 'Only step.', target: '#only', title: 'Welcome' }]
      },
      h('p', null, 'Extra')
    )
  }
}
