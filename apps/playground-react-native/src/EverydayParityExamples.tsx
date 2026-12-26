import {
  LumenAccordion,
  LumenButton,
  LumenCheckboxCard,
  LumenCheckboxGroup,
  LumenChoiceList,
  LumenDescriptions,
  LumenFieldGroup,
  LumenFieldSet,
  LumenFieldSetItem,
  type LumenFieldVariant,
  LumenFormActions,
  LumenFormAppearance,
  LumenFormSection,
  type LumenLabelPlacement,
  LumenPopover,
  LumenRadioCardGroup,
  LumenSegmentedControl,
  LumenStatusDot,
  LumenTagGroup,
  LumenText,
  LumenTextField,
  LumenToggleButton,
  LumenToggleGroup
} from '@santi020k/lumen-react-native'
import { LumenItalicIconGraphic } from '@santi020k/lumen-react-native/icons/italic'
import { LumenUnderlineIconGraphic } from '@santi020k/lumen-react-native/icons/underline'
import { createContext, type ReactElement, use, useRef, useState } from 'react'
import { type HostInstance, View } from 'react-native'

import { DemoAction, DemoActions, DemoControls } from './DemoControls'

const options = [
  { value: 'email', label: 'Email', description: 'A daily summary' },
  { value: 'push', label: 'Push', description: 'Time-sensitive updates' },
  { value: 'sms', label: 'SMS', disabled: true }
]

export const AccordionParityExample = (): ReactElement => (
  <View testID="accordion-parity-example" style={{ gap: 24 }}>
    <LumenAccordion
      defaultValue={['delivery']}
      items={[
        { value: 'delivery', title: 'Delivery', description: 'When your order arrives' },
        { value: 'returns', title: 'Returns' },
        { value: 'unavailable', title: 'Unavailable', disabled: true }
      ]}
      renderContent={item =>
        item.value === 'delivery'
          ? 'Orders arrive within three business days.'
          : 'Return an unused item within 30 days.'
      }
    />
    <LumenAccordion
      type="single"
      variant="flush"
      icon="plus"
      items={[
        { value: 'payment', title: 'Payment methods' },
        { value: 'support', title: 'Support' }
      ]}
      renderContent={() => 'Contact our team for help with your order.'}
    />
  </View>
)

export const ToggleButtonParityExample = (): ReactElement => (
  <View testID="toggle-button-parity-example" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    <LumenToggleButton label="Bold" defaultPressed />
    <LumenToggleButton label="Italic" icon={LumenItalicIconGraphic} />
    <LumenToggleButton label="Underline" icon={LumenUnderlineIconGraphic} iconOnly />
    <LumenToggleButton label="Unavailable" disabled />
  </View>
)
export const ToggleGroupParityExample = (): ReactElement => (
  <LumenToggleGroup
    testID="toggle-group-parity-example"
    label="Text formatting"
    defaultValue={['bold']}
    items={[
      { value: 'bold', label: 'Bold' },
      { value: 'italic', label: 'Italic', icon: LumenItalicIconGraphic },
      { value: 'underline', label: 'Underline', icon: LumenUnderlineIconGraphic },
      { value: 'locked', label: 'Locked', disabled: true }
    ]}
  />
)
export const CheckboxGroupParityExample = (): ReactElement => {
  const [value, setValue] = useState(['email'])
  return (
    <LumenCheckboxGroup
      testID="checkbox-group-parity-example"
      label="Notifications"
      description="Choose where to receive updates."
      options={options}
      value={value}
      onValueChange={setValue}
      required
      {...(value.length === 0 ? { errorMessage: 'Choose at least one channel.' } : {})}
    />
  )
}
export const CheckboxCardParityExample = (): ReactElement => {
  const [checked, setChecked] = useState(true)
  return (
    <View testID="checkbox-card-parity-example" style={{ gap: 12 }}>
      <LumenCheckboxCard
        label="Priority support"
        description="Get help from our team within one business day."
        checked={checked}
        onCheckedChange={setChecked}
        addon={<LumenText tone="muted">Included</LumenText>}
      />
      <LumenCheckboxCard
        label="Archived plan"
        description="No longer available"
        variant="soft"
        checked={false}
        onCheckedChange={() => undefined}
        disabled
      />
    </View>
  )
}
export const RadioCardParityExample = (): ReactElement => {
  const [value, setValue] = useState('standard')
  return (
    <LumenRadioCardGroup
      testID="radio-card-parity-example"
      label="Shipping"
      value={value}
      onValueChange={setValue}
      options={[
        { value: 'standard', label: 'Standard', description: '3–5 business days · Free' },
        { value: 'express', label: 'Express', description: '1–2 business days · $12' },
        { value: 'same-day', label: 'Same day', disabled: true }
      ]}
    />
  )
}
export const FieldSetParityExample = (): ReactElement => {
  const [street, setStreet] = useState('221B Baker Street')
  const [city, setCity] = useState('London')
  const [postcode, setPostcode] = useState('')
  return (
    <LumenFieldSet testID="field-set-parity-example" legend="Delivery address">
      <LumenFieldGroup label="Street">
        <LumenTextField accessibilityLabel="Street" value={street} onChangeText={setStreet} />
      </LumenFieldGroup>
      <LumenFieldSetItem span="half">
        <LumenFieldGroup label="City">
          <LumenTextField accessibilityLabel="City" value={city} onChangeText={setCity} />
        </LumenFieldGroup>
      </LumenFieldSetItem>
      <LumenFieldSetItem span="half">
        <LumenFieldGroup label="Postcode">
          <LumenTextField accessibilityLabel="Postcode" value={postcode} onChangeText={setPostcode} />
        </LumenFieldGroup>
      </LumenFieldSetItem>
    </LumenFieldSet>
  )
}

const fieldLooks: { label: string; value: LumenFieldVariant }[] = [
  { label: 'Outline', value: 'outline' },
  { label: 'Filled', value: 'filled' },
  { label: 'Underline', value: 'underline' },
  { label: 'Quiet', value: 'quiet' }
]
const labelPlacements: { label: string; value: LumenLabelPlacement }[] = [
  { label: 'Top', value: 'top' },
  { label: 'Inside', value: 'inside' },
  { label: 'Start', value: 'start' }
]
export const FormSectionParityExample = (): ReactElement => {
  const [look, setLook] = useState<LumenFieldVariant>('filled')
  const [placement, setPlacement] = useState<LumenLabelPlacement>('inside')
  const [email, setEmail] = useState('')
  const [street, setStreet] = useState('221B Baker Street')
  return (
    <View testID="form-section-parity-example" style={{ gap: 12 }}>
      <LumenSegmentedControl
        label="Field look"
        options={fieldLooks}
        value={look}
        onValueChange={value => {
          setLook(fieldLooks.find(option => option.value === value)?.value ?? 'outline')
        }}
      />
      <LumenSegmentedControl
        label="Label position"
        options={labelPlacements}
        value={placement}
        onValueChange={value => {
          setPlacement(labelPlacements.find(option => option.value === value)?.value ?? 'top')
        }}
      />
      <LumenFormAppearance fieldVariant={look} labelPlacement={placement}>
        <LumenFormSection title="Contact" description="We only use this for order updates.">
          <LumenFieldGroup label="Email">
            <LumenTextField accessibilityLabel="Email" value={email} onChangeText={setEmail} />
          </LumenFieldGroup>
        </LumenFormSection>
        <LumenFormSection title="Address" divider={false}>
          <LumenFieldGroup label="Street">
            <LumenTextField accessibilityLabel="Street" value={street} onChangeText={setStreet} />
          </LumenFieldGroup>
        </LumenFormSection>
      </LumenFormAppearance>
    </View>
  )
}
export const FormActionsParityExample = (): ReactElement => {
  const [status, setStatus] = useState('Unsaved changes')
  return (
    <LumenFormActions testID="form-actions-parity-example" status={status}>
      <LumenButton
        intent="quiet"
        onPress={() => {
          setStatus('')
        }}
      >
        Reset
      </LumenButton>
      <LumenButton
        onPress={() => {
          setStatus('Saved')
        }}
      >
        Save
      </LumenButton>
    </LumenFormActions>
  )
}
export const ChoiceListParityExample = (): ReactElement => {
  const [speed, setSpeed] = useState('standard')
  const [gift, setGift] = useState(false)
  const [receipt, setReceipt] = useState(true)
  return (
    <View testID="choice-list-parity-example" style={{ gap: 24 }}>
      <LumenChoiceList legend="Delivery speed">
        <LumenRadioCardGroup
          label="Delivery speed"
          value={speed}
          onValueChange={setSpeed}
          options={[
            { value: 'standard', label: 'Standard', description: 'Three to five days' },
            { value: 'express', label: 'Express', description: 'The next working day' },
            { value: 'pickup', label: 'Pickup', description: 'Not available here', disabled: true }
          ]}
        />
      </LumenChoiceList>
      <LumenChoiceList legend="Extras">
        <LumenCheckboxCard
          label="Gift wrap"
          description="Wrapped in recycled paper."
          checked={gift}
          onCheckedChange={setGift}
        />
        <LumenCheckboxCard label="Email receipt" checked={receipt} onCheckedChange={setReceipt} />
      </LumenChoiceList>
    </View>
  )
}
export const TagGroupParityExample = (): ReactElement => {
  const [tags, setTags] = useState([
    { value: 'design', label: 'Design' },
    { value: 'native', label: 'Native' },
    { value: 'release', label: 'Release', removable: false }
  ])
  return (
    <View testID="tag-group-parity-example" style={{ gap: 12 }}>
      <LumenTagGroup
        label="Topics"
        tags={tags}
        onRemove={value => {
          setTags(current => current.filter(tag => tag.value !== value))
        }}
      />
      <DemoControls>
        <DemoActions>
          <DemoAction
            label="Reset topics"
            onPress={() => {
              setTags([
                { value: 'design', label: 'Design' },
                { value: 'native', label: 'Native' },
                { value: 'release', label: 'Release', removable: false }
              ])
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}
export const DescriptionsParityExample = (): ReactElement => (
  <LumenDescriptions
    testID="descriptions-parity-example"
    label="Order details"
    columns={2}
    items={[
      { label: 'Order', value: '#1042' },
      { label: 'Status', value: 'Processing' },
      { label: 'Delivery', value: 'December 8' },
      { label: 'Payment', value: 'Visa · 4242' }
    ]}
  />
)
export const StatusDotParityExample = (): ReactElement => (
  <View testID="status-dot-parity-example" style={{ gap: 16 }}>
    {(['current', 'neutral', 'brand', 'success', 'warning', 'danger'] as const).map(tone => (
      <View key={tone} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <LumenStatusDot tone={tone} pulse={tone === 'success'} label={`${tone} status`} />
        <LumenText>{tone}</LumenText>
      </View>
    ))}
  </View>
)
const PopoverWorkspaceContext = createContext('Workspace unavailable')
const PopoverWorkspaceLabel = (): ReactElement => <LumenText tone="soft">{use(PopoverWorkspaceContext)}</LumenText>
export const PopoverParityExample = (): ReactElement => {
  const [open, setOpen] = useState(false)
  const [checked, setChecked] = useState(true)
  const initialFocusRef = useRef<HostInstance>(null)
  return (
    <PopoverWorkspaceContext value="Personal workspace">
      <View testID="popover-parity-example">
        <LumenPopover
          open={open}
          onOpenChange={setOpen}
          label="Notification preferences"
          testID="popover-panel"
          initialFocusRef={initialFocusRef}
          trigger={<LumenText>Notification preferences ↓</LumenText>}
        >
          <View style={{ gap: 12 }}>
            <LumenText variant="title">Preferences</LumenText>
            <PopoverWorkspaceLabel />
            <LumenCheckboxCard
              ref={initialFocusRef}
              label="Daily summary"
              checked={checked}
              onCheckedChange={setChecked}
            />
            <LumenButton
              onPress={() => {
                setOpen(false)
              }}
            >
              Done
            </LumenButton>
          </View>
        </LumenPopover>
      </View>
    </PopoverWorkspaceContext>
  )
}
