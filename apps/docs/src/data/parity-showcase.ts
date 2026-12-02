/* cspell:ignore rsx */

/**
 * One release-checklist screen written against every Lumen platform's public API.
 *
 * Each snippet renders the same card: a section header, a required "Release name" field that shows
 * "Enter a release name." while the trimmed value is empty, an accessibility-review checkbox with a
 * description, a warning or success alert, and a "Request review" button that stays disabled until
 * the name is filled in and the review is checked. The Astro snippet lives beside the live demo.
 */
export type ParityPlatformId = 'astro' | 'compose' | 'dioxus' | 'elements' | 'react' | 'react-native' | 'swiftui'

export interface ParitySnippet {
  code: string
  id: Exclude<ParityPlatformId, 'astro'>
  label: string
  /** A language id for the docs code components; Lumen's core tokenizer has no rules for Swift, Kotlin or Rust yet. */
  language: string
  packageName: string
  platform: string
}

export interface ParityNameRow {
  names: Record<ParityPlatformId, string>
  piece: string
}

/**
 * The Astro version of the screen. The homepage renders the same markup live beside it. It stays in a
 * TypeScript module because Biome ends Astro front matter at any line that starts with three dashes.
 */
export const parityAstroSnippet = `---
import {
  Alert, Button, Card, Checkbox, Field, FieldError, Input, Label, SectionHeader
} from '@santi020k/lumen-astro'
---

<Card as="section">
  <SectionHeader title="Release checklist" description="Confirm the package is ready for review." />
  <Field controlId="release-name" describedBy="release-name-error">
    <Label for="release-name">Release name</Label>
    <Input id="release-name" required aria-invalid="true" aria-describedby="release-name-error" />
    <FieldError id="release-name-error" message="Enter a release name." />
  </Field>
  <Label>
    <Checkbox id="reviewed" aria-describedby="reviewed-hint" />
    Accessibility review complete
  </Label>
  <p id="reviewed-hint">Labels, focus order, contrast, and large text were checked.</p>
  <div role="status">
    <Alert variant="warning" id="needs-attention"><strong>Release needs attention</strong></Alert>
    <Alert variant="success" id="ready" hidden><strong>Ready for review</strong></Alert>
  </div>
  <Button id="request-review">Request review</Button>
</Card>

<script>
  const name = document.querySelector<HTMLInputElement>('#release-name')
  const reviewed = document.querySelector<HTMLInputElement>('#reviewed')
  const update = () => {
    const missingName = !name?.value.trim()
    const ready = !missingName && Boolean(reviewed?.checked)
    name?.setAttribute('aria-invalid', String(missingName))
    document.querySelector('#release-name-error')?.toggleAttribute('hidden', !missingName)
    document.querySelector('#needs-attention')?.toggleAttribute('hidden', ready)
    document.querySelector('#ready')?.toggleAttribute('hidden', !ready)
    document.querySelector('#request-review')?.toggleAttribute('disabled', !ready)
  }
  name?.addEventListener('input', update)
  reviewed?.addEventListener('change', update)
  update()
</script>`

const reactSnippet = `import {
  Alert, Button, Card, Checkbox, Field, FieldError, Input, Label, SectionHeader
} from '@santi020k/lumen-react'
import { useState } from 'react'

export function ReleaseChecklist() {
  const [name, setName] = useState('')
  const [reviewed, setReviewed] = useState(false)
  const nameMissing = name.trim() === ''
  const ready = !nameMissing && reviewed

  return (
    <Card as="section">
      <SectionHeader title="Release checklist" description="Confirm the package is ready for review." />
      <Field invalid={nameMissing}>
        <Label htmlFor="release-name">Release name</Label>
        <Input
          id="release-name"
          required
          aria-invalid={nameMissing}
          aria-describedby="release-name-error"
          value={name}
          onChange={event => setName(event.target.value)}
        />
        <FieldError id="release-name-error" message={nameMissing ? 'Enter a release name.' : undefined} />
      </Field>
      <Label>
        <Checkbox
          aria-describedby="reviewed-hint"
          checked={reviewed}
          onChange={event => setReviewed(event.target.checked)}
        />
        Accessibility review complete
      </Label>
      <p id="reviewed-hint">Labels, focus order, contrast, and large text were checked.</p>
      <div role="status">
        <Alert variant={ready ? 'success' : 'warning'}>
          <strong>{ready ? 'Ready for review' : 'Release needs attention'}</strong>
        </Alert>
      </div>
      <Button disabled={!ready}>Request review</Button>
    </Card>
  )
}`

const elementsSnippet = `<script type="module">
  import '@santi020k/lumen-elements/styles.css'
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements([
    'Alert', 'Button', 'Card', 'Checkbox', 'Field', 'FieldError', 'Input', 'Label', 'SectionHeader'
  ])

  const name = document.querySelector('#release-name')
  const reviewed = document.querySelector('#reviewed')
  const status = document.querySelector('#release-status')

  const update = () => {
    const nameMissing = name.value.trim() === ''
    const ready = !nameMissing && reviewed.checked

    name.setCustomValidity(nameMissing ? 'Enter a release name.' : '')
    document.querySelector('#release-name-error').hidden = !nameMissing
    status.setAttribute('variant', ready ? 'success' : 'warning')
    status.querySelector('strong').textContent = ready ? 'Ready for review' : 'Release needs attention'
    document.querySelector('#request-review').toggleAttribute('disabled', !ready)
  }

  name.addEventListener('input', update)
  reviewed.addEventListener('change', update)
  update()
</script>

<lumen-card>
  <lumen-section-header
    heading="Release checklist"
    description="Confirm the package is ready for review."
  ></lumen-section-header>
  <lumen-field>
    <lumen-label id="release-name-label">Release name</lumen-label>
    <lumen-input
      id="release-name"
      required
      aria-labelledby="release-name-label"
      aria-describedby="release-name-error"
    ></lumen-input>
    <lumen-field-error id="release-name-error">Enter a release name.</lumen-field-error>
  </lumen-field>
  <lumen-label id="reviewed-label">
    <lumen-checkbox id="reviewed" aria-labelledby="reviewed-label" aria-describedby="reviewed-hint"></lumen-checkbox>
    Accessibility review complete
  </lumen-label>
  <p id="reviewed-hint">Labels, focus order, contrast, and large text were checked.</p>
  <div role="status">
    <lumen-alert id="release-status" variant="warning"><strong>Release needs attention</strong></lumen-alert>
  </div>
  <lumen-button id="request-review" disabled>Request review</lumen-button>
</lumen-card>`

const reactNativeSnippet = `import {
  LumenAlert,
  LumenAlertTitle,
  LumenButton,
  LumenCard,
  LumenCheckbox,
  LumenFieldGroup,
  LumenSectionHeader,
  LumenTextField
} from '@santi020k/lumen-react-native'
import { useState } from 'react'

export function ReleaseChecklist() {
  const [name, setName] = useState('')
  const [reviewed, setReviewed] = useState(false)
  const nameMissing = name.trim() === ''
  const ready = !nameMissing && reviewed

  return (
    <LumenCard>
      <LumenSectionHeader title="Release checklist" subtitle="Confirm the package is ready for review." />
      <LumenFieldGroup
        label="Release name"
        required
        errorMessage={nameMissing ? 'Enter a release name.' : undefined}
      >
        <LumenTextField value={name} onChangeText={setName} />
      </LumenFieldGroup>
      <LumenCheckbox
        label="Accessibility review complete"
        description="Labels, focus order, contrast, and large text were checked."
        checked={reviewed}
        onCheckedChange={setReviewed}
      />
      <LumenAlert variant={ready ? 'success' : 'warning'}>
        <LumenAlertTitle>{ready ? 'Ready for review' : 'Release needs attention'}</LumenAlertTitle>
      </LumenAlert>
      <LumenButton disabled={!ready}>Request review</LumenButton>
    </LumenCard>
  )
}`

const swiftUISnippet = `import LumenUI
import SwiftUI

struct ReleaseChecklist: View {
    @State private var name = ""
    @State private var reviewed = false

    private var nameMissing: Bool { name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }
    private var ready: Bool { !nameMissing && reviewed }

    var body: some View {
        LumenCard {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                LumenSectionHeader("Release checklist", subtitle: "Confirm the package is ready for review.")
                LumenFieldGroup(
                    "Release name",
                    errorMessage: nameMissing ? "Enter a release name." : nil,
                    required: true
                ) {
                    LumenTextField("Release name", text: $name, error: nameMissing)
                }
                LumenCheckbox(
                    "Accessibility review complete",
                    isChecked: $reviewed,
                    description: "Labels, focus order, contrast, and large text were checked."
                )
                LumenAlert(variant: ready ? .success : .warning) {
                    LumenText(
                        ready ? "Ready for review" : "Release needs attention",
                        variant: .label,
                        tone: ready ? .success : .warning
                    )
                }
                LumenButton("Request review", disabled: !ready) {}
            }
        }
    }
}`

const composeSnippet = `import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import com.santi020k.lumen.LumenAlert
import com.santi020k.lumen.LumenAlertVariant
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenCard
import com.santi020k.lumen.LumenCheckbox
import com.santi020k.lumen.LumenSectionHeader
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextField
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant

@Composable
fun ReleaseChecklist() {
    var name by rememberSaveable { mutableStateOf("") }
    var reviewed by rememberSaveable { mutableStateOf(false) }
    val nameMissing = name.isBlank()
    val ready = !nameMissing && reviewed

    LumenCard {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
            LumenSectionHeader(title = "Release checklist", subtitle = "Confirm the package is ready for review.")
            LumenTextField(
                value = name,
                onValueChange = { name = it },
                label = "Release name",
                error = nameMissing,
                errorMessage = if (nameMissing) "Enter a release name." else null
            )
            LumenCheckbox(
                label = "Accessibility review complete",
                checked = reviewed,
                onCheckedChange = { reviewed = it },
                description = "Labels, focus order, contrast, and large text were checked."
            )
            LumenAlert(variant = if (ready) LumenAlertVariant.Success else LumenAlertVariant.Warning) {
                LumenText(
                    if (ready) "Ready for review" else "Release needs attention",
                    variant = LumenTextVariant.Label,
                    tone = if (ready) LumenTextTone.Success else LumenTextTone.Warning
                )
            }
            LumenButton(onClick = {}, enabled = ready) { Text("Request review") }
        }
    }
}`

const dioxusSnippet = `use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

#[component]
pub fn ReleaseChecklist() -> Element {
    let mut name = use_signal(String::new);
    let mut reviewed = use_signal(|| false);
    let name_missing = name().trim().is_empty();
    let ready = !name_missing && reviewed();
    let (variant, status) = if ready {
        (AlertVariant::Success, "Ready for review")
    } else {
        (AlertVariant::Warning, "Release needs attention")
    };

    rsx! {
        Card {
            SectionHeader {
                title: rsx! { "Release checklist" },
                description: rsx! { "Confirm the package is ready for review." },
            }
            Field { control_id: "release-name", invalid: name_missing,
                Label { r#for: "release-name", "Release name" }
                Input {
                    id: "release-name",
                    required: true,
                    value: name(),
                    oninput: move |event: FormEvent| name.set(event.value()),
                }
                FieldError { message: name_missing.then(|| "Enter a release name.".to_string()) }
            }
            Label {
                Checkbox {
                    aria_describedby: "reviewed-hint",
                    checked: reviewed(),
                    onchange: move |next| reviewed.set(next),
                }
                "Accessibility review complete"
            }
            p { id: "reviewed-hint", "Labels, focus order, contrast, and large text were checked." }
            div { role: "status",
                Alert { variant, strong { "{status}" } }
            }
            Button { disabled: !ready, "Request review" }
        }
    }
}`

export const paritySnippets: readonly ParitySnippet[] = [
  {
    code: reactSnippet,
    id: 'react',
    label: 'React',
    language: 'tsx',
    packageName: '@santi020k/lumen-react',
    platform: 'Web · React'
  },
  {
    code: elementsSnippet,
    id: 'elements',
    label: 'Elements',
    language: 'html',
    packageName: '@santi020k/lumen-elements',
    platform: 'Web · plain HTML or any framework'
  },
  {
    code: reactNativeSnippet,
    id: 'react-native',
    label: 'React Native',
    language: 'tsx',
    packageName: '@santi020k/lumen-react-native',
    platform: 'iOS · Android'
  },
  {
    code: swiftUISnippet,
    id: 'swiftui',
    label: 'SwiftUI',
    language: 'swift',
    packageName: 'LumenUI',
    platform: 'iOS · iPadOS · macOS · visionOS'
  },
  {
    code: composeSnippet,
    id: 'compose',
    label: 'Compose',
    language: 'kotlin',
    packageName: 'com.santi020k:lumen-compose',
    platform: 'Android'
  },
  {
    code: dioxusSnippet,
    id: 'dioxus',
    label: 'Dioxus',
    language: 'rust',
    packageName: 'lumen-dioxus',
    platform: 'Rust · web, desktop, mobile'
  }
]

export const parityNames: readonly ParityNameRow[] = [
  {
    names: {
      astro: 'Card',
      compose: 'LumenCard',
      dioxus: 'Card',
      elements: 'lumen-card',
      react: 'Card',
      'react-native': 'LumenCard',
      swiftui: 'LumenCard'
    },
    piece: 'Card'
  },
  {
    names: {
      astro: 'SectionHeader',
      compose: 'LumenSectionHeader',
      dioxus: 'SectionHeader',
      elements: 'lumen-section-header',
      react: 'SectionHeader',
      'react-native': 'LumenSectionHeader',
      swiftui: 'LumenSectionHeader'
    },
    piece: 'Section header'
  },
  {
    names: {
      astro: 'Field + Input',
      compose: 'LumenTextField',
      dioxus: 'Field + Input',
      elements: 'lumen-field + lumen-input',
      react: 'Field + Input',
      'react-native': 'LumenFieldGroup + LumenTextField',
      swiftui: 'LumenFieldGroup + LumenTextField'
    },
    piece: 'Text field'
  },
  {
    names: {
      astro: 'Checkbox',
      compose: 'LumenCheckbox',
      dioxus: 'Checkbox',
      elements: 'lumen-checkbox',
      react: 'Checkbox',
      'react-native': 'LumenCheckbox',
      swiftui: 'LumenCheckbox'
    },
    piece: 'Checkbox'
  },
  {
    names: {
      astro: 'Alert',
      compose: 'LumenAlert',
      dioxus: 'Alert',
      elements: 'lumen-alert',
      react: 'Alert',
      'react-native': 'LumenAlert',
      swiftui: 'LumenAlert'
    },
    piece: 'Alert'
  },
  {
    names: {
      astro: 'Button',
      compose: 'LumenButton',
      dioxus: 'Button',
      elements: 'lumen-button',
      react: 'Button',
      'react-native': 'LumenButton',
      swiftui: 'LumenButton'
    },
    piece: 'Button'
  }
]
