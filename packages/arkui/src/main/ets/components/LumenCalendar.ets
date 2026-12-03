import { KeyCode } from '@kit.InputKit'
import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenCalendarCell, LumenCalendarEvent, LumenCalendarMove, lumenCalendarKeyboardDestination, lumenCalendarDestination, lumenCalendarEventsForDay,
  lumenCalendarEventsValid, lumenCalendarGrid } from './Calendar'
import { LumenCalendarDay, lumenCalendarDayKey, lumenDateBoundsValid, lumenDateInBounds, lumenToday } from './DateTime'
import { lumenFormEditable } from './FormControls'
import { LumenFormStatus } from './LumenFormStatus'
import { LumenIconButton } from './LumenIconButton'
import { createLumenRadioGroupFallback } from './Selection'
import { lumenDisabledOpacity } from './Styles'

@Component
export struct LumenCalendar {
  @Prop label: string = 'Calendar'
  @Prop visibleMonth: LumenCalendarDay = lumenToday()
  @Prop selectedDay: LumenCalendarDay | undefined = undefined
  @Prop today: LumenCalendarDay | undefined = undefined
  @Prop min: LumenCalendarDay | undefined = undefined
  @Prop max: LumenCalendarDay | undefined = undefined
  @Prop events: LumenCalendarEvent[] = []
  @Prop firstWeekday: number = 1
  @Prop weekdayLabels: string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  @Prop previousMonthLabel: string = 'Previous month'
  @Prop nextMonthLabel: string = 'Next month'
  @Prop todayLabel: string = 'Today'
  @Prop loading: boolean = false
  @Prop empty: boolean = false
  @Prop errorMessage: string = ''
  @Prop loadingLabel: string = 'Loading calendar'
  @Prop emptyLabel: string = 'No dates available'
  @Prop invalidLabel: string = 'Invalid calendar'
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  formatDay: (value: LumenCalendarDay) => string = lumenCalendarDayKey
  formatMonth: (value: LumenCalendarDay) => string = (value: LumenCalendarDay) => `${value.year}-${String(value.month).padStart(2, '0')}`
  onVisibleMonthChange: (value: LumenCalendarDay) => void = (_value: LumenCalendarDay) => {}
  onSelectedDayChange: (value: LumenCalendarDay) => void = (_value: LumenCalendarDay) => {}
  private readonly group: string = createLumenRadioGroupFallback()
  private pendingFocus: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private status(): string {
    if (this.errorMessage.length > 0) return this.errorMessage
    if (this.loading) return this.loadingLabel
    if (lumenCalendarGrid(this.visibleMonth, this.firstWeekday).length === 0 || this.weekdayLabels.length !== 7 ||
      !lumenDateBoundsValid(this.min, this.max) || !lumenCalendarEventsValid(this.events)) return this.invalidLabel
    return this.empty ? this.emptyLabel : ''
  }

  private available(date: LumenCalendarDay): boolean {
    return this.status().length === 0 && lumenFormEditable(this.isDisabled, this.readOnly) && lumenDateInBounds(date, this.min, this.max)
  }

  private selected(date: LumenCalendarDay): boolean {
    return this.selectedDay !== undefined && lumenCalendarDayKey(date) === lumenCalendarDayKey(this.selectedDay)
  }

  private isToday(date: LumenCalendarDay): boolean {
    return this.today !== undefined && lumenCalendarDayKey(date) === lumenCalendarDayKey(this.today)
  }

  private describeDay(date: LumenCalendarDay): string {
    const events = lumenCalendarEventsForDay(this.events, date).map(event => event.label).join(', ')
    return `${this.isToday(date) ? this.todayLabel : ''}${events.length > 0 ? `. ${events}` : ''}`
  }

  private navigate(amount: number): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly) || this.status().length > 0) return
    const next = lumenCalendarDestination(this.visibleMonth, amount, this.min, this.max)
    if (next !== undefined) this.onVisibleMonthChange(next)
  }

  private choose(date: LumenCalendarDay): void {
    if (!this.available(date) || this.selected(date)) return
    if (date.month !== this.visibleMonth.month || date.year !== this.visibleMonth.year) {
      this.onVisibleMonthChange({ year: date.year, month: date.month, day: 1 })
    }
    this.onSelectedDayChange(date)
  }

  private focusDay(date: LumenCalendarDay): void {
    try {
      this.getUIContext().getFocusController().requestFocus(`${this.group}-${lumenCalendarDayKey(date)}`)
    } catch {
      // A newly requested month is focused when its target cell appears.
    }
  }

  private keyboard(date: LumenCalendarDay, event: KeyEvent): void {
    if (event.type !== KeyType.Down || !this.available(date)) return
    let move: LumenCalendarMove | undefined
    switch (event.keyCode) {
      case KeyCode.KEYCODE_DPAD_LEFT: move = LumenCalendarMove.PreviousDay; break
      case KeyCode.KEYCODE_DPAD_RIGHT: move = LumenCalendarMove.NextDay; break
      case KeyCode.KEYCODE_DPAD_UP: move = LumenCalendarMove.PreviousWeek; break
      case KeyCode.KEYCODE_DPAD_DOWN: move = LumenCalendarMove.NextWeek; break
      case KeyCode.KEYCODE_MOVE_HOME: move = LumenCalendarMove.WeekStart; break
      case KeyCode.KEYCODE_MOVE_END: move = LumenCalendarMove.WeekEnd; break
      case KeyCode.KEYCODE_PAGE_UP: move = LumenCalendarMove.PreviousMonth; break
      case KeyCode.KEYCODE_PAGE_DOWN: move = LumenCalendarMove.NextMonth; break
    }
    if (move === undefined) return
    event.stopPropagation()
    const target = lumenCalendarKeyboardDestination(date, move, this.firstWeekday, this.min, this.max)
    if (target === undefined) return
    this.pendingFocus = lumenCalendarDayKey(target)
    this.choose(target)
    this.focusDay(target)
  }

  @Builder
  dayCell(date: LumenCalendarDay) {
    Stack() {
      Radio({ value: lumenCalendarDayKey(date), group: this.group })
        .id(`${this.group}-${lumenCalendarDayKey(date)}`)
        .checked(this.selected(date))
        .radioStyle({ checkedBackgroundColor: Color.Transparent, uncheckedBorderColor: Color.Transparent, indicatorColor: Color.Transparent })
        .width(44)
        .height(44)
        .margin(0)
        .borderRadius(LumenRadius.sm)
        .backgroundColor(this.selected(date) ? this.lumenTheme.colors.brandSolid : Color.Transparent)
        .enabled(this.available(date))
        .accessibilityText(this.formatDay(date))
        .accessibilityDescription(this.describeDay(date))
        .onFocus(() => {
          if (this.pendingFocus === lumenCalendarDayKey(date)) this.pendingFocus = ''
        })
        .onKeyEvent((event: KeyEvent) => this.keyboard(date, event))
        .onAppear(() => { if (this.pendingFocus === lumenCalendarDayKey(date)) this.focusDay(date) })
        .onChange((checked: boolean) => { if (checked) this.choose(date) })
      Column({ space: 2 }) {
        Text(String(date.day))
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontWeight(this.selected(date) || this.isToday(date) ? LumenTypography.semiboldWeight : LumenTypography.regularWeight)
          .fontColor(this.selected(date) ? this.lumenTheme.colors.onBrand :
            (date.month === this.visibleMonth.month ? this.lumenTheme.colors.ink : this.lumenTheme.colors.inkMuted))
        if (this.isToday(date) || lumenCalendarEventsForDay(this.events, date).length > 0) {
          Circle().width(4).height(4)
            .fill(this.selected(date) ? this.lumenTheme.colors.onBrand : this.lumenTheme.colors.brand)
        }
      }
      .hitTestBehavior(HitTestMode.None)
      .accessibilityLevel('no-hide-descendants')
    }
    .width(44)
    .height(44)
    .opacity(this.isDisabled || !lumenDateInBounds(date, this.min, this.max) ? lumenDisabledOpacity : 1)
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      Text(this.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize)
        .fontWeight(LumenTypography.semiboldWeight).fontColor(this.lumenTheme.colors.ink)
      Row() {
        LumenIconButton({ name: LumenIconName.ChevronLeft, label: this.previousMonthLabel,
          isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly) || this.status().length > 0 ||
            lumenCalendarDestination(this.visibleMonth, -1, this.min, this.max) === undefined, onPress: () => this.navigate(-1) })
        Text(this.formatMonth(this.visibleMonth)).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize)
          .fontColor(this.lumenTheme.colors.ink).textAlign(TextAlign.Center).layoutWeight(1)
        LumenIconButton({ name: LumenIconName.ChevronRight, label: this.nextMonthLabel,
          isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly) || this.status().length > 0 ||
            lumenCalendarDestination(this.visibleMonth, 1, this.min, this.max) === undefined, onPress: () => this.navigate(1) })
      }.width('100%')
      if (this.status().length > 0) {
        LumenFormStatus({ message: this.status(), isError: this.errorMessage.length > 0 || this.status() === this.invalidLabel })
      } else {
        Scroll() {
          Column() {
            Row() {
              ForEach([0, 1, 2, 3, 4, 5, 6], (offset: number) => {
                Text(this.weekdayLabels[(this.firstWeekday + offset) % 7] ?? '')
                  .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
                  .fontColor(this.lumenTheme.colors.inkSoft).textAlign(TextAlign.Center).layoutWeight(1).height(32)
              }, (offset: number) => String(offset))
            }.width('100%')
            Grid() {
              ForEach(lumenCalendarGrid(this.visibleMonth, this.firstWeekday), (cell: LumenCalendarCell) => {
                GridItem() {
                  if (cell.date !== undefined) {
                    this.dayCell(cell.date)
                  }
                }
              }, (cell: LumenCalendarCell) => cell.date === undefined ? `empty-${cell.index}` : lumenCalendarDayKey(cell.date))
            }
            .columnsTemplate('1fr 1fr 1fr 1fr 1fr 1fr 1fr')
            .rowsTemplate('1fr 1fr 1fr 1fr 1fr 1fr')
            .width('100%')
            .height(264)
          }.width('100%').constraintSize({ minWidth: 308 })
        }.scrollable(ScrollDirection.Horizontal).width('100%')
      }
    }
    .width('100%').padding(LumenSpacing.lg).alignItems(HorizontalAlign.Start)
    .backgroundColor(this.lumenTheme.colors.surface).borderRadius(LumenRadius.lg)
    .borderWidth(1).borderColor(this.lumenTheme.colors.line)
  }
}
