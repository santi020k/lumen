import {
  LumenAttachment,
  LumenAttachmentList,
  LumenAvatar,
  LumenButton,
  LumenCharacterCount,
  LumenErrorSummary,
  LumenFieldGroup,
  LumenFilterBar,
  type LumenFilterBarFilter,
  LumenFloatingBadge,
  LumenIcon,
  LumenIconButton,
  LumenInputGroup,
  LumenSearchField,
  LumenSegmentedControl,
  LumenSelectionBar,
  LumenSpeedDial,
  LumenStat,
  LumenStatGroup,
  LumenSteps,
  LumenText,
  LumenTextarea,
  LumenTextField
} from '@santi020k/lumen-react-native'
import { LumenBellIconGraphic } from '@santi020k/lumen-react-native/icons/bell'
import { LumenDownloadIconGraphic } from '@santi020k/lumen-react-native/icons/download'
import { LumenFileTextIconGraphic } from '@santi020k/lumen-react-native/icons/file-text'
import { LumenFolderIconGraphic } from '@santi020k/lumen-react-native/icons/folder'
import { LumenImageIconGraphic } from '@santi020k/lumen-react-native/icons/image'
import { LumenMailIconGraphic } from '@santi020k/lumen-react-native/icons/mail'
import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search'
import { LumenShoppingCartIconGraphic } from '@santi020k/lumen-react-native/icons/shopping-cart'
import { LumenTrashIconGraphic } from '@santi020k/lumen-react-native/icons/trash'
import { LumenUploadIconGraphic } from '@santi020k/lumen-react-native/icons/upload'
import { LumenXIconGraphic } from '@santi020k/lumen-react-native/icons/x'
import { type ComponentRef, type ReactElement, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, type TextInput, View } from 'react-native'

import { DemoAction, DemoActions, DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

type TextFieldInstance = ComponentRef<typeof TextInput>

const focusField = (field: TextFieldInstance | null): void => {
  if (!field) return

  field.focus()

  if (Platform.OS !== 'web') AccessibilityInfo.sendAccessibilityEvent(field, 'focus')
}

export const InputGroupParityExample = (): ReactElement => {
  const [site, setSite] = useState('lumen')
  const [query, setQuery] = useState('Quarterly report')
  const [amount, setAmount] = useState('12.5')

  return (
    <View testID="input-group-parity-example" style={{ gap: 16 }}>
      <LumenFieldGroup label="Website" description="Your public workspace address.">
        <LumenInputGroup
          autoCapitalize="none"
          label="Website"
          leadingText="https://"
          onValueChange={setSite}
          trailingText=".app"
          value={site}
        />
      </LumenFieldGroup>
      <LumenFieldGroup label="Search files">
        <LumenInputGroup
          label="Search files"
          leading={<LumenIcon decorative icon={LumenSearchIconGraphic} size="sm" />}
          onValueChange={setQuery}
          placeholder="Search"
          trailing={
            <LumenIconButton
              label="Clear search"
              icon={LumenXIconGraphic}
              onPress={() => {
                setQuery('')
              }}
              size="sm"
            />
          }
          value={query}
        />
      </LumenFieldGroup>
      <LumenFieldGroup label="Budget" errorMessage="Enter at least 20.">
        <LumenInputGroup label="Budget" leadingText="$" onValueChange={setAmount} trailingText="USD" value={amount} />
      </LumenFieldGroup>
      <LumenFieldGroup label="Workspace ID">
        <LumenInputGroup
          label="Workspace ID"
          leadingText="ID"
          onValueChange={() => undefined}
          readOnly
          value="ws-1042"
        />
      </LumenFieldGroup>
    </View>
  )
}

export const CharacterCountParityExample = (): ReactElement => {
  const [bio, setBio] = useState('Designer building calm, accessible tools for teams.')
  const [title, setTitle] = useState('A release note title that runs past the limit')

  return (
    <View testID="character-count-parity-example" style={{ gap: 20 }}>
      <View style={{ gap: 6 }}>
        <LumenTextarea label="Bio" onChangeText={setBio} value={bio} />
        <LumenCharacterCount max={60} text={bio} />
      </View>
      <View style={{ gap: 6 }}>
        <LumenFieldGroup label="Title">
          <LumenTextField onChangeText={setTitle} value={title} />
        </LumenFieldGroup>
        <LumenCharacterCount max={40} text={title} />
      </View>
      <View style={{ gap: 6 }}>
        <LumenFieldGroup label="Status">
          <LumenTextField editable={false} value="Out of office" />
        </LumenFieldGroup>
        <LumenCharacterCount max={80} text="Out of office" />
      </View>
    </View>
  )
}

const sampleErrors = {
  fields: [
    { message: 'Enter your email address.', name: 'email' },
    { message: 'Choose a password with at least 12 characters.', name: 'password' }
  ],
  form: ['We could not create your account.']
}

export const ErrorSummaryParityExample = (): ReactElement => {
  const [showErrors, setShowErrors] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const emailRef = useRef<TextFieldInstance>(null)
  const passwordRef = useRef<TextFieldInstance>(null)

  return (
    <View testID="error-summary-parity-example" style={{ gap: 16 }}>
      <LumenErrorSummary
        errors={showErrors ? sampleErrors : null}
        onSelectError={error => {
          focusField(error.name === 'email' ? emailRef.current : passwordRef.current)
        }}
      />
      <LumenFieldGroup label="Email" {...(showErrors ? { errorMessage: 'Enter your email address.' } : {})}>
        <LumenTextField ref={emailRef} autoCapitalize="none" onChangeText={setEmail} value={email} />
      </LumenFieldGroup>
      <LumenFieldGroup
        label="Password"
        {...(showErrors ? { errorMessage: 'Choose a password with at least 12 characters.' } : {})}
      >
        <LumenTextField ref={passwordRef} onChangeText={setPassword} secureTextEntry value={password} />
      </LumenFieldGroup>
      <DemoControls>
        <DemoCheckbox checked={showErrors} label="Show errors" onCheckedChange={setShowErrors} />
      </DemoControls>
    </View>
  )
}

const initialFilters: readonly LumenFilterBarFilter[] = [
  { id: 'status', label: 'Status', value: 'Active' },
  { id: 'owner', label: 'Owner', value: 'Me' },
  { id: 'updated', label: 'Updated', value: 'This week' }
]

export const FilterBarParityExample = (): ReactElement => {
  const [filters, setFilters] = useState(initialFilters)
  const [query, setQuery] = useState('')
  const [view, setView] = useState('all')
  const [pending, setPending] = useState(false)
  const results = 24 + (3 - filters.length) * 9

  return (
    <View testID="filter-bar-parity-example" style={{ gap: 16 }}>
      <LumenFilterBar
        filters={filters}
        onRemoveFilter={id => {
          setFilters(current => current.filter(filter => filter.id !== id))
        }}
        onReset={() => {
          setFilters([])
        }}
        pending={pending}
        resultLabel={`${String(results)} results`}
      >
        <LumenSearchField onChangeText={setQuery} prompt="Search projects" value={query} />
        <LumenSegmentedControl
          label="View"
          onValueChange={setView}
          options={[
            { label: 'All', value: 'all' },
            { label: 'Mine', value: 'mine' }
          ]}
          showLabel={false}
          value={view}
        />
      </LumenFilterBar>
      <DemoControls>
        <DemoCheckbox checked={pending} label="Pending" onCheckedChange={setPending} />
        <DemoActions>
          <DemoAction
            label="Restore filters"
            onPress={() => {
              setFilters(initialFilters)
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}

export const SelectionBarParityExample = (): ReactElement => {
  const [count, setCount] = useState(3)
  const [action, setAction] = useState('No action yet')

  return (
    <View testID="selection-bar-parity-example" style={{ gap: 16 }}>
      <LumenSelectionBar
        actions={
          <>
            <LumenButton
              intent="secondary"
              onPress={() => {
                setAction(`Archived ${String(count)}`)
              }}
              size="sm"
            >
              Archive
            </LumenButton>
            <LumenButton
              intent="outline"
              onPress={() => {
                setAction(`Deleted ${String(count)}`)
              }}
              size="sm"
              tone="danger"
            >
              Delete
            </LumenButton>
          </>
        }
        count={count}
        label={{ one: '{count} file selected', other: '{count} files selected' }}
        onClear={() => {
          setCount(0)
        }}
      />
      <DemoControls>
        <DemoActions>
          <DemoAction
            label="Select one more"
            onPress={() => {
              setCount(current => current + 1)
            }}
          />
          <DemoAction
            disabled={count === 0}
            label="Select one less"
            onPress={() => {
              setCount(current => Math.max(0, current - 1))
            }}
          />
        </DemoActions>
        <DemoReadout text={action} />
      </DemoControls>
    </View>
  )
}

export const AttachmentParityExample = (): ReactElement => {
  const [opened, setOpened] = useState('Nothing opened')

  return (
    <View testID="attachment-parity-example" style={{ gap: 12 }}>
      <LumenAttachment
        meta="PDF · 2.4 MB"
        name="Quarterly-report-2026.pdf"
        onPress={() => {
          setOpened('Opened Quarterly-report-2026.pdf')
        }}
        trailing={
          <LumenIconButton
            label="Download Quarterly-report-2026.pdf"
            icon={LumenDownloadIconGraphic}
            onPress={() => {
              setOpened('Downloaded Quarterly-report-2026.pdf')
            }}
            size="sm"
          />
        }
      />
      <LumenAttachment busy icon={LumenImageIconGraphic} meta="Uploading · 64%" name="Launch-hero.png" />
      <LumenAttachment
        icon={LumenFileTextIconGraphic}
        meta="Text · 18 KB"
        name="Meeting notes with a very long file name that truncates.txt"
        trailing={
          <LumenIconButton
            label="Remove meeting notes"
            icon={LumenTrashIconGraphic}
            onPress={() => undefined}
            size="sm"
          />
        }
      />
      <DemoControls>
        <DemoReadout text={opened} />
      </DemoControls>
    </View>
  )
}

export const AttachmentListParityExample = (): ReactElement => (
  <View testID="attachment-list-parity-example">
    <LumenAttachmentList label="Project files">
      <LumenAttachment
        meta="Figma · 8.1 MB"
        name="Design-system.fig"
        onPress={() => undefined}
        trailing={<LumenIconButton label="Download Design-system.fig" icon={LumenDownloadIconGraphic} size="sm" />}
      />
      <LumenAttachment busy icon={LumenImageIconGraphic} meta="Uploading · 32%" name="Onboarding-flow.png" />
      <LumenAttachment
        icon={LumenFileTextIconGraphic}
        meta="Text · 4 KB"
        name="Release-notes.md"
        trailing={<LumenIconButton label="Remove Release-notes.md" icon={LumenTrashIconGraphic} size="sm" />}
      />
    </LumenAttachmentList>
  </View>
)

export const FloatingBadgeParityExample = (): ReactElement => {
  const [count, setCount] = useState(3)

  return (
    <View testID="floating-badge-parity-example" style={{ gap: 20 }}>
      <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 32, paddingTop: 8 }}>
        <LumenFloatingBadge count={count}>
          <LumenIconButton
            intent="outline"
            label={`Notifications, ${String(count)} unread`}
            icon={LumenBellIconGraphic}
            onPress={() => undefined}
          />
        </LumenFloatingBadge>
        <LumenFloatingBadge count={128}>
          <LumenIconButton
            intent="outline"
            label="Messages, more than 99 unread"
            icon={LumenMailIconGraphic}
            onPress={() => undefined}
          />
        </LumenFloatingBadge>
        <LumenFloatingBadge count={7} label="7 pending reviews">
          <LumenAvatar fallback="SM" label="Santiago" />
        </LumenFloatingBadge>
        <LumenFloatingBadge count={0} showZero>
          <LumenIconButton
            intent="outline"
            label="Cart, empty"
            icon={LumenShoppingCartIconGraphic}
            onPress={() => undefined}
          />
        </LumenFloatingBadge>
      </View>
      <DemoControls>
        <DemoActions>
          <DemoAction
            label="Add notification"
            onPress={() => {
              setCount(current => current + 1)
            }}
          />
          <DemoAction
            label="Mark all read"
            onPress={() => {
              setCount(0)
            }}
          />
        </DemoActions>
      </DemoControls>
    </View>
  )
}

export const StatGroupParityExample = (): ReactElement => (
  <View testID="stat-group-parity-example" style={{ gap: 20 }}>
    <LumenStatGroup label="This month" minimumWidth={140}>
      <LumenStat label="Revenue" trend={{ direction: 'up', label: '12%', tone: 'success' }} value="$48.2k" />
      <LumenStat label="Customers" trend={{ direction: 'up', label: '4%', tone: 'success' }} value="1,284" />
    </LumenStatGroup>
    <LumenStatGroup dividers label="Support">
      <LumenStat detail="Last 7 days" label="Open tickets" value="38" />
      <LumenStat label="Median reply" trend={{ direction: 'down', label: '8 min', tone: 'success' }} value="1h 12m" />
      <LumenStat label="Satisfaction" value="96%" />
      <LumenStat label="Escalations" trend={{ direction: 'up', label: '2', tone: 'danger' }} value="5" />
    </LumenStatGroup>
  </View>
)

const setupSteps = [
  { body: 'Run the installer for your package manager.', id: 'install', title: 'Install Lumen' },
  { body: 'Wrap the app in LumenProvider and choose a theme.', id: 'provider', title: 'Add the provider' },
  { body: 'Import components from the root entry point.', id: 'build', title: 'Build your first screen' }
]

export const StepsParityExample = (): ReactElement => {
  const [rail, setRail] = useState(true)

  return (
    <View testID="steps-parity-example" style={{ gap: 24 }}>
      <LumenSteps label="Get started" layout={rail ? 'rail' : 'list'} steps={setupSteps} />
      <LumenSteps
        label="Ship it"
        renderBody={step => (
          <LumenText tone="soft">{step.id === 'review' ? 'Ask a teammate to review the change.' : step.body}</LumenText>
        )}
        start={4}
        steps={[
          { id: 'review', title: 'Request a review' },
          { body: 'Merge when checks pass.', id: 'merge', title: 'Merge and release' }
        ]}
      />
      <DemoControls>
        <DemoCheckbox checked={rail} label="Rail" onCheckedChange={setRail} />
      </DemoControls>
    </View>
  )
}

export const SpeedDialParityExample = (): ReactElement => {
  const [last, setLast] = useState('No action yet')

  return (
    <View testID="speed-dial-parity-example" style={{ gap: 16 }}>
      <View style={{ alignItems: 'flex-end', justifyContent: 'flex-end', minHeight: 260, paddingEnd: 16 }}>
        <LumenSpeedDial
          actions={[
            { icon: LumenFileTextIconGraphic, label: 'New document', value: 'document' },
            { icon: LumenFolderIconGraphic, label: 'New folder', value: 'folder' },
            { icon: LumenUploadIconGraphic, label: 'Upload file', value: 'upload' }
          ]}
          label="Create"
          onAction={value => {
            setLast(`Chose ${value}`)
          }}
        />
      </View>
      <DemoControls>
        <DemoReadout text={last} />
      </DemoControls>
    </View>
  )
}
