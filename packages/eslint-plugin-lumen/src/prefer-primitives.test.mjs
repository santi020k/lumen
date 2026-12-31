import { describe, it } from 'node:test'

import { RuleTester } from 'eslint'

import { preferPrimitives } from './rules/prefer-primitives.js'

RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

const handRolled = (element, role, component) => ({ data: { component, element, role }, messageId: 'handRolled' })

new RuleTester({ languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } } }).run(
  'prefer-primitives',
  preferPrimitives,
  {
    invalid: [
      { code: '<div role="button" onClick={save}>Save</div>', errors: [handRolled('div', 'button', 'Button')] },
      { code: '<span role="switch" aria-checked="true" />', errors: [handRolled('span', 'switch', 'Switch')] },
      { code: "<div role={'checkbox'} />", errors: [handRolled('div', 'checkbox', 'Checkbox')] },
      { code: '<section role={`dialog`} aria-modal="true" />', errors: [handRolled('section', 'dialog', 'Dialog')] },
      { code: '<div role="alertdialog" />', errors: [handRolled('div', 'alertdialog', 'AlertDialog')] },
      { code: '<div role="radiogroup" />', errors: [handRolled('div', 'radiogroup', 'RadioGroup')] },
      { code: '<div role="progressbar" />', errors: [handRolled('div', 'progressbar', 'Progress')] },
      { code: '<div role="tablist" />', errors: [handRolled('div', 'tablist', 'Tabs')] },
      { code: '<li role="link" />', errors: [handRolled('li', 'link', 'Link')] },
      // ARIA fallback lists: the first role is the one browsers use.
      { code: '<div role=" switch checkbox" />', errors: [handRolled('div', 'switch', 'Switch')] },
      {
        code: '<div {...props} role="slider" aria-valuenow={3} />',
        errors: [{ ...handRolled('div', 'slider', 'Slider'), column: 22, line: 1 }]
      }
    ],
    valid: [
      '<button type="button">Save</button>',
      '<button role="switch" aria-checked="true" />',
      '<input type="checkbox" role="switch" />',
      '<a role="button" href="#top">Top</a>',
      '<Button role="button" />',
      '<Card role="dialog" />',
      '<ui.div role="button" />',
      '<svg:div role="button" />',
      '<div role="group" />',
      '<div role="presentation" />',
      '<div role="Button" />',
      '<div role="" />',
      '<div role />',
      '<div role={role} />',
      '<div role={open ? "dialog" : "region"} />',
      `<div role={\`\${kind}\`} />`,
      '<div {...{ role: "button" }} />',
      '<div aria-role="button" />'
    ]
  }
)
