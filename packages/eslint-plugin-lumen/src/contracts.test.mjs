import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import * as astro from 'astro-eslint-parser'
import { Linter } from 'eslint'

import { checkFiles } from '../../lumen-biome/coverage.mjs'
import plugin from './index.js'
import { registry } from './registry.js'
import * as styles from './styles.js'

const css = [
  '.title { font-size: 16px; line-height: 1.5; font-weight: 700; }',
  '.chip { margin-left: 3px; height: var(--_ui-control-height); }',
  '.raised { box-shadow: 0 1px 2px hsl(240 16% 12% / 0.05), 0 1px 3px -1px hsl(240 16% 12% / 0.06); }',
  '.ok { margin-inline-start: 3px; font-size: var(--ui-text-body); box-shadow: var(--ui-shadow-sm); }'
]

const page = [
  '---',
  "import { SecretValue as Secret, CoverImage, Tabs, TabsList, TabsPanel, TabsTrigger } from '@santi020k/lumen-astro'",
  '---',
  '<CoverImage alt="Lake" image="/lake.jpg" imageWidth={640} />',
  '<Secret label="Example" value="fixture" />',
  '<Secret label="Example" embedValue value="public" />',
  '<CoverImage image={metadata} alt="Hill" />',
  '<CoverImage alt="Tree" image="/tree.jpg" imageWidth={640} imageHeight={480} />',
  '<Tabs initialValue="unknown">',
  '  <TabsList><TabsTrigger value="one" /><TabsTrigger value="one" /></TabsList>',
  '  <TabsPanel value="one" />',
  '</Tabs>',
  '<TabsPanel value="outside" />',
  '<div class="min-[768px]:grid" />',
  '<div style={{fontSize: 14, marginRight: "3px"}} />',
  '<div style="color: var(--_ui-internal)" />',
  '<Tabs><TabsList><TabsTrigger value="x" /></TabsList><TabsPanel value="y" /></Tabs>',
  '<Tabs><TabsList><TabsTrigger value={key} /></TabsList><TabsPanel value="y" /></Tabs>'
]

const react = [
  "import { SecretValue, Button, Dialog, Input, Field, Spinner, Tooltip, TooltipContent, Tabs, TabsTrigger, TabsPanel, TabsList } from '@santi020k/lumen-react'",
  'export const View = () => <>',
  '<SecretValue value="public" label="Example" />',
  '<Button><a href="/">Home</a></Button>',
  '<Dialog>Content</Dialog>',
  '<Dialog aria-label="Settings">Content</Dialog>',
  '<Input />',
  '<Field label="Email"><Input /></Field>',
  '<Tooltip><Button><svg><path /></svg></Button><TooltipContent>Save</TooltipContent></Tooltip>',
  '<Button><Spinner />Saving</Button>',
  '<div className="flex flex-col gap-4"><span>A</span><span>B</span></div>',
  '<Tabs defaultValue="missing"><TabsList><TabsTrigger value="x" /></TabsList><TabsPanel value="x" /></Tabs>',
  '<Button asChild><a href="/">Home</a></Button>',
  '<Tabs><TabsList><TabsTrigger value="a" /></TabsList><TabsPanel value="a"><Tabs><TabsTrigger value="a" /><TabsPanel value="a" /></Tabs></TabsPanel></Tabs>',
  '</>'
]

const reactParts = [
  "import { Button, Dialog, DialogHeader, DialogTitle, Tabs, TabsContent, TabsList, TabsPanel, TabsTrigger, Tooltip, TooltipContent } from '@santi020k/lumen-react'",
  'function Trigger() { return <TabsTrigger value="a" /> }',
  'const Title = () => <DialogHeader><DialogTitle>Settings</DialogTitle></DialogHeader>',
  'const Hint = function () { return <span><TooltipContent>Save</TooltipContent></span> }',
  'const render = value => <TabsContent value={value} />',
  'export const View = () => <>',
  '<Tabs defaultValue="a"><TabsList><TabsTrigger value="a" /></TabsList><TabsContent value="a" /></Tabs>',
  '<Tabs><TabsList><TabsTrigger value="b" /></TabsList><TabsContent value="b" /><TabsContent value="b" /></Tabs>',
  '<Tabs><TabsList><TabsTrigger value="c" /></TabsList><TabsContent value="d" /></Tabs>',
  '<Tabs><TabsList><TabsTrigger value="e" /></TabsList><TabsPanel value="e" /><TabsContent value="e" /></Tabs>',
  '<Tabs><TabsList><Trigger /></TabsList><TabsContent value="a" /></Tabs>',
  '<Dialog aria-label="Settings"><Title /></Dialog>',
  '<Tooltip><Button aria-label="Save">S</Button><Hint /></Tooltip>',
  '</>',
  'export const loose = <TabsContent value="x" />',
  'export const title = <DialogTitle>Orphan</DialogTitle>',
  'export const hint = <TooltipContent>Orphan</TooltipContent>',
  'export const trigger = <TabsTrigger value="y" />'
]

// Lumen does not link DialogTitle to its dialog, so only the dialog's own props name it.
const astroDialogs = [
  '---',
  "import { AlertDialog, Dialog, DialogHeader, DialogTitle } from '@santi020k/lumen-astro'",
  '---',
  '<Dialog><DialogHeader><DialogTitle>Settings</DialogTitle></DialogHeader></Dialog>',
  '<Dialog><DialogTitle>Settings</DialogTitle></Dialog>',
  '<AlertDialog><DialogTitle>Delete?</DialogTitle>{content}</AlertDialog>',
  '<Dialog aria-labelledby="settings-title"><DialogTitle id="settings-title">Settings</DialogTitle></Dialog>',
  '<AlertDialog aria-label="Delete"><DialogTitle>Delete?</DialogTitle></AlertDialog>',
  '<Dialog title="Settings"><DialogHeader /></Dialog>',
  '<Dialog aria-labelledby=""><DialogTitle>Settings</DialogTitle></Dialog>'
]

const reactDialogs = [
  "import { AlertDialog, Dialog, DialogHeader, DialogTitle } from '@santi020k/lumen-react'",
  'const Title = () => <DialogTitle id="title">Settings</DialogTitle>',
  'export const View = () => <>',
  '<Dialog><DialogHeader><DialogTitle>Settings</DialogTitle></DialogHeader></Dialog>',
  '<AlertDialog><DialogTitle>Delete?</DialogTitle></AlertDialog>',
  '<Dialog><Title /></Dialog>',
  '<Dialog>{children}</Dialog>',
  '<Dialog aria-labelledby="title"><Title /></Dialog>',
  '<AlertDialog aria-label="Delete"><DialogHeader><DialogTitle>Delete?</DialogTitle></DialogHeader></AlertDialog>',
  '</>'
]

// Button-like inputs name themselves through value, the browser's submit or reset label, or image alt.
const astroInputs = [
  '---',
  "import { Input } from '@santi020k/lumen-astro'",
  '---',
  '<Input type="submit" />',
  '<Input type="SUBMIT" value="Send" />',
  '<Input type="Reset" />',
  '<Input type="button" value="Open" />',
  '<Input type="image" alt="Search" />',
  '<Input type="button" value={label} />',
  '<Input type="image" alt={searchLabel} />',
  '<Input type="submit" value="" />',
  '<Input type="reset" value="  " />',
  '<Input type="button" />',
  '<Input type=" BUTTON " value="" />',
  '<Input type="image" />',
  '<Input type="image" alt="" value="Go" />',
  '<Input type="image" alt />',
  '<Input value="Ada" />',
  '<Input type="text" value="Ada" />',
  '<Input type="email" value={email} />'
]

const reactInputs = [
  "import { Input } from '@santi020k/lumen-react'",
  'export const View = () => <>',
  '<Input type="submit" />',
  '<Input type="Submit" value="Send" />',
  '<Input type="RESET" />',
  '<Input type="button" value="Open" />',
  '<Input type="button" value={0} />',
  '<Input type="image" alt="Search" />',
  '<Input type="button" value={label} />',
  '<Input type="image" alt={alt} />',
  '<Input type="submit" value={undefined} />',
  '<Input type="submit" value="" />',
  '<Input type="reset" value={" "} />',
  '<Input type="button" />',
  '<Input type="button" value={null} />',
  '<Input type="image" />',
  '<Input type="image" alt="" value="Go" />',
  '<Input value="Ada" />',
  '<Input type="text" value="Ada" />',
  '<Input type={kind} value="Go" />',
  '<Input type="button" defaultValue="Show" />',
  '</>'
]

// A named inline SVG labels its button, while hidden or unnamed artwork leaves only the tooltip.
const reactTooltips = [
  "import { Button, Icon, Tooltip, TooltipContent } from '@santi020k/lumen-react'",
  "import { SaveIcon } from './icons'",
  'export const View = () => <>',
  '<Tooltip><Button><svg role="img" aria-label="Save" /></Button><TooltipContent>Save</TooltipContent></Tooltip>',
  '<Tooltip><Button><svg aria-labelledby="save-label"><path /></svg></Button></Tooltip>',
  '<Tooltip><Button><svg><title>Save</title><path /></svg></Button></Tooltip>',
  '<Tooltip><Button><svg aria-label={label} /></Button></Tooltip>',
  '<Tooltip><Button><svg><title>{label}</title></svg></Button></Tooltip>',
  '<Tooltip><Button><svg {...icon} /></Button></Tooltip>',
  '<Tooltip><Button><SaveIcon /></Button></Tooltip>',
  '<Tooltip><Button><Icon name="save" label="Save" /></Button></Tooltip>',
  '<Tooltip><Button><svg aria-hidden={hidden} aria-label="Save" /></Button></Tooltip>',
  '<Tooltip><Button><svg><path /></svg></Button></Tooltip>',
  '<Tooltip><Button><svg aria-hidden="true" aria-label="Save" /></Button></Tooltip>',
  '<Tooltip><Button><svg aria-hidden aria-label="Save"><title>Save</title></svg></Button></Tooltip>',
  '<Tooltip><Button><svg aria-label=""><title> </title></svg></Button></Tooltip>',
  '<Tooltip><Button><Icon name="save" decorative={true} /></Button></Tooltip>',
  '<Tooltip><Button><Icon name="save" decorative /><svg aria-hidden="true" /></Button></Tooltip>',
  '<Tooltip><Button>Save<svg /></Button></Tooltip>',
  '</>'
]

const astroTooltips = [
  '---',
  "import { Button, Icon, Tooltip } from '@santi020k/lumen-astro'",
  "import SaveIcon from '../icons/SaveIcon.astro'",
  '---',
  '<Tooltip><Button><svg role="img" aria-label="Save" /></Button></Tooltip>',
  '<Tooltip><Button><svg aria-labelledby="save-label"><path /></svg></Button></Tooltip>',
  '<Tooltip><Button><svg><title>Save</title><path /></svg></Button></Tooltip>',
  '<Tooltip><Button><svg aria-label={label} /></Button></Tooltip>',
  '<Tooltip><Button><svg {...icon} /></Button></Tooltip>',
  '<Tooltip><Button><SaveIcon /></Button></Tooltip>',
  '<Tooltip><Button><Icon name="save" label="Save" /></Button></Tooltip>',
  '<Tooltip><Button><svg><path /></svg></Button></Tooltip>',
  '<Tooltip><Button><svg aria-hidden="true" aria-label="Save" /></Button></Tooltip>',
  '<Tooltip><Button><svg aria-hidden="true"><title>Save</title></svg></Button></Tooltip>',
  '<Tooltip><Button><Icon name="save" decorative={true} /></Button></Tooltip>'
]

function compare(t, file, lines, expected, preset = 'strict') {
  const dir = mkdtempSync(join(tmpdir(), 'lumen-contracts-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, file)
  const source = lines.join('\n')
  writeFileSync(path, source)
  const languageOptions = file.endsWith('.astro')
    ? { parser: astro }
    : { parserOptions: { ecmaFeatures: { jsx: true } } }
  const config = { ...plugin.configs[preset], files: ['**/*.astro', '**/*.jsx', '**/*.tsx'], languageOptions }
  const configs = file.endsWith('.css') ? [styles.strict] : [config]
  const eslint = new Linter().verify(source, configs, file)
  const biome = checkFiles([path], preset)
  for (const findings of [eslint, biome]) {
    const actual = findings.map(({ line, ruleId, severity }) => [line, ruleId, severity]).sort()
    const wanted = expected
      .map(([line, id]) => [line, `lumen/${id}`, registry[id].levels[preset] === 'error' ? 2 : 1])
      .sort()
    assert.deepEqual(actual, wanted, JSON.stringify(findings))
  }
}

test('Astro imports, tab groups, responsive variants and inline declarations', t => {
  compare(t, 'Page.astro', page, [
    [4, 'require-cover-image-dimensions'],
    [5, 'no-implicit-secret-embedding'],
    [9, 'valid-initial-value'],
    [10, 'no-duplicate-tab-values'],
    [13, 'valid-component-composition'],
    [14, 'prefer-responsive-tokens'],
    [15, 'prefer-typography-tokens'],
    [15, 'prefer-logical-properties'],
    [16, 'no-private-css-variables'],
    [17, 'valid-tab-values'],
    [17, 'valid-tab-values']
  ])
})

test('JSX controls and React-specific props', t => {
  compare(t, 'View.jsx', react, [
    [4, 'no-nested-interactive'],
    [5, 'require-dialog-name'],
    [7, 'require-field-label'],
    [9, 'no-tooltip-only-label'],
    [10, 'prefer-loading-prop'],
    [11, 'prefer-layout-primitives'],
    [12, 'valid-initial-value']
  ])
})

test('React TabsContent aliases TabsPanel and extracted parts keep their unknown root', t => {
  compare(t, 'Parts.jsx', reactParts, [
    [8, 'no-duplicate-tab-values'],
    [9, 'valid-tab-values'],
    [9, 'valid-tab-values'],
    [10, 'no-duplicate-tab-values'],
    [15, 'valid-component-composition'],
    [16, 'valid-component-composition'],
    [17, 'valid-component-composition'],
    [18, 'valid-component-composition']
  ])
})

test('Astro dialogs need their own name even with a DialogTitle or DialogHeader', t => {
  compare(t, 'Dialogs.astro', astroDialogs, [
    [4, 'require-dialog-name'],
    [5, 'require-dialog-name'],
    [6, 'require-dialog-name'],
    [10, 'require-dialog-name']
  ])
})

test('React dialogs need their own name even with a DialogTitle or DialogHeader', t => {
  compare(t, 'Dialogs.jsx', reactDialogs, [
    [4, 'require-dialog-name'],
    [5, 'require-dialog-name'],
    [6, 'require-dialog-name'],
    [7, 'require-dialog-name']
  ])
})

test('Astro button-like inputs can name themselves while other inputs still need a label', t => {
  compare(t, 'Inputs.astro', astroInputs, [
    [11, 'require-field-label'],
    [12, 'require-field-label'],
    [13, 'require-field-label'],
    [14, 'require-field-label'],
    [15, 'require-field-label'],
    [16, 'require-field-label'],
    [17, 'require-field-label'],
    [18, 'require-field-label'],
    [19, 'require-field-label'],
    [20, 'require-field-label']
  ])
})

test('React button-like inputs can name themselves while other inputs still need a label', t => {
  compare(t, 'Inputs.jsx', reactInputs, [
    [12, 'require-field-label'],
    [13, 'require-field-label'],
    [14, 'require-field-label'],
    [15, 'require-field-label'],
    [16, 'require-field-label'],
    [17, 'require-field-label'],
    [18, 'require-field-label'],
    [19, 'require-field-label'],
    [20, 'require-field-label']
  ])
})

test('React tooltip buttons accept names from inline SVG and stay quiet on unknown icons', t => {
  compare(t, 'Tooltips.jsx', reactTooltips, [
    [13, 'no-tooltip-only-label'],
    [14, 'no-tooltip-only-label'],
    [15, 'no-tooltip-only-label'],
    [16, 'no-tooltip-only-label'],
    [17, 'no-tooltip-only-label'],
    [18, 'no-tooltip-only-label']
  ])
})

test('Astro tooltip buttons accept names from inline SVG and stay quiet on unknown icons', t => {
  compare(t, 'Tooltips.astro', astroTooltips, [
    [12, 'no-tooltip-only-label'],
    [13, 'no-tooltip-only-label'],
    [14, 'no-tooltip-only-label'],
    [15, 'no-tooltip-only-label']
  ])
})

test('CSS typography, elevation, private properties and writing direction', t => {
  compare(t, 'theme.css', css, [
    [1, 'prefer-typography-tokens'],
    [1, 'prefer-typography-tokens'],
    [1, 'prefer-typography-tokens'],
    [2, 'prefer-logical-properties'],
    [2, 'no-private-css-variables'],
    [3, 'prefer-shadow-tokens']
  ])
})

test('migration keeps a typed React tab mismatch advisory and ignores unrelated imports', t => {
  const dir = mkdtempSync(join(tmpdir(), 'lumen-typed-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'View.tsx')
  writeFileSync(
    file,
    [
      "import * as UI from '@santi020k/lumen-react'",
      "import { Input } from './custom'",
      'const content: string = "Home"',
      '<UI.Tabs defaultValue="away"><UI.TabsTrigger value="home" /><UI.TabsPanel value="home"><Input />{content}</UI.TabsPanel></UI.Tabs>'
    ].join(';\n')
  )
  assert.deepEqual(
    checkFiles([file], 'migration').map(item => [item.ruleId, item.line, item.severity]),
    [['lumen/valid-initial-value', 4, 1]]
  )
})
