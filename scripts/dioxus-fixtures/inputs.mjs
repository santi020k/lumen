// Parity cases for the lumen-dioxus inputs group: option lists, comboboxes, numeric fields,
// choice groups, and form helpers. Rendered by scripts/generate-dioxus-fixtures.mjs into
// packages/dioxus/tests/fixtures/inputs.json and checked by tests/parity_inputs.rs.
// Components whose Dioxus markup deliberately differs from lumen-react (ARIA-button controls,
// in-tree panels, the Native slider) are asserted in tests/inputs_*.rs instead.
// cspell:words Asiento asientos Escenario libres Queda Quedan
const listBoxFruit = ['Apple', { disabled: true, label: 'Banana', value: 'banana' }, 'Cherry']

const listBoxReviewers = [
  { disabled: true, label: 'Amina', value: 'amina' },
  { label: 'Bruno', value: 'bruno' },
  { label: 'Chen', value: 'chen' }
]

const nativeSelectStatus = [
  'Draft',
  { label: 'Published', value: 'published' },
  { disabled: true, label: 'Archived', value: 'archived' }
]

const seatMapLegroom = { id: 'legroom', label: 'Extra legroom', price: '$24', tone: 'accent' }
const seatMapStatuses = { '12A': 'taken', '12D': 'held', '14B': 'taken', '14D': 'blocked' }

const seatMapCabin = [12, 13, 14].map(row => ({
  label: String(row),
  note: row === 13 ? 'Exit' : undefined,
  seats: ['A', 'B', ' ', 'D', 'E'].map(letter =>
    letter === ' '
      ? null
      : {
          accessible: `${row}${letter}` === '14E',
          id: `${row}${letter}`,
          label: letter,
          status: seatMapStatuses[`${row}${letter}`],
          tier: row < 14 ? 'legroom' : undefined
        }
  ),
  spaceBefore: row === 13
}))

const seatMapTables = ['Aurora', ''].map((label, table) => ({
  id: `table-${table}`,
  label,
  rows: [
    {
      seats: Array.from({ length: 4 + table }, (_, seat) => ({
        id: `${table}-${seat + 1}`,
        label: String(seat + 1),
        status: seat === 1 ? 'taken' : 'available'
      }))
    }
  ]
}))

const selectPlans = ['Free', 'Pro', { disabled: true, label: 'Team', value: 'team' }]
const comboboxFrameworks = ['Astro', 'React', 'Web Components']
const mentionsPeople = ['alice', 'bob', 'carol']

const tagGroupRemovable = (h, value, label) =>
  h(
    'span',
    { 'data-ui-tag': true, 'data-value': value, role: 'listitem' },
    label,
    h('button', { 'aria-label': `Remove ${label}`, 'data-ui-tag-remove': true, type: 'button' }, 'Remove')
  )

const characterCountLocale = 'en'
const formFieldVariants = ['outline', 'filled', 'underline', 'quiet']
const formLabelPlacements = ['top', 'inside', 'start']
const settingsRowControl = h => control => h('input', { ...control, type: 'checkbox' })

export default ({ h, L }) => ({
  'amount-field-default': h(L.AmountField, { 'aria-label': 'Amount', defaultValue: '1234.5', name: 'amount' }),
  'amount-field-disabled-readonly': h(L.AmountField, {
    'aria-label': 'Units',
    defaultValue: '1234567',
    disabled: true,
    form: 'order',
    fractionDigits: 0,
    name: 'units',
    readOnly: true
  }),
  'amount-field-empty': h(L.AmountField, null),
  'amount-field-es-co-controlled': h(L.AmountField, {
    'aria-label': 'Monto',
    allowNegative: true,
    className: 'extra',
    invalidMessage: 'Revise el monto.',
    locale: 'es-CO',
    max: '5000',
    min: '-5000',
    rangeOverflowMessage: 'Máximo {max}.',
    rangeUnderflowMessage: 'Mínimo {min}.',
    required: true,
    value: '-1234.50'
  }),
  'autocomplete-default': h(L.Autocomplete, { list: 'fruit-list' }),
  'autocomplete-placeholder-class': h(L.Autocomplete, {
    className: 'extra',
    list: 'city-list',
    name: 'city',
    placeholder: 'Search cities',
    type: 'text'
  }),
  'autocomplete-readonly-value': h(L.Autocomplete, {
    'aria-label': 'Fruit',
    disabled: true,
    list: 'fruit-list',
    readOnly: true,
    value: 'Mango'
  }),
  'character-count-custom-labels-class': h(L.CharacterCount, {
    className: 'extra',
    locale: characterCountLocale,
    max: 5,
    overLabel: '{count} de más',
    remainingLabel: { one: 'Queda {count}', other: 'Quedan {count}' },
    title: 'Bio length',
    value: 'abcd'
  }),
  'character-count-invalid-max': h(L.CharacterCount, { locale: characterCountLocale, max: 0, value: 'abc' }),
  'character-count-near': h(L.CharacterCount, { locale: characterCountLocale, max: 30, value: 'a'.repeat(12) }),
  'character-count-over-graphemes': h(L.CharacterCount, {
    locale: characterCountLocale,
    max: 3,
    value: '👍🏽é👨‍👩‍👧!'
  }),
  'character-count-thousands': h(L.CharacterCount, { locale: characterCountLocale, max: 2000, value: 'a' }),
  'character-count-within': h(L.CharacterCount, { locale: characterCountLocale, max: 10, value: 'hello' }),
  'checkbox-group-default': h(
    L.CheckboxGroup,
    { legend: 'Notifications' },
    h('label', null, h('input', { name: 'alerts', type: 'checkbox', value: 'product' }), ' Product alerts'),
    h('label', null, h('input', { name: 'alerts', type: 'checkbox', value: 'billing' }), ' Billing updates')
  ),
  'checkbox-group-disabled': h(
    L.CheckboxGroup,
    { disabled: true, legend: 'Locked' },
    h('span', null, 'Managed by an admin')
  ),
  'checkbox-group-horizontal-invalid': h(
    L.CheckboxGroup,
    { 'aria-label': 'Days', className: 'extra', invalid: true, orientation: 'horizontal' },
    h('span', null, 'Monday')
  ),
  'checkbox-group-no-legend': h(L.CheckboxGroup, { legend: '' }, 'Choices'),
  // CheckboxCard and RadioCard rows render ARIA buttons, so tests/inputs_choices_markup.rs covers them.
  'choice-list-default': h(
    L.ChoiceList,
    { legend: 'Delivery' },
    h('span', null, 'Standard'),
    h('span', null, 'Express')
  ),
  'choice-list-disabled-class': h(
    L.ChoiceList,
    { 'aria-label': 'Topics', className: 'extra', disabled: true },
    h('span', null, 'Design')
  ),
  'choice-list-no-legend': h(L.ChoiceList, { legend: '' }, 'Choices'),
  'combobox-aria-label': h(L.Combobox, {
    'aria-label': 'Framework',
    list: 'framework-aria',
    options: comboboxFrameworks
  }),
  'combobox-aria-labelledby': h(L.Combobox, {
    'aria-labelledby': 'framework-heading',
    label: 'Framework',
    list: 'framework-labelledby',
    options: comboboxFrameworks
  }),
  'combobox-clear-blank': h(L.Combobox, {
    clearLabel: '  ',
    defaultValue: 'Astro',
    emptyMessage: '',
    label: 'Framework',
    list: 'framework-clear-blank',
    options: comboboxFrameworks
  }),
  'combobox-clear-empty': h(L.Combobox, {
    clearLabel: 'Clear framework',
    defaultValue: 'Astro',
    emptyMessage: 'No frameworks match',
    label: 'Framework',
    list: 'framework-clear',
    options: comboboxFrameworks
  }),
  'combobox-default': h(L.Combobox, { label: 'Framework', list: 'framework-options', options: comboboxFrameworks }),
  'combobox-disabled': h(L.Combobox, {
    defaultValue: 'Astro',
    disabled: true,
    label: 'Framework',
    list: 'framework-disabled',
    options: comboboxFrameworks
  }),
  'combobox-filtered-class': h(L.Combobox, {
    className: 'extra',
    defaultValue: ' RE ',
    id: 'framework',
    label: 'Framework',
    list: 'framework-filtered',
    name: 'framework',
    options: comboboxFrameworks,
    placeholder: 'Pick a framework',
    wrapperClassName: 'wrap'
  }),
  'combobox-no-options': h(L.Combobox, { label: 'Empty', list: 'framework-empty' }),
  'combobox-readonly-search': h(L.Combobox, {
    label: 'Framework',
    list: 'framework-readonly',
    options: comboboxFrameworks,
    readOnly: true,
    type: 'search',
    value: 'web'
  }),
  'combobox-select': h(L.Combobox, {
    defaultValue: 'react',
    label: 'Framework',
    list: 'framework-select',
    mode: 'select',
    name: 'framework',
    options: [
      { label: 'Astro', value: 'astro' },
      { label: 'React', value: 'react' }
    ]
  }),
  'combobox-select-clear': h(L.Combobox, {
    clearLabel: 'Clear framework',
    defaultValue: 'react',
    label: 'Framework',
    list: 'framework-select-clear',
    mode: 'select',
    name: 'framework',
    options: [
      { label: 'Astro', value: 'astro' },
      { label: 'React', value: 'react' }
    ]
  }),
  'combobox-select-clear-disabled': h(L.Combobox, {
    clearLabel: 'Clear framework',
    defaultValue: 'react',
    disabled: true,
    label: 'Framework',
    list: 'framework-select-clear-disabled',
    mode: 'select',
    name: 'framework',
    options: [
      { label: 'Astro', value: 'astro' },
      { label: 'React', value: 'react' }
    ]
  }),
  'combobox-select-empty-disabled': h(L.Combobox, {
    disabled: true,
    label: 'Framework',
    list: 'framework-select-disabled',
    mode: 'select',
    name: 'framework',
    options: comboboxFrameworks
  }),
  'error-summary-empty': h(L.ErrorSummary, null),
  'error-summary-field-errors': h(L.ErrorSummary, {
    errors: [
      { controlId: 'email', message: 'Enter an email address.', name: 'email' },
      { message: 'Enter your name.', name: 'name' },
      { controlId: 'age', message: '  ', name: 'age' }
    ]
  }),
  'error-summary-form-errors-heading': h(L.ErrorSummary, {
    className: 'extra',
    errors: {
      fields: [{ code: 'taken', controlId: 'username', message: ' That name is taken. ', name: 'username' }],
      form: ['The server rejected the request.', ' ']
    },
    heading: 'Fix 2 problems',
    id: 'signup-errors'
  }),
  'error-summary-record': h(L.ErrorSummary, {
    errors: { email: 'Enter an email address.', form: 'Try again later.', name: '  ', root: 'Session expired.' }
  }),
  'field-group-class-disabled': h(
    L.FieldGroup,
    { 'aria-label': 'Address', className: 'extra', disabled: true, id: 'address' },
    h(L.Field, null, 'Street')
  ),
  'field-group-default': h(
    L.FieldGroup,
    { legend: 'Card details' },
    h(
      L.Field,
      { controlId: 'card-number' },
      h(L.Label, { htmlFor: 'card-number' }, 'Card number'),
      h(L.Input, { id: 'card-number' })
    ),
    h(
      L.Field,
      { controlId: 'card-expiry', span: 'half' },
      h(L.Label, { htmlFor: 'card-expiry' }, 'Expiry'),
      h(L.Input, { id: 'card-expiry' })
    ),
    h(
      L.Field,
      { controlId: 'card-code', span: 'half' },
      h(L.Label, { htmlFor: 'card-code' }, 'Code'),
      h(L.Input, { id: 'card-code' })
    )
  ),
  'field-group-no-legend': h(L.FieldGroup, { legend: '' }, 'Fields'),
  'form-actions-default': h(L.FormActions, null, h(L.Button, { type: 'submit' }, 'Save')),
  'form-actions-empty-status': h(L.FormActions, { status: '' }, 'Save'),
  'form-actions-sticky-status-class': h(
    L.FormActions,
    { className: 'extra', id: 'actions', status: 'Unsaved changes', sticky: true },
    h(L.Button, { type: 'reset', variant: 'ghost' }, 'Discard'),
    h(L.Button, { type: 'submit' }, 'Save changes')
  ),
  'form-busy-override': h(L.Form, { 'aria-busy': false, status: 'submitting' }, 'Saving'),
  'form-default': h(L.Form, null, h(L.Button, { type: 'submit' }, 'Save')),
  'form-enhanced-success-class': h(
    L.Form,
    { action: '/signup', className: 'extra', enhance: true, method: 'post', status: 'success' },
    'Saved'
  ),
  'form-error': h(L.Form, { status: 'error' }, 'Failed'),
  ...Object.fromEntries(
    formFieldVariants.map(fieldVariant => [`form-field-variant-${fieldVariant}`, h(L.Form, { fieldVariant }, 'Fields')])
  ),
  'form-filled-inside': h(
    L.Form,
    { className: 'extra', enhance: true, fieldVariant: 'filled', labelPlacement: 'inside' },
    'Fields'
  ),
  ...Object.fromEntries(
    formLabelPlacements.map(labelPlacement => [
      `form-label-placement-${labelPlacement}`,
      h(L.Form, { labelPlacement }, 'Fields')
    ])
  ),
  'form-section-default': h(L.FormSection, { title: 'Profile' }, h(L.Field, null, 'Name')),
  'form-section-empty-description': h(L.FormSection, { description: '', headingLevel: 9, title: 'Contact' }, 'Fields'),
  'form-section-options': h(
    L.FormSection,
    {
      className: 'extra',
      description: 'People see this on your public page.',
      headingLevel: 3,
      id: 'profile',
      title: 'Profile'
    },
    h(L.Field, null, 'Name')
  ),
  'form-submitting': h(L.Form, { status: 'submitting' }, 'Saving'),
  'inline-edit-constraints': h(L.InlineEdit, {
    label: 'Code',
    maxLength: 8,
    name: 'code',
    pattern: '[A-Z]+',
    placeholder: 'ABC',
    required: true,
    value: 'XYZ'
  }),
  'inline-edit-default': h(L.InlineEdit, { defaultValue: 'Quarterly report', id: 'title', label: 'Title' }),
  'inline-edit-empty-heading': h(L.InlineEdit, {
    className: 'extra',
    'data-error-required': 'Write a summary.',
    headingLevel: 9,
    label: 'Summary',
    labels: { cancel: 'Discard', edit: 'Change {label}', save: 'Keep', saved: ' ' },
    placeholder: 'Add a summary'
  }),
  // React renders a textarea value as text and Dioxus as an attribute, so the multiline case
  // stays empty.
  'inline-edit-multiline': h(L.InlineEdit, {
    headingLevel: 3,
    label: 'Notes',
    maxLength: 200,
    multiline: true,
    name: 'notes',
    pattern: '[a-z]+',
    placeholder: 'Add notes',
    required: true
  }),
  'input-group-class': h(
    L.InputGroup,
    { 'aria-label': 'Search the docs', className: 'extra', role: 'group' },
    h(L.SearchField, { 'aria-label': 'Query' })
  ),
  'input-group-default': h(
    L.InputGroup,
    null,
    h('span', null, '$'),
    h(L.Input, { 'aria-label': 'Amount', id: 'amount' }),
    h('span', null, 'USD')
  ),
  'input-otp-default': h(L.InputOTP, { 'aria-label': 'Verification code' }),
  'input-otp-four-digits': h(L.InputOTP, { 'aria-label': 'Code', defaultValue: '12a3', length: 4, name: 'otp' }),
  'input-otp-invalid-disabled': h(L.InputOTP, {
    'aria-invalid': true,
    'aria-label': 'Code',
    className: 'extra',
    defaultValue: '123456',
    disabled: true,
    inputClassName: 'code-input'
  }),
  'input-otp-text-mode': h(L.InputOTP, {
    'aria-label': 'Recovery code',
    autoComplete: 'off',
    defaultValue: 'AB 12 cd',
    inputMode: 'text',
    length: 8,
    maxLength: 10,
    pattern: '[A-Za-z0-9]*'
  }),
  'list-box-aria': h(L.ListBox, {
    'aria-describedby': 'fruit-hint',
    'aria-errormessage': 'fruit-error',
    'aria-invalid': true,
    'aria-labelledby': 'fruit-heading',
    options: listBoxFruit,
    required: true
  }),
  'list-box-controlled': h(L.ListBox, { 'aria-label': 'Fruit', options: listBoxFruit, value: 'Cherry' }),
  'list-box-controlled-multiple': h(L.ListBox, {
    'aria-label': 'Fruit',
    multiple: true,
    options: listBoxFruit,
    value: ['Cherry', 'missing']
  }),
  'list-box-default': h(L.ListBox, { 'aria-label': 'Fruit', options: listBoxFruit }),
  'list-box-disabled-selection': h(L.ListBox, {
    'aria-label': 'Reviewer',
    defaultValue: 'chen',
    options: listBoxReviewers
  }),
  'list-box-empty': h(L.ListBox, { 'aria-label': 'Fruit', emptyMessage: 'Nothing to pick', options: [] }),
  'list-box-empty-disabled-required': h(L.ListBox, {
    'aria-label': 'Fruit',
    disabled: true,
    options: [],
    required: true
  }),
  'list-box-groups': h(L.ListBox, {
    'aria-label': 'Food',
    id: 'food',
    options: [
      { label: 'Apple', section: 'Fruit', value: 'apple' },
      { label: 'Pear', section: 'Fruit', value: 'pear' },
      { label: 'Kale', section: 'Leafy greens', value: 'kale' },
      { label: 'Water', value: 'water' }
    ]
  }),
  'list-box-groups-unicode': h(L.ListBox, {
    'aria-label': 'Snacks',
    id: 'snacks',
    options: [
      { label: 'Latte', section: 'Café drinks', value: 'latte with milk' },
      { label: 'Taco', section: 'Food 🌮', value: 'taco|bean wrap' }
    ]
  }),
  'list-box-label-multiple': h(L.ListBox, {
    defaultValue: ['Cherry', 'Apple'],
    label: 'Fruit',
    multiple: true,
    options: listBoxFruit
  }),
  'list-box-loading': h(L.ListBox, { 'aria-label': 'Fruit', loading: true, options: listBoxFruit }),
  'list-box-loading-message-class': h(L.ListBox, {
    'aria-label': 'Fruit',
    className: 'extra',
    loading: true,
    loadingMessage: 'Fetching fruit',
    options: []
  }),
  'mentions-custom': h(L.Mentions, {
    className: 'extra',
    id: 'comment-mentions',
    label: 'Comment',
    name: 'comment',
    options: [{ label: 'Alice Doe', value: 'alice' }, 'bob'],
    placeholder: 'Write a comment',
    trigger: '#'
  }),
  'mentions-default': h(L.Mentions, { options: mentionsPeople }),
  'mentions-no-options': h(L.Mentions, null),
  'native-select-children': h(L.NativeSelect, { options: ['Beta'] }, h('option', { value: 'alpha' }, 'Alpha')),
  'native-select-default': h(L.NativeSelect, { options: nativeSelectStatus }),
  'native-select-default-value-lg': h(L.NativeSelect, {
    className: 'extra',
    defaultValue: 'published',
    options: nativeSelectStatus,
    visualSize: 'lg'
  }),
  'native-select-disabled-required': h(L.NativeSelect, {
    disabled: true,
    id: 'status',
    name: 'status',
    options: nativeSelectStatus,
    required: true
  }),
  'native-select-placeholder': h(L.NativeSelect, {
    name: 'status',
    options: nativeSelectStatus,
    placeholder: 'Choose a status'
  }),
  'native-select-placeholder-value': h(L.NativeSelect, {
    onChange: () => undefined,
    options: nativeSelectStatus,
    placeholder: 'Choose a status',
    value: 'Draft'
  }),
  'native-select-value-sm': h(L.NativeSelect, {
    onChange: () => undefined,
    options: nativeSelectStatus,
    value: 'published',
    visualSize: 'sm'
  }),
  'number-field-bounds': h(L.NumberField, { defaultValue: '3', max: 10, min: 0, name: 'qty', step: 0.5 }),
  'number-field-default': h(L.NumberField, null),
  'number-field-readonly-class': h(L.NumberField, {
    'aria-label': 'Seats',
    className: 'extra',
    id: 'seats',
    readOnly: true,
    value: '7'
  }),
  'password-field-default': h(L.PasswordField, { id: 'password', name: 'password' }),
  'password-field-disabled': h(L.PasswordField, { disabled: true, id: 'password' }),
  'password-field-generated-id': h(L.PasswordField, null),
  'password-field-hint-error': h(L.PasswordField, {
    'aria-describedby': 'pw-policy',
    autoComplete: 'new-password',
    className: 'extra',
    error: 'Use at least 12 characters.',
    hint: 'Use 12 or more characters.',
    id: 'new-password',
    label: 'New password',
    name: 'password',
    required: true
  }),
  'password-field-localized': h(L.PasswordField, {
    hideLabel: 'Ocultar contraseña',
    hint: '',
    id: 'clave',
    label: 'Contraseña',
    showLabel: 'Mostrar contraseña'
  }),
  'radio-group-class-disabled': h(
    L.RadioGroup,
    { 'aria-label': 'Plan', className: 'extra', disabled: true },
    h('label', null, h('input', { name: 'plan', type: 'radio', value: 'team' }), ' Team')
  ),
  'radio-group-default': h(
    L.RadioGroup,
    null,
    h('legend', null, 'Theme'),
    h('label', null, h('input', { name: 'theme', type: 'radio', value: 'light' }), ' Light'),
    h('label', null, h('input', { defaultChecked: true, name: 'theme', type: 'radio', value: 'dark' }), ' Dark')
  ),
  'search-field-class-type': h(L.SearchField, {
    className: 'extra',
    name: 'q',
    placeholder: 'Search docs',
    type: 'text'
  }),
  'search-field-default': h(L.SearchField, { 'aria-label': 'Search' }),
  'seat-map-arc-localized': h(L.SeatMap, {
    defaultValue: ['A2'],
    label: 'Elige tus asientos',
    labels: {
      none: 'Ningún asiento',
      rowSummary: 'Fila {row}: {available} de {total} libres',
      seat: 'Asiento {seat}',
      stage: 'Escenario'
    },
    layout: 'arc',
    plan: 'oooo\nooxxoo\n\noooWoooo',
    showKey: false,
    showSummary: false
  }),
  'seat-map-cabin': h(L.SeatMap, {
    className: 'extra',
    defaultValue: ['13A', '12B', '12A'],
    id: 'flight',
    label: 'Choose your seats',
    layout: 'cabin',
    max: 3,
    name: 'seats',
    required: true,
    rows: seatMapCabin,
    tiers: [seatMapLegroom, { id: 'club', label: 'Club', tone: 'neutral' }]
  }),
  'seat-map-cabin-read-only': h(L.SeatMap, {
    label: 'Flight 12',
    layout: 'cabin',
    readOnly: true,
    rows: seatMapCabin,
    size: 'lg',
    stage: 'Front',
    tiers: [seatMapLegroom]
  }),
  'seat-map-capacity': h(L.SeatMap, {
    capacity: { held: 8, taken: 52, total: 80 },
    className: 'extra',
    label: 'Main hall',
    size: 'sm'
  }),
  'seat-map-capacity-arc': h(L.SeatMap, {
    capacity: { blocked: 12, rows: 9, taken: 210, total: 360 },
    label: 'Arena',
    layout: 'arc',
    stage: false
  }),
  'seat-map-empty': h(L.SeatMap, { label: 'Seats', rows: [] }),
  'seat-map-plan': h(L.SeatMap, {
    disabled: true,
    form: 'booking',
    label: 'Theater seats',
    name: 'seat',
    plan: 'oox_oo\noo__ho\n\nVIP: o#Wo\n12: oo',
    stage: 'Screen',
    value: ['VIP1']
  }),
  'seat-map-tables': h(L.SeatMap, {
    defaultValue: ['1-3'],
    label: 'Choose a place at a table',
    layout: 'tables',
    sections: seatMapTables
  }),
  'select-aria': h(L.Select, {
    'aria-describedby': 'plan-hint',
    'aria-errormessage': 'plan-error',
    'aria-invalid': true,
    'aria-labelledby': 'plan-label',
    options: selectPlans
  }),
  'select-controlled-unmatched': h(L.Select, {
    'aria-label': 'City',
    options: ['Lima'],
    placeholder: 'Pick a city',
    required: true,
    value: 'Paris'
  }),
  'select-default': h(L.Select, { 'aria-label': 'Plan', options: selectPlans }),
  'select-default-value': h(L.Select, { 'aria-label': 'Plan', defaultValue: 'Pro', options: selectPlans }),
  'select-disabled-option-value': h(L.Select, { 'aria-label': 'Plan', defaultValue: 'team', options: selectPlans }),
  'select-empty': h(L.Select, { 'aria-label': 'Plan', options: [] }),
  'select-empty-message': h(L.Select, {
    'aria-label': 'Plan',
    emptyMessage: 'No plans yet',
    options: [],
    placeholder: 'Pick a plan'
  }),
  'select-glass-sm-disabled': h(L.Select, {
    'aria-label': 'Plan',
    className: 'extra',
    disabled: true,
    glass: true,
    id: 'plan',
    options: selectPlans,
    required: true,
    visualSize: 'sm'
  }),
  'select-glass-strong-lg': h(L.Select, {
    'aria-label': 'Plan',
    defaultValue: 'Free',
    glass: 'strong',
    options: selectPlans,
    visualSize: 'lg'
  }),
  'select-placeholder': h(L.Select, { 'aria-label': 'Plan', options: selectPlans, placeholder: 'Choose a plan' }),
  'select-placeholder-choice': h(L.Select, {
    'aria-label': 'City',
    options: [{ label: '', value: '' }, 'Lima'],
    placeholder: 'Pick a city'
  }),
  'select-placeholder-empty': h(L.Select, { 'aria-label': 'Plan', options: selectPlans, placeholder: '' }),
  'settings-row-blank-description-class': h(
    L.SettingsRow,
    { className: 'extra', controlId: 'bad id', description: '  ', label: 'Language' },
    h('span', null, 'English')
  ),
  'settings-row-control-id': h(
    L.SettingsRow,
    { controlId: 'email', description: 'Receipts go here.', label: 'Email' },
    h(L.Input, { id: 'email' })
  ),
  'settings-row-label-only': h(L.SettingsRow, { label: 'Theme' }),
  'settings-row-render-control': h(
    L.SettingsRow,
    {
      description: 'A weekly summary of activity.',
      id: 'digest',
      label: 'Weekly digest',
      leading: h('span', { 'aria-hidden': true }, '*')
    },
    settingsRowControl(h)
  ),
  'settings-row-render-generated': h(L.SettingsRow, { label: 'Sounds' }, settingsRowControl(h)),
  'slider-bounds': h(L.Slider, { 'aria-label': 'Volume', defaultValue: 40, max: 100, min: 0, name: 'volume', step: 5 }),
  'slider-default': h(L.Slider, null),
  'slider-disabled-class': h(L.Slider, {
    'aria-label': 'Opacity',
    className: 'extra',
    defaultValue: 0.5,
    disabled: true,
    max: 1,
    min: 0,
    step: 0.1
  }),
  'tag-group-default': h(
    L.TagGroup,
    { 'aria-label': 'Selected tags' },
    h('span', { 'data-ui-tag': true, role: 'listitem' }, 'Astro'),
    h('span', { 'data-ui-tag': true, role: 'listitem' }, 'Accessible')
  ),
  'tag-group-removable': h(
    L.TagGroup,
    { 'aria-label': 'Filters' },
    tagGroupRemovable(h, 'astro', 'Astro'),
    tagGroupRemovable(h, 'rust', 'Rust')
  ),
  'tag-group-role-class': h(
    L.TagGroup,
    { className: 'extra', role: 'group' },
    h('span', { className: 'tag-pinned', 'data-ui-tag': true, role: 'listitem' }, 'Pinned')
  )
})
