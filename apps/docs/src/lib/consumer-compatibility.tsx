import {
  Accordion,
  AmountField,
  Button,
  Card,
  Combobox,
  type ComboboxOption,
  Field,
  Label,
  Stack
} from '@santi020k/lumen-react'
import { type SubmitEvent, useState } from 'react'

// Synthetic fixtures only. Values are stable codes; labels carry accents to exercise filtering.
const cities: readonly ComboboxOption[] = [
  { value: 'bog', label: 'Bogotá' },
  { value: 'mde', label: 'Medellín' },
  { value: 'clo', label: 'Cali' },
  { value: 'ctg', label: 'Cartagena' },
  { value: 'baq', label: 'Barranquilla' }
]

const noTags: readonly ComboboxOption[] = []

// A native select keeps form submission, reset and constraint validation in the browser.
const nativeSelect = {}

const DIACRITICS = /\p{Diacritic}/gu

const fold = (text: string): string => text.normalize('NFD').replace(DIACRITICS, '').toLowerCase()

// The Combobox lowercases and trims the query; folding also ignores accents such as "medellin".
const filterCity = (option: ComboboxOption, query: string): boolean => fold(option.label).includes(fold(query))

// 15 digits plus four period separators in es-CO whole pesos.
const MAX_AMOUNT = '999999999999999'
const MAX_FORMATTED_LENGTH = 19

const describeFormData = (form: HTMLFormElement): string => {
  const values: Record<string, string> = {}

  for (const [key, value] of new FormData(form)) values[key] = typeof value === 'string' ? value : value.name

  return JSON.stringify(values)
}

const submissionStatus = (submission: string, resetCount: number): string => {
  if (submission) return `FormData: ${submission}`

  return resetCount > 0 ? 'Form reset. Submit again to see the original values.' : 'No values submitted yet.'
}

export const ConsumerCompatibilityDemo = () => {
  const [submission, setSubmission] = useState('')
  const [resetCount, setResetCount] = useState(0)

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    setSubmission(describeFormData(event.currentTarget))
  }

  return (
    <Card>
      <h2>Consumer compatibility</h2>
      <p>
        Try editing a whole-peso amount and choosing a city. Submit the sample form to compare the displayed values with
        the codes an app receives.
      </p>
      <form
        id="consumer-compat-form"
        aria-label="Consumer compatibility"
        onSubmit={submit}
        onReset={() => {
          setSubmission('')

          setResetCount(previous => previous + 1)
        }}
      >
        <Stack gap="group">
          <Field>
            <Label htmlFor="consumer-compat-amount">Whole pesos (COP)</Label>
            <AmountField
              id="consumer-compat-amount"
              name="amount"
              locale="es-CO"
              fractionDigits={0}
              defaultValue="1250000"
              max={MAX_AMOUNT}
              maxLength={MAX_FORMATTED_LENGTH}
              invalidMessage="Enter a whole amount of zero or more."
              rangeOverflowMessage="Enter up to 15 digits ({max})."
              aria-describedby="consumer-compat-amount-help"
            />
            <p id="consumer-compat-amount-help">Enter up to 15 digits. The form submits 1.250.000 as 1250000.</p>
          </Field>
          <Combobox
            id="consumer-compat-city"
            list="consumer-compat-city-list"
            name="city"
            label="Delivery city"
            mode="select"
            nativeSelect={nativeSelect}
            options={cities}
            defaultValue="bog"
            filterOption={filterCity}
            clearLabel="Clear delivery city"
            emptyMessage="No matching city. Clear the search or try a different name."
            aria-describedby="consumer-compat-city-help"
          />
          <p id="consumer-compat-city-help">
            Try “medellin” to find Medellín. Press Escape to keep your previous choice.
          </p>
          <Combobox
            id="consumer-compat-tag"
            list="consumer-compat-tag-list"
            name="tag"
            label="Catalog tag"
            mode="select"
            nativeSelect={nativeSelect}
            options={noTags}
            noOptionsMessage="This catalog has no tags yet."
            emptyMessage="No matching tag."
          />
          <Stack direction="horizontal" wrap gap="related">
            <Button type="submit">Show submitted values</Button>
            <Button type="reset" variant="outline">
              Reset sample form
            </Button>
          </Stack>
        </Stack>
      </form>
      <output aria-live="polite" data-compat-submission>
        {submissionStatus(submission, resetCount)}
      </output>
      <Accordion>
        <details>
          <summary>How the values are stored</summary>
          <p>The amount field groups digits for Colombia. The app sets the currency, precision and maximum.</p>
          <p>
            The combobox submits the selected code through a native select. This example also ignores accents when
            matching city names.
          </p>
        </details>
      </Accordion>
    </Card>
  )
}
