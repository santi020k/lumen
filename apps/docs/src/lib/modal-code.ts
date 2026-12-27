/**
 * Code export for the playground modal studio.
 *
 * `modalCode` writes one copyable file per framework: a trigger, the modal with its title icon,
 * the flow's first step, and cancel and primary actions. Destructive flows use the platform's
 * alert dialog. Layout and glass are written where the adapter has them; anything a platform can't
 * express is listed in the file header instead of being approximated. Validation, submission and
 * later steps stay app logic. User text passes through one escape helper per target language.
 */

export const modalFrameworks = [
  'Astro',
  'React',
  'Elements',
  'Dioxus',
  'React Native',
  'SwiftUI',
  'Compose',
  'ArkUI',
  'GPUI'
] as const

export type ModalFramework = (typeof modalFrameworks)[number]

export interface ModalOptions {
  flow: string
  title: string
  action: string
  glass: boolean
  layout: 'responsive' | 'centered' | 'fullscreen'
  icon: string
  tone: string
}

type Flow = 'delete' | 'login' | 'settings' | 'setup' | 'share'
type Layout = ModalOptions['layout']

interface FlowDefaults {
  action: string
  icon: string
  label: string
  title: string
  tone: string
}

const flows: Readonly<Record<Flow, FlowDefaults>> = {
  delete: { action: 'Delete project', icon: 'trash', label: 'Confirm', title: 'Delete this project?', tone: 'danger' },
  login: { action: 'Sign in', icon: 'mail', label: 'Sign in', title: 'Welcome back', tone: 'brand' },
  settings: { action: 'Save changes', icon: 'settings', label: 'Settings', title: 'Notifications', tone: 'warning' },
  setup: {
    action: 'Create workspace',
    icon: 'rocket',
    label: 'Onboarding',
    title: 'Name your workspace',
    tone: 'brand'
  },
  share: { action: 'Invite', icon: 'link', label: 'Share', title: 'Share project', tone: 'accent' }
}

const tones: readonly string[] = ['brand', 'accent', 'success', 'warning', 'danger']
const layouts: readonly Layout[] = ['responsive', 'centered', 'fullscreen']
const maxTextLength = 80
const maxIconLength = 64

/** The flow's first step: fixed sample labels only, never user-entered values. */
type Content =
  | { kind: 'field'; label: string; name: string; email: boolean; maxLength?: number }
  | { kind: 'switch'; label: string; name: string; on: boolean }
  | { kind: 'text'; text: string }

const flowContent: Readonly<Record<Flow, readonly Content[]>> = {
  delete: [{ kind: 'text', text: 'All files and deployments will be removed. Members will lose access.' }],
  login: [{ email: true, kind: 'field', label: 'Email address', name: 'email' }],
  settings: [
    { kind: 'switch', label: 'Mentions', name: 'mentions', on: true },
    { kind: 'switch', label: 'Replies', name: 'replies', on: true },
    { kind: 'switch', label: 'New projects', name: 'projects', on: true },
    { kind: 'switch', label: 'Team invitations', name: 'invitations', on: false },
    { kind: 'switch', label: 'Daily summary', name: 'summary', on: false },
    { kind: 'switch', label: 'Weekly digest', name: 'digest', on: false },
    { kind: 'switch', label: 'Deployment updates', name: 'deployments', on: false },
    { kind: 'switch', label: 'Usage reports', name: 'reports', on: false }
  ],
  setup: [{ email: false, kind: 'field', label: 'Workspace name', maxLength: 48, name: 'workspace' }],
  share: [
    { email: true, kind: 'field', label: 'Invite by email', name: 'invite' },
    { kind: 'text', text: 'People you invite can view this project.' }
  ]
}

const multiStep: readonly Flow[] = ['login', 'setup']

// Text helpers. Every option value passes through one of these before it reaches generated code.

const isControl = (code: number): boolean => code < 32 || code === 127 || code === 0x2028 || code === 0x2029

/** One line of plain text without control characters, capped by code point. */
const singleLine = (value: unknown, max: number): string => {
  if (typeof value !== 'string') return ''

  let output = ''
  let count = 0

  for (const character of value) {
    if (count >= max) break

    output += isControl(character.charCodeAt(0)) ? ' ' : character
    count += 1
  }

  return output.trim()
}

/** Lowercase words joined by single hyphens, checked with a linear scan. */
const isToken = (value: string): boolean => {
  if (value.length === 0 || value.length > maxIconLength) return false

  let previousHyphen = true

  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)

    if (code === 45) {
      if (previousHyphen) return false

      previousHyphen = true
    } else if ((code >= 97 && code <= 122) || (code >= 48 && code <= 57)) {
      previousHyphen = false
    } else {
      return false
    }
  }

  return !previousHyphen
}

const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1)
const pascalCase = (slug: string): string => slug.split('-').map(capitalize).join('')

const camelCase = (slug: string): string => {
  const pascal = pascalCase(slug)

  return pascal.charAt(0).toLowerCase() + pascal.slice(1)
}

/** Text safe inside block, line and HTML comments: `*\/`, `--` and angle brackets are broken up. */
const commentText = (value: string): string => {
  let output = ''

  for (const character of value) {
    const previous = output.at(-1)

    if ((character === '/' && previous === '*') || (character === '-' && previous === '-')) output += ' '

    if (character === '<') output += '‹'
    else if (character === '>') output += '›'
    else output += character
  }

  return output
}

const escapeHtml = (value: string): string => {
  let output = ''

  for (const character of value) {
    if (character === '&') output += '&amp;'
    else if (character === '<') output += '&lt;'
    else if (character === '>') output += '&gt;'
    else if (character === '"') output += '&quot;'
    else if (character === "'") output += '&#39;'
    else output += character
  }

  return output
}

/** A JavaScript string literal that can't end a surrounding `<script>` block. */
const jsString = (value: string): string =>
  JSON.stringify(value).replaceAll('<', '\\u003c').replaceAll('\u2028', '\\u2028').replaceAll('\u2029', '\\u2029')

interface QuoteRules {
  escaped: string
  extra?: Readonly<Record<string, string>>
  quote: string
}

/** Input is already single-line, so only quotes, backslashes and `extra` need care. */
const quoted = (value: string, rules: QuoteRules): string => {
  let output = rules.quote

  for (const character of value) {
    const extra = rules.extra?.[character]

    if (extra !== undefined) output += extra
    else if (character === '\\' || rules.escaped.includes(character)) output += `\\${character}`
    else output += character
  }

  return output + rules.quote
}

const rustString = (value: string): string => quoted(value, { escaped: '"', quote: '"' })
/** `rsx!` text interpolates `{name}`, so literal braces are doubled. */
const rsxString = (value: string): string =>
  quoted(value, { escaped: '"', extra: { '{': '{{', '}': '}}' }, quote: '"' })
/** Swift interpolates `\(…)`; escaping the backslash covers it. */
const swiftString = (value: string): string => quoted(value, { escaped: '"', quote: '"' })
const kotlinString = (value: string): string => quoted(value, { escaped: '"$', quote: '"' })
const arkString = (value: string): string => quoted(value, { escaped: "'", quote: "'" })

const indent = (text: string, spaces: number): string => {
  const pad = ' '.repeat(spaces)

  return text
    .split('\n')
    .map(line => (line.trim() ? pad + line : ''))
    .join('\n')
}

const lines = (...parts: (string | false | undefined)[]): string =>
  parts.filter((part): part is string => typeof part === 'string').join('\n')

// Model.

interface Model {
  action: string
  alert: boolean
  content: readonly Content[]
  flow: Flow
  glass: boolean
  icon: string
  id: string
  layout: Layout
  title: string
  tone: string
}

const isFlow = (value: unknown): value is Flow => typeof value === 'string' && Object.hasOwn(flows, value)

/** Options arrive from the studio's controls and URL, so every field is checked at runtime. */
const readModel = (options: Partial<ModalOptions> | undefined): Model => {
  const input: Partial<ModalOptions> = options ?? {}
  const flow = isFlow(input.flow) ? input.flow : 'setup'
  const defaults = flows[flow]
  const icon = typeof input.icon === 'string' && isToken(input.icon) ? input.icon : defaults.icon
  const tone = typeof input.tone === 'string' && tones.includes(input.tone) ? input.tone : defaults.tone
  const layout = layouts.find(item => item === input.layout) ?? 'responsive'

  return {
    action: singleLine(input.action, maxTextLength) || defaults.action,
    alert: flow === 'delete',
    content: flowContent[flow],
    flow,
    glass: input.glass === true,
    icon,
    id: `modal-${flow}`,
    layout,
    title: singleLine(input.title, maxTextLength) || defaults.title,
    tone
  }
}

const componentName = (model: Model): string => `${pascalCase(model.flow)}Modal`

const fieldId = (model: Model, item: { name: string }): string => `${model.id}-${item.name}`

const hasKind = (model: Model, kind: Content['kind']): boolean => model.content.some(item => item.kind === kind)

/** The alert flow's explanation, used as the alert description on every platform. */
const alertText = (model: Model): string => {
  const first = model.content[0]

  return first?.kind === 'text' ? first.text : ''
}

/** Header lines shared by every framework. */
const header = (model: Model, framework: ModalFramework, unsupported: readonly string[]): string[] => [
  `${commentText(model.title)}: ${flows[model.flow].label.toLowerCase()} modal from the Lumen playground for ${framework}.`,
  multiStep.includes(model.flow)
    ? 'Only the first step is shown. Validation, submission and later steps are app logic.'
    : 'Validation and submission are app logic.',
  ...(unsupported.length ? ['Not exported:', ...unsupported.map(note => `- ${commentText(note)}`)] : [])
]

const blockComment = (text: readonly string[]): string =>
  ['/**', ...text.map(line => (line ? ` * ${line}` : ' *')), ' */'].join('\n')

const lineComment = (text: readonly string[]): string => text.map(line => `// ${line}`).join('\n')

const htmlComment = (text: readonly string[]): string => ['<!--', ...text.map(line => `  ${line}`), '-->'].join('\n')

const webNotes = (model: Model): string[] =>
  model.alert && model.layout !== 'centered'
    ? [`Alert dialogs stay centered; the ${model.layout} layout is not applied`]
    : []

/** Notes shared by the native adapters, which present system sheets and alerts. */
const nativeNotes = (model: Model, framework: ModalFramework, sheetLayout: string): string[] => {
  const notes = [`Title icon (${model.icon}) and its ${model.tone} tone are web dialog styles`]

  if (model.glass) notes.push(`Glass is a web dialog surface. This ${framework} example uses the native surface.`)

  if (model.alert) {
    if (model.layout !== 'centered')
      notes.push(`Alert dialogs stay centered; the ${model.layout} layout is not applied`)
  } else if (model.layout !== 'responsive') {
    notes.push(`The ${model.layout} layout has no ${framework} equivalent; ${sheetLayout}`)
  }

  return notes
}

// Astro and React share JSX-like markup.

const jsxContent = (model: Model, react: boolean): string[] =>
  model.content.map(item => {
    if (item.kind === 'text') return `<p>{${jsString(item.text)}}</p>`

    if (item.kind === 'switch') {
      const checked = react ? ' defaultChecked' : ' checked'

      return `<Label><Switch name="${item.name}"${item.on ? checked : ''} /> ${item.label}</Label>`
    }

    const id = fieldId(model, item)
    const type = item.email ? ` type="email" ${react ? 'autoComplete' : 'autocomplete'}="email"` : ''
    const max = item.maxLength ? ` ${react ? 'maxLength' : 'maxlength'}={${item.maxLength}}` : ''

    return lines(
      '<Field>',
      `  <Label ${react ? 'htmlFor' : 'for'}="${id}">${item.label}</Label>`,
      `  <Input id="${id}" name="${item.name}"${type} required${max} />`,
      '</Field>'
    )
  })

const jsxImports = (model: Model): string[] => {
  const names = new Set(['Button', 'DialogBody', 'DialogFooter', 'DialogHeader', 'DialogTitle', 'Icon'])

  names.add(model.alert ? 'AlertDialog' : 'Dialog')

  if (hasKind(model, 'field')) for (const name of ['Field', 'Input', 'Label']) names.add(name)

  if (hasKind(model, 'switch')) for (const name of ['Label', 'Switch']) names.add(name)

  return [...names].sort((a, b) => a.localeCompare(b))
}

const jsxModalOpen = (model: Model, control: string): string => {
  const tag = model.alert ? 'AlertDialog' : 'Dialog'
  const layout = model.alert ? '' : ` layout="${model.layout}"`

  return `<${tag}${control}${layout}${model.glass ? ' glass' : ''} aria-labelledby="${model.id}-title">`
}

const jsxTitle = (model: Model): string =>
  lines(
    '<DialogHeader>',
    `  <DialogTitle id="${model.id}-title">`,
    `    <Icon name="${model.icon}" decorative data-dialog-icon="${model.tone}" />`,
    `    {${jsString(model.title)}}`,
    '  </DialogTitle>',
    '</DialogHeader>'
  )

const astroCode = (model: Model): string => {
  const close = model.alert ? 'data-ui-alert-dialog-close' : 'data-ui-dialog-close'
  const trigger = model.alert ? 'data-ui-alert-dialog-trigger' : 'data-ui-dialog-trigger'
  const variant = model.alert ? ' variant="destructive"' : ''

  return lines(
    '---',
    blockComment(header(model, 'Astro', webNotes(model))),
    `import { ${jsxImports(model).join(', ')} } from '@santi020k/lumen-astro'`,
    '---',
    '',
    `<Button${variant} ${trigger}="${model.id}">{${jsString(model.action)}}</Button>`,
    jsxModalOpen(model, ` id="${model.id}"`),
    indent(jsxTitle(model), 2),
    '  <DialogBody>',
    indent(jsxContent(model, false).join('\n'), 4),
    '  </DialogBody>',
    '  <DialogFooter>',
    `    <Button variant="ghost" ${close}>Cancel</Button>`,
    '    <!-- Run the action, then close the dialog. -->',
    `    <Button${variant} ${close}>{${jsString(model.action)}}</Button>`,
    '  </DialogFooter>',
    `</${model.alert ? 'AlertDialog' : 'Dialog'}>`,
    ''
  )
}

const reactCode = (model: Model): string => {
  const variant = model.alert ? ' variant="destructive"' : ''

  return lines(
    "'use client'",
    '',
    blockComment(header(model, 'React', webNotes(model))),
    "import { useState } from 'react'",
    `import { ${jsxImports(model).join(', ')} } from '@santi020k/lumen-react'`,
    '',
    `export function ${componentName(model)}() {`,
    '  const [open, setOpen] = useState(false)',
    '',
    '  return (',
    '    <>',
    `      <Button${variant} onClick={() => setOpen(true)}>{${jsString(model.action)}}</Button>`,
    indent(jsxModalOpen(model, ' open={open} onOpenChange={setOpen}'), 6),
    indent(jsxTitle(model), 8),
    '        <DialogBody>',
    indent(jsxContent(model, true).join('\n'), 10),
    '        </DialogBody>',
    '        <DialogFooter>',
    '          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>',
    '          {/* Run the action, then close the dialog. */}',
    `          <Button${variant} onClick={() => setOpen(false)}>{${jsString(model.action)}}</Button>`,
    '        </DialogFooter>',
    `      </${model.alert ? 'AlertDialog' : 'Dialog'}>`,
    '    </>',
    '  )',
    '}',
    ''
  )
}

const elementsCode = (model: Model): string => {
  const kind = model.alert ? 'alert-dialog' : 'dialog'
  const names = new Set(['Button', 'DialogBody', 'DialogFooter', 'DialogHeader', 'DialogTitle', 'Icon'])

  names.add(model.alert ? 'AlertDialog' : 'Dialog')

  if (hasKind(model, 'field')) for (const name of ['Field', 'Input', 'Label']) names.add(name)

  if (hasKind(model, 'switch')) for (const name of ['Label', 'Switch']) names.add(name)

  const registered = [...names].sort((a, b) => a.localeCompare(b)).map(name => `'${name}'`)
  const variant = model.alert ? ' variant="destructive"' : ''
  const content = model.content.map(item => {
    if (item.kind === 'text') return `<p>${escapeHtml(item.text)}</p>`

    const id = fieldId(model, item)

    if (item.kind === 'switch')
      return lines(
        '<lumen-field>',
        `  <lumen-label id="${id}-label">${item.label}</lumen-label>`,
        `  <lumen-switch aria-labelledby="${id}-label" name="${item.name}"${item.on ? ' checked' : ''}></lumen-switch>`,
        '</lumen-field>'
      )

    const type = item.email ? ' type="email" autocomplete="email"' : ''
    const max = item.maxLength ? ` maxlength="${item.maxLength}"` : ''

    return lines(
      '<lumen-field>',
      `  <lumen-label id="${id}-label">${item.label}</lumen-label>`,
      `  <lumen-input aria-labelledby="${id}-label" name="${item.name}"${type} required${max}></lumen-input>`,
      '</lumen-field>'
    )
  })
  const layout = model.alert ? '' : ` layout="${model.layout}"`

  return lines(
    htmlComment(header(model, 'Elements', webNotes(model))),
    '<script type="module">',
    "  import '@santi020k/lumen-elements/styles.css'",
    "  import { defineLumenElements } from '@santi020k/lumen-elements/define'",
    '',
    `  defineLumenElements([${registered.join(', ')}])`,
    '</script>',
    '',
    `<lumen-button${variant} data-ui-${kind}-trigger="${model.id}">${escapeHtml(model.action)}</lumen-button>`,
    `<lumen-${kind} id="${model.id}"${layout}${model.glass ? ' glass' : ''}>`,
    `  <dialog aria-labelledby="${model.id}-title">`,
    '    <lumen-dialog-header>',
    '      <lumen-dialog-title>',
    `        <h2 id="${model.id}-title"><lumen-icon name="${model.icon}" decorative data-dialog-icon="${model.tone}"></lumen-icon>${escapeHtml(model.title)}</h2>`,
    '      </lumen-dialog-title>',
    '    </lumen-dialog-header>',
    '    <lumen-dialog-body>',
    indent(content.join('\n'), 6),
    '    </lumen-dialog-body>',
    '    <lumen-dialog-footer>',
    `      <lumen-button variant="ghost" type="button" data-ui-${kind}-close>Cancel</lumen-button>`,
    '      <!-- Run the action, then close the dialog. -->',
    `      <lumen-button${variant} type="button" data-ui-${kind}-close>${escapeHtml(model.action)}</lumen-button>`,
    '    </lumen-dialog-footer>',
    '  </dialog>',
    `</lumen-${kind}>`,
    ''
  )
}

const dioxusCode = (model: Model): string => {
  const switches = model.content.filter(item => item.kind === 'switch')
  const state = switches.map(item => `    let mut ${item.name} = use_signal(|| ${String(item.on)});`)
  const content = model.content.map(item => {
    if (item.kind === 'text') return `p { ${rsxString(item.text)} }`

    if (item.kind === 'switch')
      return lines(
        'Switch {',
        `    checked: ${item.name}(),`,
        `    onchange: move |next| ${item.name}.set(next),`,
        `    aria_label: "${item.label}",`,
        '}'
      )

    const id = fieldId(model, item)
    const type = item.email ? ', r#type: "email", autocomplete: "email"' : ''
    const max = item.maxLength ? `, maxlength: "${item.maxLength}"` : ''

    return lines(
      'Field {',
      `    Label { r#for: "${id}", "${item.label}" }`,
      `    Input { id: "${id}", name: "${item.name}"${type}, required: true${max} }`,
      '}'
    )
  })
  const tag = model.alert ? 'AlertDialog' : 'Dialog'
  const layout = model.alert ? '' : ` layout: DialogLayout::${capitalize(model.layout)},`
  const danger = model.alert ? ' variant: ButtonVariant::Destructive,' : ''

  return lines(
    lineComment(header(model, 'Dioxus', webNotes(model))),
    'use dioxus::prelude::*;',
    'use lumen_dioxus::prelude::*;',
    '',
    '#[component]',
    `pub fn ${componentName(model)}() -> Element {`,
    '    let dialog = use_dialog();',
    ...state,
    '',
    '    rsx! {',
    `        DialogTrigger { dialog,${danger} ${rsxString(model.action)} }`,
    `        ${tag} { dialog,${layout}${model.glass ? ' glass: true,' : ''} aria_labelledby: "${model.id}-title",`,
    '            DialogHeader {',
    `                DialogTitle { id: "${model.id}-title",`,
    `                    Icon { name: "${model.icon}", decorative: true, "data-dialog-icon": "${model.tone}" }`,
    `                    ${rsxString(model.title)}`,
    '                }',
    '            }',
    '            DialogBody {',
    indent(content.join('\n'), 16),
    '            }',
    '            DialogFooter {',
    '                DialogClose { variant: ButtonVariant::Ghost, "Cancel" }',
    '                // Run the action, then close the dialog.',
    `                DialogClose {${danger} ${rsxString(model.action)} }`,
    '            }',
    '        }',
    '    }',
    '}',
    ''
  )
}

// Native adapters.

const reactNativeCode = (model: Model): string => {
  const switches = model.content.filter(item => item.kind === 'switch')
  const names = new Set(['LumenButton', model.alert ? 'LumenAlertDialog' : 'LumenAdaptiveModal'])
  // The alert dialog shows its explanation as the description, so only sheets render content.
  const content = (model.alert ? [] : model.content).map(item => {
    if (item.kind === 'text') {
      names.add('LumenText')

      return `<LumenText>{${jsString(item.text)}}</LumenText>`
    }

    if (item.kind === 'switch') {
      names.add('LumenToggle')

      return `<LumenToggle label="${item.label}" onValueChange={set${pascalCase(item.name)}} value={${item.name}} />`
    }

    names.add('LumenTextField')

    return lines(
      '<LumenTextField',
      `  accessibilityLabel="${item.label}"`,
      ...(item.email ? ['  autoCapitalize="none"', '  autoComplete="email"', '  keyboardType="email-address"'] : []),
      ...(item.maxLength ? [`  maxLength={${item.maxLength}}`] : []),
      `  placeholder="${item.label}"`,
      '/>'
    )
  })
  const state = switches.map(
    item => `  const [${item.name}, set${pascalCase(item.name)}] = useState(${String(item.on)})`
  )
  const intent = model.alert ? ' intent="danger"' : ''
  const modal = model.alert
    ? lines(
        '<LumenAlertDialog',
        '  cancelLabel="Cancel"',
        `  confirmLabel={${jsString(model.action)}}`,
        `  description={${jsString(alertText(model))}}`,
        '  destructive',
        '  onConfirm={close}',
        '  onDismiss={close}',
        `  title={${jsString(model.title)}}`,
        '  visible={visible}',
        '/>'
      )
    : lines(
        '<LumenAdaptiveModal',
        '  cancelLabel="Cancel"',
        `  confirmLabel={${jsString(model.action)}}`,
        '  onConfirm={close}',
        '  onDismiss={close}',
        `  title={${jsString(model.title)}}`,
        '  visible={visible}',
        '>',
        indent(content.join('\n'), 2),
        '</LumenAdaptiveModal>'
      )

  return lines(
    blockComment(
      header(
        model,
        'React Native',
        nativeNotes(
          model,
          'React Native',
          'LumenAdaptiveModal is a bottom sheet on phones and centered from 768 points'
        )
      )
    ),
    "import { useState } from 'react'",
    `import { ${[...names].sort((a, b) => a.localeCompare(b)).join(', ')} } from '@santi020k/lumen-react-native'`,
    '',
    `export function ${componentName(model)}() {`,
    '  const [visible, setVisible] = useState(false)',
    ...state,
    '  // Run the action before closing when confirm is pressed.',
    '  const close = () => setVisible(false)',
    '',
    '  return (',
    '    <>',
    `      <LumenButton${intent} onPress={() => setVisible(true)}>{${jsString(model.action)}}</LumenButton>`,
    indent(modal, 6),
    '    </>',
    '  )',
    '}',
    ''
  )
}

const swiftCode = (model: Model): string => {
  const fields = model.content.filter(item => item.kind === 'field')
  const switches = model.content.filter(item => item.kind === 'switch')
  const state = [
    '    @State private var isPresented = false',
    ...fields.map(item => `    @State private var ${camelCase(item.name)} = ""`),
    ...switches.map(item => `    @State private var ${item.name} = ${String(item.on)}`)
  ]
  const content = model.content.map(item => {
    if (item.kind === 'text') return `Text(verbatim: ${swiftString(item.text)})`

    if (item.kind === 'switch') return `LumenToggle(isOn: $${item.name}) { Text("${item.label}") }`

    return `LumenTextField("${item.label}", text: $${camelCase(item.name)})`
  })
  const trigger = `LumenButton(${model.alert ? 'intent: .danger, ' : ''}action: { isPresented = true }) { Text(verbatim: ${swiftString(model.action)}) }`
  const presentation = model.alert
    ? lines(
        '.lumenAlertDialog(',
        '    isPresented: $isPresented,',
        `    title: ${swiftString(model.title)},`,
        `    description: ${swiftString(alertText(model))},`,
        `    confirmLabel: ${swiftString(model.action)},`,
        '    cancelLabel: "Cancel",',
        '    confirmRole: .destructive',
        ') {',
        '    // Run the action here.',
        '}'
      )
    : lines(
        `.lumenSheet(isPresented: $isPresented, title: ${swiftString(model.title)}) {`,
        '    LumenButton(intent: .quiet, action: { isPresented = false }) { Text("Cancel") }',
        '    // Run the action, then close the sheet.',
        `    LumenButton(action: { isPresented = false }) { Text(verbatim: ${swiftString(model.action)}) }`,
        '} content: {',
        indent(content.join('\n'), 4),
        '}'
      )

  return lines(
    lineComment(
      header(
        model,
        'SwiftUI',
        nativeNotes(model, 'SwiftUI', 'lumenSheet presents a system sheet, a form sheet on wide screens')
      )
    ),
    'import LumenUI',
    'import SwiftUI',
    '',
    `struct ${componentName(model)}: View {`,
    ...state,
    '',
    '    var body: some View {',
    `        ${trigger}`,
    indent(presentation, 12),
    '    }',
    '}',
    ''
  )
}

const composeCode = (model: Model): string => {
  const fields = model.content.filter(item => item.kind === 'field')
  const switches = model.content.filter(item => item.kind === 'switch')
  const state = [
    '    var visible by remember { mutableStateOf(false) }',
    ...fields.map(item => `    var ${camelCase(item.name)} by remember { mutableStateOf("") }`),
    ...switches.map(item => `    var ${item.name} by remember { mutableStateOf(${String(item.on)}) }`)
  ]
  const content = model.content.map(item => {
    if (item.kind === 'text') return `LumenText(${kotlinString(item.text)})`

    if (item.kind === 'switch')
      return `LumenToggle(label = "${item.label}", checked = ${item.name}, onCheckedChange = { ${item.name} = it })`

    const name = camelCase(item.name)

    return `LumenTextField(value = ${name}, onValueChange = { ${name} = it }, label = "${item.label}")`
  })
  const intent = model.alert ? ', intent = LumenButtonIntent.Danger' : ''
  const presentation = model.alert
    ? lines(
        'LumenAlertDialog(',
        '    visible = visible,',
        `    title = ${kotlinString(model.title)},`,
        `    confirmLabel = ${kotlinString(model.action)},`,
        '    // Run the action, then close the dialog.',
        '    onConfirm = { visible = false },',
        '    onDismiss = { visible = false },',
        `    description = ${kotlinString(alertText(model))},`,
        '    cancelLabel = "Cancel",',
        '    destructive = true',
        ')'
      )
    : lines(
        'LumenSheet(',
        '    visible = visible,',
        '    onDismiss = { visible = false },',
        `    title = ${kotlinString(model.title)},`,
        '    actions = {',
        '        LumenButton(onClick = { visible = false }, intent = LumenButtonIntent.Quiet) { LumenText("Cancel") }',
        '        // Run the action, then close the sheet.',
        `        LumenButton(onClick = { visible = false }) { LumenText(${kotlinString(model.action)}) }`,
        '    }',
        ') {',
        indent(content.join('\n'), 4),
        '}'
      )

  return lines(
    lineComment(
      header(model, 'Compose', nativeNotes(model, 'Compose', 'LumenSheet is a modal bottom sheet on every width'))
    ),
    'import androidx.compose.runtime.*',
    'import com.santi020k.lumen.*',
    '',
    '@Composable',
    `fun ${componentName(model)}() {`,
    ...state,
    '',
    `    LumenButton(onClick = { visible = true }${intent}) { LumenText(${kotlinString(model.action)}) }`,
    indent(presentation, 4),
    '}',
    ''
  )
}

const arkCode = (model: Model): string => {
  const names = new Set(['LumenButton', 'LumenButtonIntent', model.alert ? 'LumenAlertDialog' : 'LumenSheet'])
  const fields = model.content.filter(item => item.kind === 'field')
  const switches = model.content.filter(item => item.kind === 'switch')
  const state = [
    '  @State open: boolean = false',
    ...fields.map(item => `  @State ${camelCase(item.name)}: string = ''`),
    ...switches.map(item => `  @State ${item.name}: boolean = ${String(item.on)}`)
  ]
  const content = (model.alert ? [] : model.content).map(item => {
    if (item.kind === 'text') {
      names.add('LumenText')

      return `LumenText({ text: ${arkString(item.text)} })`
    }

    if (item.kind === 'switch') {
      names.add('LumenToggle')

      return `LumenToggle({ label: '${item.label}', value: this.${item.name}, onValueChange: (value: boolean) => { this.${item.name} = value } })`
    }

    names.add('LumenTextField')

    const name = camelCase(item.name)

    return lines(
      'LumenTextField({',
      `  value: this.${name},`,
      `  label: '${item.label}',`,
      ...(item.email ? ['  inputType: InputType.Email,'] : []),
      `  onValueChange: (value: string) => { this.${name} = value }`,
      '})'
    )
  })

  const intent = model.alert ? 'Danger' : 'Primary'
  const trigger = `LumenButton({ label: ${arkString(model.action)}, intent: LumenButtonIntent.${intent}, onPress: () => { this.open = true } })`
  const presentation = model.alert
    ? lines(
        'LumenAlertDialog({',
        `  title: ${arkString(model.title)},`,
        `  description: ${arkString(alertText(model))},`,
        '  open: this.open,',
        `  confirmLabel: ${arkString(model.action)},`,
        "  cancelLabel: 'Cancel',",
        '  destructive: true,',
        '  onOpenChange: (open: boolean) => { this.open = open },',
        '  // Run the action, then close the dialog.',
        '  onConfirm: () => { this.open = false }',
        '})'
      )
    : lines(
        'LumenSheet({',
        `  title: ${arkString(model.title)},`,
        '  open: this.open,',
        "  closeLabel: 'Cancel',",
        '  onOpenChange: (open: boolean) => { this.open = open }',
        '}) {',
        '  Column({ space: 12 }) {',
        indent(content.join('\n'), 4),
        '    // Run the action, then close the sheet.',
        `    LumenButton({ label: ${arkString(model.action)}, intent: LumenButtonIntent.Primary, onPress: () => { this.open = false } })`,
        '  }',
        '}'
      )
  const notes = nativeNotes(model, 'ArkUI', 'LumenSheet is a fitted bottom sheet')

  if (!model.alert)
    notes.push('LumenSheet has no actions slot; its close button cancels and the action sits in the content')

  return lines(
    lineComment(header(model, 'ArkUI', notes)),
    `import { ${[...names].sort((a, b) => a.localeCompare(b)).join(', ')} } from '@santi020k/lumen-arkui'`,
    '',
    '@Component',
    `export struct ${componentName(model)} {`,
    ...state,
    '',
    '  build() {',
    '    Column() {',
    `      ${trigger}`,
    indent(presentation, 6),
    '    }',
    '  }',
    '}',
    ''
  )
}

const gpuiCode = (model: Model): string => {
  const notes = [
    'lumen-gpui has no modal: this draws an in-window panel. Add a backdrop, focus handling and Escape with gpui-kit',
    `Title icon (${model.icon}), its ${model.tone} tone, glass and the ${model.layout} layout are web dialog styles`
  ]

  if (hasKind(model, 'field'))
    notes.push('Text fields need an InputState entity created in the view constructor; add a LumenTextField there')

  if (hasKind(model, 'switch')) notes.push('Add a lumen-gpui Switch per preference, with its state on the view')

  const content = model.content.flatMap(item => {
    if (item.kind === 'text') return [`.child(${rustString(item.text)})`]

    return [`// ${item.label}: ${item.kind === 'field' ? 'LumenTextField' : 'Switch'}`]
  })
  const variant = model.alert ? ['.variant(ButtonVariant::Destructive)'] : []
  const button = (id: string, label: string, extra: readonly string[], open: boolean) =>
    lines(
      `Button::new("${id}")`,
      `    .label(${label})`,
      ...extra.map(line => `    ${line}`),
      '    .on_click(cx.listener(|this, _, _, cx| {',
      `        this.open = ${String(open)};`,
      '        cx.notify();',
      '    }));'
    )

  return lines(
    lineComment(header(model, 'GPUI', notes)),
    'use gpui_kit::{Context, IntoElement, ParentElement as _, Render, Styled as _, Window, div};',
    'use lumen_gpui::prelude::*;',
    '',
    `pub struct ${componentName(model)} {`,
    '    open: bool,',
    '}',
    '',
    `impl Render for ${componentName(model)} {`,
    '    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {',
    indent(`let trigger = ${button('modal-open', rustString(model.action), variant, true)}`, 8),
    '        let mut root = div().flex().flex_col().gap_4().child(trigger);',
    '',
    '        if self.open {',
    indent(`let cancel = ${button('modal-cancel', '"Cancel"', ['.variant(ButtonVariant::Ghost)'], false)}`, 12),
    '            // Run the action, then close the panel.',
    indent(`let confirm = ${button('modal-confirm', rustString(model.action), variant, false)}`, 12),
    '',
    '            root = root.child(',
    `                Card::new("${model.id}")`,
    `                    .aria_label(${rustString(model.title)})`,
    `                    .child(${rustString(model.title)})`,
    indent(content.join('\n'), 20),
    '                    .child(div().flex().flex_row().justify_end().gap_2().child(cancel).child(confirm)),',
    '            );',
    '        }',
    '',
    '        root',
    '    }',
    '}',
    ''
  )
}

const generators: Readonly<Record<ModalFramework, (model: Model) => string>> = {
  ArkUI: arkCode,
  Astro: astroCode,
  Compose: composeCode,
  Dioxus: dioxusCode,
  Elements: elementsCode,
  GPUI: gpuiCode,
  React: reactCode,
  'React Native': reactNativeCode,
  SwiftUI: swiftCode
}

const isFramework = (value: string): value is ModalFramework => modalFrameworks.some(item => item === value)

/**
 * Copyable modal code for one framework. Unknown frameworks fall back to Astro, the reference
 * implementation; unknown flows, icons, tones and layouts fall back to the flow's defaults.
 */
export function modalCode(framework: string, options: ModalOptions): string {
  return generators[isFramework(framework) ? framework : 'Astro'](readModel(options))
}
