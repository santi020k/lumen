import {
  LumenFontFamily,
  LumenFormOption,
  LumenPicker,
  LumenAlert,
  LumenAlertVariant,
  LumenBadge,
  LumenBadgeTone,
  LumenButton,
  LumenButtonIntent,
  LumenButtonTone,
  LumenCard,
  LumenCheckbox,
  LumenColorSchemePreference,
  LumenDivider,
  LumenIcon,
  LumenIconButton,
  LumenIconName,
  LumenNamedThemes,
  LumenProgress,
  LumenRadioGroup,
  LumenRadioOption,
  LumenSkeleton,
  LumenSkeletonPattern,
  LumenSpinner,
  LumenSurface,
  LumenSurfaceTone,
  LumenText,
  LumenTextField,
  LumenTextarea,
  LumenTextTone,
  LumenTextVariant,
  LumenTheme,
  LumenToggle
} from '@santi020k/lumen-arkui'
import { ArkUICatalog } from '../examples/ArkUICatalog'
import { snapshotSha256, sourceRevision, workingTreeDirty } from '../BuildEvidence'

@Entry
@Component
struct Index {
  @State fontFamily: string = LumenFontFamily.Inter
  private fontOptions: LumenFormOption[] = [
    {value:LumenFontFamily.Inter,label:'Inter'},
    {value:LumenFontFamily.Manrope,label:'Manrope'},
    {value:LumenFontFamily.BricolageGrotesque,label:'Bricolage Grotesque'},
    {value:LumenFontFamily.Montserrat,label:'Montserrat'},
    {value:LumenFontFamily.Geist,label:'Geist'},
    {value:'system',label:'System'}
  ]
  @State colorScheme: LumenColorSchemePreference = LumenColorSchemePreference.System
  @State textValue: string = 'Ada'
  @State notes: string = 'A native ArkUI example with editable text.'
  @State checked: boolean = false
  @State enabledValue: boolean = true
  @State selected: string = 'first'
  @State otherSelected: string = 'second'
  @State count: number = 0
  @State disabled: boolean = false
  @State loading: boolean = false
  @State showErrors: boolean = false
  private choices: LumenRadioOption[] = [
    { value: 'first', label: 'First option' },
    { value: 'second', label: 'Second option', description: 'A longer description that should wrap on a narrow phone.' },
    { value: 'unavailable', label: 'Unavailable option', disabled: true }
  ]
  private appearanceChoices: LumenRadioOption[] = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' }
  ]
  // LumenTheme reads namedTheme once when it appears, so each choice mounts its own theme root.
  @State themeName: string = 'default'
  private themeChoices: LumenRadioOption[] = [
    { value: 'default', label: 'Default' },
    { value: 'dots', label: 'Dots' }
  ]

  build() {
    Column() {
      if (this.themeName === 'dots') {
        LumenTheme({ colorScheme: this.colorScheme, namedTheme: LumenNamedThemes.Dots }) {
          this.page()
        }
      } else {
        LumenTheme({ colorScheme: this.colorScheme, fontFamily: this.fontFamily }) {
          this.page()
        }
      }
    }
    .width('100%')
    .height('100%')
  }

  @Builder
  page() {
    LumenSurface({ tone: LumenSurfaceTone.Canvas, fillsWidth: true }) {
      Scroll() {
        Column({ space: 16 }) {
          LumenText({ text: 'Lumen 7 for ArkUI', variant: LumenTextVariant.Title })
          LumenText({ text: 'Native component verification', tone: LumenTextTone.Muted })
          LumenBadge({ label: 'Pilot', tone: LumenBadgeTone.Warning })
          LumenRadioGroup({
            value: this.themeName,
            label: 'Theme',
            options: this.themeChoices,
            onValueChange: (value: string) => { this.themeName = value === 'dots' ? 'dots' : 'default' }
          })
          LumenRadioGroup({
            value: this.colorScheme === LumenColorSchemePreference.Dark
              ? 'dark'
              : this.colorScheme === LumenColorSchemePreference.Light ? 'light' : 'system',
            label: 'Appearance',
            options: this.appearanceChoices,
            onValueChange: (value: string) => {
              this.colorScheme = value === 'dark'
                ? LumenColorSchemePreference.Dark
                : value === 'light'
                  ? LumenColorSchemePreference.Light
                  : LumenColorSchemePreference.System
            }
          })
          LumenPicker({
            label: 'Font family',
            value: this.themeName === 'dots' ? LumenFontFamily.Geist : (this.fontFamily || 'system'),
            options: this.fontOptions,
            isDisabled: this.themeName === 'dots',
            description: this.themeName === 'dots' ? 'The Dots theme uses Geist.' : '',
            onValueChange: (value: string) => { this.fontFamily = value === 'system' ? LumenFontFamily.System : value }
          })
          LumenCard({ fillsWidth: true }) {
            Column({ space: 8 }) {
              LumenText({ text: 'Theme preview' })
              LumenText({ text: 'Default loading', variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
              LumenSkeleton({ blockWidth: 160, blockHeight: 16, label: 'Default loading preview' })
              LumenText({ text: 'Solid loading', variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
              LumenSkeleton({
                blockWidth: 160,
                blockHeight: 16,
                pattern: LumenSkeletonPattern.Solid,
                label: 'Solid loading preview'
              })
            }
            .alignItems(HorizontalAlign.Start)
          }
          LumenDivider()
          ArkUICatalog()
          LumenDivider()
          LumenToggle({
            value: this.disabled,
            label: 'Disable example controls',
            onValueChange: (value: boolean) => { this.disabled = value }
          })
          LumenToggle({
            value: this.loading,
            label: 'Show loading actions',
            onValueChange: (value: boolean) => { this.loading = value }
          })
          LumenToggle({
            value: this.showErrors,
            label: 'Show validation errors',
            onValueChange: (value: boolean) => { this.showErrors = value }
          })
          LumenDivider()
          LumenText({ text: 'Actions and icons', variant: LumenTextVariant.Title })
          LumenText({ text: 'Activations: ' + this.count })
          LumenButton({
            label: 'Add one',
            isDisabled: this.disabled,
            loading: this.loading,
            onPress: () => { this.count += 1 }
          })
          LumenButton({
            label: 'Remove one',
            intent: LumenButtonIntent.Quiet,
            tone: LumenButtonTone.Danger,
            isDisabled: this.disabled,
            loading: this.loading,
            onPress: () => { this.count -= 1 }
          })
          Row({ space: 16 }) {
            LumenIcon({ name: LumenIconName.Check, iconSize: 24, label: 'Saved' })
            LumenIcon({ name: LumenIconName.BrandDiscord, iconSize: 24, label: 'Discord' })
            LumenIconButton({
              name: LumenIconName.Plus,
              label: 'Add one with icon',
              isDisabled: this.disabled,
              loading: this.loading,
              onPress: () => { this.count += 1 }
            })
          }
          LumenCard({ fillsWidth: true, isDisabled: this.disabled, onPress: () => { this.count += 1 } }) {
            LumenText({ text: 'Activate this card to add one' })
          }
          LumenDivider()
          LumenText({ text: 'Text entry', variant: LumenTextVariant.Title })
          LumenTextField({
            value: this.textValue,
            label: 'Name',
            isDisabled: this.disabled,
            errorMessage: this.showErrors ? 'Enter your full name' : '',
            onValueChange: (value: string) => { this.textValue = value }
          })
          LumenTextarea({
            value: this.notes,
            label: 'Notes',
            description: 'Add useful context',
            isDisabled: this.disabled,
            errorMessage: this.showErrors ? 'Add more detail' : '',
            onValueChange: (value: string) => { this.notes = value }
          })
          LumenDivider()
          LumenText({ text: 'Selection', variant: LumenTextVariant.Title })
          LumenCheckbox({
            checked: this.checked,
            label: 'Accept the terms',
            description: 'Selection should remain synchronized after changing other controls.',
            isDisabled: this.disabled,
            onCheckedChange: (value: boolean) => { this.checked = value }
          })
          LumenToggle({
            value: this.enabledValue,
            label: 'Enable notifications',
            isDisabled: this.disabled,
            onValueChange: (value: boolean) => { this.enabledValue = value }
          })
          LumenRadioGroup({
            value: this.selected,
            label: 'Choose one',
            options: this.choices,
            isDisabled: this.disabled,
            onValueChange: (value: string) => { this.selected = value }
          })
          LumenRadioGroup({
            value: this.otherSelected,
            label: 'Choose one',
            options: this.choices,
            isDisabled: this.disabled,
            onValueChange: (value: string) => { this.otherSelected = value }
          })
          LumenText({ text: 'Independent selections: ' + this.selected + ' / ' + this.otherSelected })
          LumenDivider()
          LumenText({ text: 'Feedback', variant: LumenTextVariant.Title })
          LumenAlert({ title: 'Ready to verify', description: 'Change appearance and control states above.' })
          LumenAlert({ title: 'Needs attention', variant: LumenAlertVariant.Destructive, description: 'Example feedback.' })
          LumenAlert({ title: 'Check before continuing', variant: LumenAlertVariant.Warning, description: 'Warning feedback must remain readable in both appearances.' })
          LumenText({ text: 'Warning text remains readable without relying on color alone.', tone: LumenTextTone.Warning })
          LumenSkeleton({ blockWidth: 160, blockHeight: 24, label: 'Account preview' })
          LumenSpinner({ label: 'Loading account details' })
          LumenProgress({ value: 40, max: 100, label: 'Upload progress' })
          LumenText({ text: 'Source: ' + sourceRevision, variant: LumenTextVariant.Caption })
          LumenText({ text: workingTreeDirty ? 'Includes uncommitted changes' : 'Clean source checkout', variant: LumenTextVariant.Caption })
          LumenText({ text: 'Snapshot: ' + snapshotSha256, variant: LumenTextVariant.Caption })
        }
        .width('100%')
        .padding(24)
      }
      .width('100%')
      .height('100%')
    }
  }
}
