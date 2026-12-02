// Parity cases for the lumen-dioxus pickers group: dates, color and time fields, file upload,
// transfer, cascader, tree select, phone input, and the rich text editor frame. Rendered by
// scripts/generate-dioxus-fixtures.mjs into packages/dioxus/tests/fixtures/pickers.json and
// checked by tests/parity_pickers.rs.
//
// Every date case pins a month or a value: React shows today's month otherwise, which would make
// the fixtures depend on the day they were generated.
const country = (regionCode, callingCode, displayName) => ({
  callingCode,
  displayName,
  flag: '',
  pickerLabel: `${displayName} (${callingCode})`,
  regionCode
})

const countries = [
  country('US', '+1', 'United States'),
  country('CO', '+57', 'Colombia'),
  country('GB', '+44', 'United Kingdom')
]

const cascaderOptions = [
  {
    children: [
      { label: 'Bogotá', value: 'bog' },
      { children: [{ label: 'Medellín', value: 'med' }], label: 'Andes', value: 'and' }
    ],
    label: 'Colombia',
    value: 'co'
  },
  { children: [{ label: 'Lisbon', value: 'lis' }], label: 'Portugal', value: 'pt' },
  { label: 'Other', value: 'other' }
]

const treeData = [
  {
    children: [
      { label: 'Tokens', value: 'tokens' },
      { disabled: true, label: 'Icons', value: 'icons' }
    ],
    label: 'Design',
    value: 'design'
  },
  { children: [{ label: 'Web', value: 'web' }], disabled: true, label: 'Engineering', value: 'eng' }
]

export default ({ h, L }) => ({
  'calendar-bounds': h(L.Calendar, { max: '2024-03-20', min: '2024-03-05', month: '2024-03' }),
  'calendar-default': h(L.Calendar, { defaultValue: '2024-03-12', name: 'due' }),
  'calendar-disabled-glass': h(L.Calendar, { className: 'extra', disabled: true, glass: 'subtle', month: '2024-02' }),
  'calendar-invalid-bounds': h(L.Calendar, { max: '2024-01-01', min: '2024-02-01', month: '2024-01' }),
  'calendar-readonly-labels': h(L.Calendar, {
    labels: { nextMonth: 'Forward', previousMonth: 'Back' },
    readOnly: true,
    value: '2024-01-31'
  }),
  'cascader-default': h(L.Cascader, { name: 'region', options: cascaderOptions }),
  'cascader-empty': h(L.Cascader),
  'cascader-id-placeholder': h(L.Cascader, {
    className: 'extra',
    id: 'place',
    options: [{ label: 'Other', value: 'other' }],
    placeholder: 'Choose'
  }),
  'color-picker-class': h(L.ColorPicker, { className: 'extra', name: 'accent' }),
  'color-picker-value': h(L.ColorPicker, { 'aria-label': 'Brand', defaultValue: '#3366ff' }),
  'country-flag': h(L.CountryFlag, { regionCode: 'zz' }),
  'country-flag-decorative': h(L.CountryFlag, { className: 'extra', decorative: true, regionCode: 'zz' }),
  'date-picker-disabled-format': h(L.DatePicker, {
    disabled: true,
    formatDate: value => `Day ${value}`,
    value: '2024-05-01'
  }),
  'date-picker-readonly-glass': h(L.DatePicker, { glass: 'strong', id: 'due', readOnly: true, value: '2024-09-15' }),
  'date-picker-value': h(L.DatePicker, {
    'aria-label': 'Due date',
    defaultValue: '2024-03-12',
    max: '2024-03-31',
    min: '2024-03-01',
    name: 'due',
    required: true
  }),
  'date-range-picker': h(
    L.DateRangePicker,
    { className: 'extra' },
    h(L.DatePicker, { 'aria-label': 'Start', defaultValue: '2024-03-01' }),
    h(L.DatePicker, { 'aria-label': 'End', defaultValue: '2024-03-09' })
  ),
  'file-upload-default': h(L.FileUpload),
  'file-upload-hint': h(
    L.FileUpload,
    {
      accept: 'image/*',
      className: 'extra',
      hint: 'PNG or JPG up to 5 MB',
      id: 'avatar',
      inputClassName: 'custom',
      multiple: true,
      name: 'avatar'
    },
    'Drop an avatar'
  ),
  'phone-input-default': h(L.PhoneInput, { countryOptions: countries }),
  'phone-input-error-disabled': h(L.PhoneInput, {
    countryOptions: countries,
    disabled: true,
    errorMessage: 'Required',
    inputProps: { 'aria-describedby': 'hint' }
  }),
  'phone-input-invalid-readonly': h(L.PhoneInput, {
    countryOptions: countries,
    defaultValue: '20155',
    readOnly: true,
    visualSize: 'lg'
  }),
  'phone-input-valid': h(L.PhoneInput, {
    countryOptions: countries,
    defaultCountryValue: 'CO',
    defaultValue: '3001234567',
    id: 'mobile',
    name: 'mobile',
    visualSize: 'sm'
  }),
  'phone-number-empty': h(L.PhoneNumber, {
    value: { country: countries[0], e164: null, isValid: false, nationalNumber: '' }
  }),
  'phone-number-link': h(L.PhoneNumber, {
    link: true,
    value: { country: countries[0], e164: '+12015550123', isValid: true, nationalNumber: '(201) 555-0123' }
  }),
  'rich-text-editor': h(L.RichTextEditor, { 'aria-label': 'Notes' }, h('p', null, 'Body')),
  'rich-text-editor-glass': h(L.RichTextEditor, { className: 'extra', glass: 'strong' }),
  'time-field-default': h(L.TimeField, { 'aria-label': 'Start', defaultValue: '09:30' }),
  'time-field-step': h(L.TimeField, { className: 'extra', max: '18:00', min: '08:00', step: 60 }),
  'transfer-disabled-named': h(L.Transfer, { className: 'extra', disabled: true, name: 'members' }),
  'transfer-empty': h(L.Transfer, { sourceTitle: 'People', targetTitle: 'Team' }),
  'transfer-empty-label': h(L.Transfer, { emptyLabel: 'Nothing to show' }),
  'tree-select-default': h(L.TreeSelect, { 'aria-label': 'Team', name: 'team', treeData }),
  'tree-select-disabled': h(L.TreeSelect, { disabled: true, treeData: [{ label: 'Solo', value: 'solo' }] }),
  'tree-select-value': h(L.TreeSelect, { defaultValue: 'tokens', placeholder: 'Pick a team', treeData })
})
