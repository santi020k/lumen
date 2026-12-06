import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenAgendaEvent, LumenAgendaGroup, LumenAgendaSegment, lumenAgendaDestination, lumenAgendaGroups, lumenAgendaMinute } from './Calendar'
import { LumenCalendarDay, lumenCalendarDayKey, lumenToday } from './DateTime'
import { lumenFormEditable } from './FormControls'
import { LumenFormStatus } from './LumenFormStatus'
import { LumenIconButton } from './LumenIconButton'

@Component
export struct LumenAgenda {
  @Prop label: string = 'Agenda'
  @Prop selectedDay: LumenCalendarDay = lumenToday()
  @Prop dayCount: number = 7
  @Prop events: LumenAgendaEvent[] = []
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop loadingLabel: string = 'Loading agenda'
  @Prop emptyLabel: string = 'No events'
  @Prop invalidLabel: string = 'Invalid agenda'
  @Prop previousLabel: string = 'Previous range'
  @Prop nextLabel: string = 'Next range'
  @Prop allDayLabel: string = 'All day'
  formatDay: (date: LumenCalendarDay) => string = lumenCalendarDayKey
  formatTime: (minute: number) => string = lumenAgendaMinute
  onSelectedDayChange: (date: LumenCalendarDay) => void = (_date: LumenCalendarDay) => {}
  onEventPress?: (event: LumenAgendaEvent, day: LumenCalendarDay) => void
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private groups(): LumenAgendaGroup[] { return lumenAgendaGroups(this.events, this.selectedDay, this.dayCount) }
  private status(): string {
    if (this.errorMessage.length > 0) return this.errorMessage
    if (this.loading) return this.loadingLabel
    return this.groups().length === 0 ? this.invalidLabel : ''
  }
  private locked(): boolean { return !lumenFormEditable(this.isDisabled, this.readOnly) || this.status().length > 0 }
  private navigate(amount: number): void {
    if (this.locked()) return
    const day = lumenAgendaDestination(this.selectedDay, amount, this.dayCount)
    if (day !== undefined) this.onSelectedDayChange(day)
  }
  private timeLabel(segment: LumenAgendaSegment): string {
    return segment.startMinute === undefined || segment.endMinute === undefined ? this.allDayLabel :
      `${this.formatTime(segment.startMinute)}–${this.formatTime(segment.endMinute)}`
  }

  @Builder
  eventContent(segment: LumenAgendaSegment) {
    Row({ space: LumenSpacing.md }) {
      Column({ space: LumenSpacing.xs }) {
        Text(segment.event.event.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize)
          .fontWeight(LumenTypography.mediumWeight).fontColor(this.lumenTheme.colors.ink)
        if ((segment.event.event.detail ?? '').length > 0) {
          Text(segment.event.event.detail ?? '').fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
            .fontColor(this.lumenTheme.colors.inkSoft)
        }
      }.alignItems(HorizontalAlign.Start).layoutWeight(1)
      Text(this.timeLabel(segment)).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
        .fontColor(this.lumenTheme.colors.inkSoft)
    }.width('100%').constraintSize({ minHeight: 44 }).padding({ top: LumenSpacing.sm, bottom: LumenSpacing.sm })
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      Row() {
        LumenIconButton({ name: LumenIconName.ChevronLeft, label: this.previousLabel,
          isDisabled: this.locked() || lumenAgendaDestination(this.selectedDay, -this.dayCount, this.dayCount) === undefined,
          onPress: () => this.navigate(-this.dayCount) })
        Text(this.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize)
          .fontWeight(LumenTypography.semiboldWeight).fontColor(this.lumenTheme.colors.ink).layoutWeight(1)
        LumenIconButton({ name: LumenIconName.ChevronRight, label: this.nextLabel,
          isDisabled: this.locked() || lumenAgendaDestination(this.selectedDay, this.dayCount, this.dayCount) === undefined,
          onPress: () => this.navigate(this.dayCount) })
      }.width('100%')
      if (this.status().length > 0) {
        LumenFormStatus({ message: this.status(), isError: !this.loading })
      } else {
        ForEach(this.groups(), (group: LumenAgendaGroup) => {
          Column({ space: LumenSpacing.xs }) {
            Text(this.formatDay(group.day)).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize)
              .fontWeight(LumenTypography.semiboldWeight).fontColor(this.lumenTheme.colors.inkSoft)
            if (group.segments.length === 0) {
              Text(this.emptyLabel).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
                .fontColor(this.lumenTheme.colors.inkSoft)
            }
            ForEach(group.segments, (segment: LumenAgendaSegment) => {
              if (this.onEventPress === undefined) {
                Column() { this.eventContent(segment) }.width('100%').accessibilityGroup(true)
              } else {
                Button({ type: ButtonType.Normal, stateEffect: true }) { this.eventContent(segment) }
                  .width('100%').backgroundColor(this.lumenTheme.colors.surface).borderRadius(LumenRadius.sm)
                  .enabled(!this.locked() && !(segment.event.event.disabled ?? false))
                  .accessibilityText(`${this.formatDay(group.day)}. ${this.timeLabel(segment)}. ${segment.event.event.label}`)
                  .onClick(() => {
                    if (!this.locked() && !(segment.event.event.disabled ?? false)) this.onEventPress?.(segment.event, group.day)
                  })
              }
            }, (segment: LumenAgendaSegment) => segment.event.event.id)
          }.width('100%').alignItems(HorizontalAlign.Start)
        }, (group: LumenAgendaGroup) => lumenCalendarDayKey(group.day))
      }
    }.width('100%').padding(LumenSpacing.lg).alignItems(HorizontalAlign.Start)
      .backgroundColor(this.lumenTheme.colors.surface).borderRadius(LumenRadius.lg).borderWidth(1).borderColor(this.lumenTheme.colors.line)
  }
}
