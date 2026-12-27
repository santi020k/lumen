// Parity cases for the lumen-dioxus data group: stats, meters, ratings, timelines, descriptions,
// tables, trees, lists, dashboards, the theme builder, the world map, and the AI surfaces.
// Timer, ReorderableList, and PromptComposer markup differs on purpose (data-ui-owner and the
// textarea value), and the DataTable table cases contain ARIA role names the repository spelling
// dictionary does not list yet; both are compared with lumen-react markup in
// packages/dioxus/tests/data_behavior.rs instead. Rendered by scripts/generate-dioxus-fixtures.mjs
// into packages/dioxus/tests/fixtures/data.json and checked by packages/dioxus/tests/parity_data.rs.
const mapCountries = [
  { id: 'BR', labelX: 330, labelY: 250, name: 'Brazil', path: 'M300 220L360 220L360 290L300 290Z' },
  { id: 'CO', labelX: 280, labelY: 200, name: 'Colombia', path: 'M270 190L295 190L295 215L270 215Z' },
  { id: 'PE', labelX: 270, labelY: 240, name: 'Peru', path: 'M260 225L285 225L285 260L260 260Z' }
]

const viewState = {
  density: 'comfortable',
  filters: [],
  pagination: { pageIndex: 0, pageSize: 25 },
  search: '',
  sorting: [],
  visibility: {}
}

const tableColumns = [
  { header: 'Name', key: 'name', sortable: true },
  { header: 'Role', key: 'role' },
  { header: 'Seats', key: 'seats', sort: 'number', sortable: true, wide: true }
]

export default ({ h, L }) => ({
  'approval-card-approved': h(L.ApprovalCard, {
    label: 'Deploy to production',
    requestId: 'req-2',
    status: 'approved',
    statusLabel: 'Approved by Ada'
  }),
  'approval-card-pending': h(
    L.ApprovalCard,
    { label: 'Delete 3 files', requestId: 'req-1', statusLabel: 'Waiting for a decision' },
    h('p', null, 'The agent wants to remove generated files.')
  ),
  'change-summary': h(L.ChangeSummary, {
    items: [
      { after: 'Pro', before: 'Free', changed: true, id: 'plan', label: 'Plan' },
      { after: 'Monthly', before: 'Monthly', changed: false, id: 'billing', label: 'Billing' }
    ],
    summary: '1 of 2 fields changed'
  }),
  'change-summary-labels': h(L.ChangeSummary, {
    afterLabel: 'Proposed',
    beforeLabel: 'Current',
    className: 'extra',
    items: [{ after: '20', before: '10', changed: true, id: 'seats', label: 'Seats' }],
    label: 'Review'
  }),
  'data-table-children': h(
    L.DataTable,
    null,
    h('table', null, h('tbody', null, h('tr', null, h('td', null, 'Static'))))
  ),
  'data-table-saved-views': h(L.DataTableSavedViews, {
    activeId: 'mine',
    onApply: () => undefined,
    onRemove: () => undefined,
    onSave: () => undefined,
    onUpdate: () => undefined,
    resetState: viewState,
    state: viewState,
    views: [
      { id: 'mine', label: 'My records', state: viewState },
      { id: 'open', label: 'Open', state: viewState }
    ]
  }),
  'data-table-saved-views-disabled': h(L.DataTableSavedViews, {
    disabled: true,
    onApply: () => undefined,
    onSave: () => undefined,
    resetState: viewState,
    state: viewState,
    views: []
  }),
  'data-table-sort-controls': h(L.DataTableSortControls, {
    columns: tableColumns,
    onSortChange: () => undefined,
    sort: { direction: 'descending', key: 'seats' }
  }),
  'data-table-sort-controls-empty': h(L.DataTableSortControls, {
    columns: tableColumns,
    disabled: true,
    label: 'Order',
    onSortChange: () => undefined,
    sort: null
  }),
  'description-parts': h(
    L.Descriptions,
    null,
    h(
      L.DescriptionItem,
      { className: 'extra' },
      h(L.DescriptionTerm, null, 'Owner'),
      h(L.DescriptionDetail, null, 'Ada')
    )
  ),
  'descriptions-items': h(L.Descriptions, {
    columns: 2,
    items: [
      { label: 'Plan', value: 'Pro' },
      { label: 'Seats', value: '12' }
    ]
  }),
  'filter-bar-plain': h(L.FilterBar, {
    filters: [{ id: 'status', label: 'Status', value: 'Open' }],
    resultLabel: '12 results'
  }),
  'filter-bar-removable': h(
    L.FilterBar,
    {
      filters: [
        { id: 'status', label: 'Status', value: 'Open' },
        { id: 'owner', label: 'Owner', value: 'Ada' }
      ],
      onRemoveFilter: () => undefined,
      onReset: () => undefined,
      pending: true,
      resultLabel: 'Updating results'
    },
    h('span', null, 'Controls')
  ),
  'message-actions-disabled': h(L.MessageActions, {
    copyValue: 'Draft answer',
    disabled: true,
    feedback: 'negative',
    messageId: 'm3',
    retry: true
  }),
  'message-actions-rated': h(L.MessageActions, {
    copyValue: 'The quarterly total is 4,200.',
    defaultFeedback: 'positive',
    messageId: 'm1',
    retry: true
  }),
  'message-actions-unrated': h(
    L.MessageActions,
    {
      className: 'extra',
      label: 'Reply actions',
      messageId: 'm2',
      negativeLabel: 'Not helpful',
      positiveLabel: 'Helpful'
    },
    h('span', null, 'Shared')
  ),
  'message-actions-without-id': h(L.MessageActions, { messageId: '', retry: true, showFeedback: false }),
  'meter-default': h(L.Meter, { 'aria-label': 'Storage', max: 100, min: 0, value: 42 }),
  'meter-segmented': h(L.Meter, { 'aria-label': 'Seats', max: 5, min: 0, segments: 5, value: 3 }),
  'meter-value-label': h(L.Meter, { max: 2000, min: 0, value: 1250, valueLabel: '{value} MB of {max} MB' }),
  'prompt-suggestions-disabled': h(
    L.PromptSuggestions,
    { disabled: true, label: 'Try asking', suggestions: [{ label: 'Plan a trip' }] },
    h('span', null, 'More ideas')
  ),
  'prompt-suggestions-empty': h(L.PromptSuggestions, { suggestions: [{ label: '   ' }] }),
  'prompt-suggestions-target': h(L.PromptSuggestions, {
    submitOnSelect: true,
    suggestions: [
      { label: 'Summarize', value: 'Summarize this thread' },
      { label: ' Draft a reply ', value: '  ' },
      { label: '' },
      { label: 'Summarize', value: 'Summarize this thread' }
    ],
    target: 'composer'
  }),
  'rating-default': h(L.Rating, { value: 3 }),
  'rating-form': h(L.Rating, { 'aria-label': 'Score', name: 'score', starLabel: '{star}/{max}', value: 0 }),
  'rating-readonly': h(L.Rating, { className: 'extra', max: 3, readonly: true, value: 2 }),
  'reasoning-complete': h(L.Reasoning, { className: 'extra', label: 'Thought for 12 seconds' }, 'Checked the totals'),
  'reasoning-default-open': h(
    L.Reasoning,
    { collapseOnComplete: false, defaultOpen: true, label: 'Thought for 3 seconds', status: 'complete' },
    h('p', null, 'Compared both plans')
  ),
  'reasoning-streaming': h(
    L.Reasoning,
    { label: 'Thinking…', status: 'streaming' },
    h('p', null, 'Comparing the two plans')
  ),
  'source-citation-safe': h(L.SourceCitation, { href: 'https://example.com/report', label: 'Annual report' }),
  'source-citation-local': h(L.SourceCitation, { href: '/docs/guide', label: 'Guide' }, ' (p. 4)'),
  'source-citation-unsafe': h(L.SourceCitation, { href: 'javascript:alert(1)', label: 'Blocked' }),
  'stat-composed': h(
    L.Stat,
    { as: 'article', tone: 'success', variant: 'accent' },
    h(L.StatIcon, null, '$'),
    h(L.StatLabel, null, 'Revenue'),
    h(L.StatValue, null, '$12,400'),
    h(L.StatTrend, { tone: 'success' }, '+8%'),
    h(L.StatDescription, null, 'Since last month')
  ),
  'stat-default': h(L.Stat, { label: 'Users', value: '1,204' }),
  'stat-group': h(L.StatGroup, { 'aria-label': 'Usage', dividers: true }, h(L.Stat, { label: 'Seats', value: '12' })),
  'stat-group-plain': h(L.StatGroup, null, 'Stats'),
  'stat-trend-default': h(L.StatTrend, null, '0%'),
  'stream-message-streaming': h(
    L.StreamMessage,
    { status: 'streaming', statusLabel: 'Writing a reply' },
    h('p', null, 'Here is the summary')
  ),
  'stream-message-complete': h(
    L.StreamMessage,
    { label: 'Lumen', sources: h('p', null, 'Sources'), status: 'complete', statusLabel: 'Done' },
    'Finished'
  ),
  table: h(L.Table, null, h('table', null, h('tbody', null, h('tr', null, h('td', null, 'Cell'))))),
  'table-records-sticky': h(L.Table, { glass: true, layout: 'records', stickyFirstColumn: true }, 'Rows'),
  'theme-builder': h(L.ThemeBuilder, { 'aria-label': 'Theme' }, h('p', null, 'Controls')),
  'theme-builder-glass': h(L.ThemeBuilder, { glass: 'strong' }, 'Glass'),
  timeline: h(
    L.Timeline,
    null,
    h(L.TimelineItem, { dot: '1' }, 'Created'),
    h(L.TimelineItem, { className: 'extra' }, 'Shipped')
  ),
  'tool-activity': h(
    L.ToolActivity,
    { label: 'Search the web', status: 'running', statusLabel: 'Searching' },
    h('p', null, '3 sources found')
  ),
  'tool-activity-default': h(L.ToolActivity, { label: 'Read file', open: true, statusLabel: 'Queued' }),
  tree: h(L.Tree, { 'aria-label': 'Files' }, h('div', { 'aria-level': 1, role: 'treeitem' }, 'src')),
  'tree-grid': h(L.TreeGrid, { 'aria-label': 'Packages', glass: 'subtle' }, h('div', { role: 'row' }, 'Row')),
  'virtual-list-children': h(L.VirtualList, { 'aria-label': 'Logs', itemSize: 32 }, h('div', null, 'Line')),
  'virtual-list-data': h(L.VirtualList, {
    'aria-label': 'Records',
    getKey: item => item,
    itemSize: 40,
    items: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    overscan: 2,
    renderItem: item => h('span', null, item)
  }),
  'world-map-assemble': h(L.WorldMap, {
    animated: 'assemble',
    countries: mapCountries,
    highlightedCountries: ['CO'],
    label: 'Travel map'
  }),
  'world-map-dotted': h(L.WorldMap, {
    countries: mapCountries,
    defaultSelectedCountry: 'co',
    heading: 'Coverage',
    highlightedCountries: ['br', 'XX', 'CO'],
    label: 'Office map',
    labels: { BR: 'Brasil' },
    markers: [{ id: 'bog', label: 'Bogota', latitude: 4.7, longitude: -74.1 }]
  }),
  'world-map-routes': h(L.WorldMap, {
    countries: mapCountries,
    label: 'Trip map',
    markers: [{ id: 'lis', label: 'Lisbon', latitude: 38.72, longitude: -9.14 }],
    routes: [
      { from: 'co', to: 'BR' },
      {
        from: { label: 'Lisbon', latitude: 38.72, longitude: -9.14 },
        label: 'Summer',
        status: 'done',
        to: 'PE'
      }
    ]
  }),
  'world-map-solid': h(L.WorldMap, {
    countries: mapCountries,
    interactive: false,
    label: 'Static map',
    variant: 'solid',
    zoomable: false
  }),
  'world-map-still': h(L.WorldMap, { animated: false, countries: mapCountries, label: 'Still map' })
})
