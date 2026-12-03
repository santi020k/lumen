import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenAgendaEvent, LumenAgendaSegment, LumenScheduleDay, LumenSchedulePlacement, lumenAgendaDestination,
  lumenAgendaMinute, lumenScheduleColumnWidth, lumenScheduleHours, lumenScheduleLayout, lumenScheduleMoveTarget } from './Calendar'
import { LumenCalendarDay, lumenCalendarDayKey, lumenToday } from './DateTime'
import { lumenFormEditable } from './FormControls'
import { LumenButton } from './LumenButton'
import { LumenFormStatus } from './LumenFormStatus'
import { LumenIconButton } from './LumenIconButton'
import { LumenButtonIntent } from './Styles'

@Component
export struct LumenSchedule {
  @Prop label: string = 'Schedule'
  @Prop selectedDay: LumenCalendarDay = lumenToday()
  @Prop dayCount: number = 7
  @Prop startHour: number = 8
  @Prop endHour: number = 18
  @Prop events: LumenAgendaEvent[] = []
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop loadingLabel: string = 'Loading schedule'
  @Prop emptyLabel: string = 'No events in this time range'
  @Prop invalidLabel: string = 'Invalid schedule'
  @Prop previousLabel: string = 'Previous range'
  @Prop nextLabel: string = 'Next range'
  @Prop previousDayLabel: string = 'Move to previous day'
  @Prop nextDayLabel: string = 'Move to next day'
  @Prop allDayLabel: string = 'All day'
  formatDay: (day: LumenCalendarDay) => string = lumenCalendarDayKey
  formatTime: (minute: number) => string = lumenAgendaMinute
  onSelectedDayChange: (day: LumenCalendarDay) => void = (_day: LumenCalendarDay) => {}
  onEventPress?: (event: LumenAgendaEvent, day: LumenCalendarDay) => void
  onEventMove?: (event: LumenAgendaEvent, targetDay: LumenCalendarDay) => void
  @State private focusedId: string = ''
  @State private focusedDay: LumenCalendarDay = lumenToday()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private days(): LumenScheduleDay[] { return lumenScheduleLayout(this.events, this.selectedDay, this.dayCount, this.startHour, this.endHour) }
  private status(): string {
    if (this.errorMessage.length > 0) return this.errorMessage
    if (this.loading) return this.loadingLabel
    return this.days().length === 0 ? this.invalidLabel : ''
  }
  private locked(): boolean { return !lumenFormEditable(this.isDisabled, this.readOnly) || this.status().length > 0 }
  private navigate(amount: number): void {
    if (this.locked()) return
    const next = lumenAgendaDestination(this.selectedDay, amount, this.dayCount)
    if (next !== undefined) this.onSelectedDayChange(next)
  }
  private allDayHeight(): number {
    const count = this.days().reduce((max: number, day: LumenScheduleDay): number => Math.max(max, day.allDay.length), 0)
    return count * (44 + LumenSpacing.xs)
  }
  private timeLabel(segment: LumenAgendaSegment): string {
    return segment.startMinute === undefined || segment.endMinute === undefined ? this.allDayLabel :
      `${this.formatTime(segment.startMinute)}–${this.formatTime(segment.endMinute)}`
  }
  private activate(segment: LumenAgendaSegment, day: LumenCalendarDay): void {
    if (this.locked() || (segment.event.event.disabled ?? false)) return
    this.focusedId = segment.event.event.id
    this.focusedDay = day
    this.onEventPress?.(segment.event, day)
  }
  private focusedEvent(): LumenAgendaEvent | undefined {
    const day = this.days().find(candidate => lumenCalendarDayKey(candidate.day) === lumenCalendarDayKey(this.focusedDay))
    if (day === undefined) return undefined
    const segments = day.allDay.concat(day.placements.map(placement => placement.segment))
    return segments.find(segment => segment.event.event.id === this.focusedId)?.event
  }
  private moveAvailable(amount: number): boolean {
    const event = this.focusedEvent()
    const target = event === undefined ? undefined : lumenScheduleMoveTarget(event, amount)
    if (this.locked() || event === undefined || target === undefined || this.onEventMove === undefined || (event.event.disabled ?? false)) return false
    return true
  }
  private move(amount: number): void {
    if (!this.moveAvailable(amount)) return
    const event = this.focusedEvent()
    const target = event === undefined ? undefined : lumenScheduleMoveTarget(event, amount)
    if (event !== undefined && target !== undefined) this.onEventMove?.(event, target)
  }

  @Builder
  eventContent(segment: LumenAgendaSegment) {
    Column({ space: 2 }) {
      Text(segment.event.event.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
        .fontWeight(LumenTypography.mediumWeight).fontColor(this.lumenTheme.colors.ink).maxLines(2).textOverflow({ overflow: TextOverflow.Ellipsis })
      Text(this.timeLabel(segment)).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
        .fontColor(this.lumenTheme.colors.inkSoft).maxLines(1).textOverflow({ overflow: TextOverflow.Ellipsis })
    }.width('100%').height('100%').alignItems(HorizontalAlign.Start).padding(LumenSpacing.xs)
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
        if (this.days().every(day => day.allDay.length === 0 && day.placements.length === 0)) {
          LumenFormStatus({ message: this.emptyLabel })
        }
        Scroll() {
          Row({ space: LumenSpacing.sm }) {
            ForEach(this.days(), (day: LumenScheduleDay) => {
              Column({ space: LumenSpacing.xs }) {
                Text(this.formatDay(day.day)).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize)
                  .fontColor(this.lumenTheme.colors.inkSoft)
                Column({ space: LumenSpacing.xs }) {
                ForEach(day.allDay, (segment: LumenAgendaSegment) => {
                  LumenButton({ label: `${this.allDayLabel}. ${segment.event.event.label}`, intent: LumenButtonIntent.Secondary,
                    isDisabled: this.locked() || (segment.event.event.disabled ?? false), onPress: () => this.activate(segment, day.day) })
                }, (segment: LumenAgendaSegment) => segment.event.event.id)
                }.width('100%').height(this.allDayHeight()).alignItems(HorizontalAlign.Start)
                Stack({ alignContent: Alignment.TopStart }) {
                  ForEach(lumenScheduleHours(this.startHour, this.endHour), (hour: number) => {
                    Text(this.formatTime(hour * 60)).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
                      .fontColor(this.lumenTheme.colors.inkMuted).height(20).width('100%')
                      .border({ width: { top: 1 }, color: this.lumenTheme.colors.line })
                      .position({ x: 0, y: (hour - this.startHour) * 60 })
                  }, (hour: number) => String(hour))
                  ForEach(day.placements, (placement: LumenSchedulePlacement) => {
                    Button({ type: ButtonType.Normal, stateEffect: true }) { this.eventContent(placement.segment) }
                      .width((lumenScheduleColumnWidth(day) - 48) / placement.laneCount)
                      .height(placement.height)
                      .position({ x: 48 + (lumenScheduleColumnWidth(day) - 48) * placement.lane / placement.laneCount, y: placement.top })
                      .backgroundColor(this.lumenTheme.colors.brandSoft).borderRadius(LumenRadius.sm)
                      .border({ width: { left: 3 }, color: this.lumenTheme.colors.brand })
                      .enabled(!this.locked() && !(placement.segment.event.event.disabled ?? false))
                      .accessibilityText(`${this.formatDay(day.day)}. ${this.timeLabel(placement.segment)}. ${placement.segment.event.event.label}`)
                      .onClick(() => this.activate(placement.segment, day.day))
                      .onFocus(() => {
                        this.focusedId = placement.segment.event.event.id
                        this.focusedDay = day.day
                      })
                  }, (placement: LumenSchedulePlacement) => placement.segment.event.event.id)
                }.width(lumenScheduleColumnWidth(day)).height((this.endHour - this.startHour) * 60 + 20)
              }.width(lumenScheduleColumnWidth(day)).alignItems(HorizontalAlign.Start)
            }, (day: LumenScheduleDay) => lumenCalendarDayKey(day.day))
          }.alignItems(VerticalAlign.Top)
        }.scrollable(ScrollDirection.Horizontal).width('100%')
        if (this.onEventMove !== undefined && this.focusedEvent() !== undefined) {
          Row({ space: LumenSpacing.sm }) {
            LumenButton({ label: this.previousDayLabel, intent: LumenButtonIntent.Quiet,
              isDisabled: !this.moveAvailable(-1), onPress: () => this.move(-1) })
            LumenButton({ label: this.nextDayLabel, intent: LumenButtonIntent.Quiet,
              isDisabled: !this.moveAvailable(1), onPress: () => this.move(1) })
          }
        }
      }
    }.width('100%').padding(LumenSpacing.lg).alignItems(HorizontalAlign.Start)
      .backgroundColor(this.lumenTheme.colors.surface).borderRadius(LumenRadius.lg).borderWidth(1).borderColor(this.lumenTheme.colors.line)
  }
}
