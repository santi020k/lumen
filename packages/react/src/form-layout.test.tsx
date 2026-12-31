import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test as it } from 'vitest'

import { Form } from './components.js'
import { FieldRow, SelectField, TextareaField, TextField } from './form-controls.js'
import { ChoiceList, FieldGroup, FormActions, FormSection } from './form-layout.js'
import { Field } from './form-primitives.js'
import { CheckboxCard, RadioCard } from './selection-card.js'

describe('form looks', () => {
  it('keeps label, help, errors and control attributes connected in a responsive row', () => {
    const html = renderToStaticMarkup(
      <Form density="spacious" preset="elevated">
        <FieldRow columns={3}>
          <TextField
            aria-describedby="extra"
            error="Try again"
            hint="Work address"
            id="mail"
            label="Email"
            name="email"
            required
            type="email"
          />
          <SelectField label="City" name="city" options={['Paris', 'Lima']} />
          <TextareaField label="Notes" name="notes" rows={2} />
        </FieldRow>
      </Form>
    )

    expect(html).toContain('data-ui-density="spacious"')
    expect(html).toContain('data-ui-form-preset="elevated"')
    expect(html).toContain('data-ui-field-row="3"')
    expect(html).toContain('for="mail"')
    expect(html).toContain('aria-describedby="extra mail-hint mail-error"')
    expect(html).toContain('aria-invalid="true"')
    expect(html).toContain('Try again')
    expect(html).toContain('name="city"')
    expect(html).toContain('name="notes"')
  })

  it('writes the look and label placement on the form', () => {
    const html = renderToStaticMarkup(<Form fieldVariant="underline" labelPlacement="inside" />)

    expect(html).toContain('data-ui-field-variant="underline"')
    expect(html).toContain('data-ui-label-placement="inside"')
  })

  it('leaves a form without options as it was', () => {
    const html = renderToStaticMarkup(
      <Form>
        <Field />
      </Form>
    )

    expect(html).not.toContain('data-ui-field-variant')
    expect(html).not.toContain('data-ui-label-placement')
    expect(html).not.toContain('data-ui-field-span')
  })

  it('marks only partial spans', () => {
    expect(renderToStaticMarkup(<Field span="half" />)).toContain('data-ui-field-span="half"')
    expect(renderToStaticMarkup(<Field span="full" />)).not.toContain('data-ui-field-span')
  })
})

describe('FieldGroup and ChoiceList', () => {
  it('name their fieldset with a legend and wrap the children in one part', () => {
    expect(renderToStaticMarkup(<FieldGroup legend="Card details">fields</FieldGroup>)).toBe(
      '<fieldset class="ui-field-group" data-slot="field-group"><legend data-slot="field-group-legend">Card details</legend><div data-slot="field-group-fields">fields</div></fieldset>'
    )
    expect(renderToStaticMarkup(<ChoiceList legend="Delivery">cards</ChoiceList>)).toBe(
      '<fieldset class="ui-choice-list" data-slot="choice-list"><legend data-slot="choice-list-legend">Delivery</legend><div data-slot="choice-list-items">cards</div></fieldset>'
    )
  })

  it('omit an empty legend and keep the caller name', () => {
    const html = renderToStaticMarkup(<FieldGroup aria-label="Address" legend="" />)

    expect(html).not.toContain('<legend')
    expect(html).toContain('aria-label="Address"')
  })
})

describe('FormSection', () => {
  it('labels its region with the title and clamps the heading level', () => {
    const html = renderToStaticMarkup(
      <FormSection description="Shown on your page." headingLevel={3} id="profile" title="Profile">
        fields
      </FormSection>
    )

    expect(html).toContain('<section aria-labelledby="profile-title" class="ui-form-section"')
    expect(html).toContain('<h3 data-slot="form-section-title" id="profile-title">Profile</h3>')
    expect(html).toContain('<p data-slot="form-section-description">Shown on your page.</p>')
    expect(html).toContain('<div data-slot="form-section-fields">fields</div>')
  })

  it('gives sections without an id distinct titles', () => {
    const html = renderToStaticMarkup(
      <>
        <FormSection title="One" />
        <FormSection title="Two" />
      </>
    )
    const ids = [...html.matchAll(/aria-labelledby="([^"]+)"/gu)].map(match => match[1])

    expect(new Set(ids).size).toBe(2)

    for (const id of ids) expect(html).toContain(`id="${id}"`)
  })
})

describe('FormActions', () => {
  it('announces its status, including an empty one, and renders none by default', () => {
    expect(renderToStaticMarkup(<FormActions status="Unsaved changes" />)).toContain(
      '<p data-slot="form-actions-status" role="status">Unsaved changes</p>'
    )
    expect(renderToStaticMarkup(<FormActions status="" />)).toContain('role="status"')
    expect(renderToStaticMarkup(<FormActions />)).not.toContain('role="status"')
  })

  it('opts in to the sticky row', () => {
    expect(renderToStaticMarkup(<FormActions sticky />)).toContain('ui-form-actions--sticky')
    expect(renderToStaticMarkup(<FormActions />)).not.toContain('ui-form-actions--sticky')
  })
})

describe('selection card looks', () => {
  it.each(['tile', 'chip', 'outline', 'soft'] as const)('keeps the native control in the %s look', variant => {
    const radio = renderToStaticMarkup(<RadioCard label="Team" name="plan" value="team" variant={variant} />)
    const checkbox = renderToStaticMarkup(<CheckboxCard label="Design" name="topic" variant={variant} />)

    expect(radio).toContain(`ui-selection-card--${variant}`)
    expect(radio).toContain('type="radio"')
    expect(checkbox).toContain(`ui-selection-card--${variant}`)
    expect(checkbox).toContain('type="checkbox"')
  })
})
