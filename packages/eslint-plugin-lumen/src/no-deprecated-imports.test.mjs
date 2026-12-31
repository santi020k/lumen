import { describe, it } from 'node:test'

import { RuleTester } from 'eslint'

import { deprecationNotice as notice } from './deprecations.js'
import { noDeprecatedImports } from './rules/no-deprecated-imports.js'

RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

const callout = 'Use Callout, which takes the same label in Astro and React.'
const dir = 'Set the dir attribute on the element that needs it.'
const dotField =
  'Use DotField (LumenDotFieldElement in Elements). It keeps the density values; add backdrop instead of classes that position the field behind a section.'
const sticky = 'Use position: sticky with an inset in your own CSS.'
const statusDot = 'Use Badge with dot, or StatusDot beside plain text.'

const deprecated = (found, replacement) => ({ data: { found, notice, replacement }, messageId: 'deprecated' })

const replacedStylesheet = (code, source, replacement) => ({
  code,
  errors: [
    {
      data: { notice, replacement, source },
      messageId: 'replacedStylesheet',
      suggestions: [
        {
          data: { replacement },
          messageId: 'useStylesheet',
          output: code.replace(source, replacement)
        }
      ]
    }
  ]
})

new RuleTester().run('no-deprecated-imports', noDeprecatedImports, {
  invalid: [
    {
      code: "import { Note as Aside } from '@santi020k/lumen-react'",
      errors: [deprecated('Note from @santi020k/lumen-react', callout)]
    },
    {
      code: "import { Marker } from '@santi020k/lumen-astro'",
      errors: [deprecated('Marker from @santi020k/lumen-astro', statusDot)]
    },
    {
      code: "import { DirectionProps } from '@santi020k/lumen-react/server'",
      errors: [deprecated('DirectionProps from @santi020k/lumen-react/server', dir)]
    },
    {
      code: "import { LumenDirectionElement } from '@santi020k/lumen-elements/components/foundations'",
      errors: [deprecated('LumenDirectionElement from @santi020k/lumen-elements/components/foundations', dir)]
    },
    {
      code: "import { LumenParticlesElement } from '@santi020k/lumen-elements/define'",
      errors: [deprecated('LumenParticlesElement from @santi020k/lumen-elements/define', dotField)]
    },
    {
      code: "import { Button, Note, Marker } from '@santi020k/lumen-react'",
      errors: [
        deprecated('Note from @santi020k/lumen-react', callout),
        deprecated('Marker from @santi020k/lumen-react', statusDot)
      ]
    },
    {
      code: "export { Affix } from '@santi020k/lumen-react'",
      errors: [deprecated('Affix from @santi020k/lumen-react', sticky)]
    },
    {
      code: "import Aside from '@santi020k/lumen-astro/components/Note.astro'",
      errors: [deprecated('@santi020k/lumen-astro/components/Note.astro', callout)]
    },
    {
      code: "const Field = await import('@santi020k/lumen-astro/components/Particles')",
      errors: [deprecated('@santi020k/lumen-astro/components/Particles', dotField)]
    },
    {
      code: "import '@santi020k/lumen-elements/styles/components/note.css'",
      errors: [deprecated('@santi020k/lumen-elements/styles/components/note.css', callout)]
    },
    replacedStylesheet(
      "import '@santi020k/lumen-react/styles/components/particles.css'",
      '@santi020k/lumen-react/styles/components/particles.css',
      '@santi020k/lumen-react/styles/components/dot-field.css'
    ),
    replacedStylesheet(
      'import href from "@santi020k/lumen/styles/components/particles.css?url"',
      '@santi020k/lumen/styles/components/particles.css?url',
      '@santi020k/lumen/styles/components/dot-field.css?url'
    ),
    replacedStylesheet(
      "require('@santi020k/lumen-core/styles/components/particles.css')",
      '@santi020k/lumen-core/styles/components/particles.css',
      '@santi020k/lumen-core/styles/components/dot-field.css'
    )
  ],
  valid: [
    "import { Badge, Callout, StatusDot } from '@santi020k/lumen-react'",
    "import { DotField } from '@santi020k/lumen-react'",
    "import { Old as Note } from '@santi020k/lumen-react'",
    "import { Marker } from 'react-map-gl'",
    "import { Direction } from './compass'",
    "import { Direction } from '@santi020k/lumen-elements/components/foundations'",
    "import { EighthNote } from '@santi020k/lumen-react/icons'",
    "import * as Lumen from '@santi020k/lumen-react'",
    "import Card from '@santi020k/lumen-astro/components/Card.astro'",
    "import Notes from '@santi020k/lumen-astro/components/NoteList'",
    "import '@santi020k/lumen-react/styles/components/dot-field.css'",
    "import '@santi020k/lumen-react/styles/components/note-card.css'",
    "import '@santi020k/theme/styles/components/particles.css'",
    'const Note = 1; export { Note }'
  ]
})
