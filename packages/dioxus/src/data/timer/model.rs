//! Pure Timer model: a dependency-free port of `packages/core/src/timer.ts`.
//!
//! It parses the instant a timer counts to or from, splits the remaining or elapsed time into
//! display units, and computes the visible text, the `<time datetime>` duration, and the
//! live-region announcements for one moment. Ticking and rendering belong to the component.
//!
//! Text is always English. The JavaScript model formats with `Intl` and an optional locale; this
//! port reproduces its `en` output, so every other locale falls back to English.

// cspell:words feff trunc

/// Display units a timer can show, largest first.
pub const TIMER_UNITS: [TimerUnit; 4] = [
    TimerUnit::Days,
    TimerUnit::Hours,
    TimerUnit::Minutes,
    TimerUnit::Seconds,
];

/// Text shown, and announced, when the timer has no valid instant to count from or to.
pub const TIMER_PLACEHOLDER: &str = "--:--";

/// Default completion announcement for [`TimerAnnounce::Minute`] and [`TimerAnnounce::Complete`].
pub const TIMER_DEFAULT_COMPLETE_LABEL: &str = "Timer complete";

/// ECMAScript `Date` range: ±100,000,000 days from the epoch.
const MAX_EPOCH_MS: i64 = 8_640_000_000_000_000;
const MAX_EPOCH_MS_FLOAT: f64 = 8.64e15;
const MAX_INSTANT_LENGTH: usize = 40;
const MAX_EPOCH_DIGITS: usize = 16;
const MAX_FRACTION_DIGITS: usize = 9;
/// Only the first 200 UTF-16 code units of a unit list are read, like the JavaScript model.
const MAX_UNIT_LIST_LENGTH: usize = 200;
const MS_PER_DAY: i64 = 86_400_000;

/// Whether a timer counts down to an instant or up from one.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum TimerMode {
    /// Counts down to a target instant.
    #[default]
    Countdown,
    /// Counts up from a start instant.
    Elapsed,
}

impl TimerMode {
    /// The attribute value the other Lumen adapters use.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Countdown => "countdown",
            Self::Elapsed => "elapsed",
        }
    }
}

/// How the visible value is written.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum TimerFormat {
    /// `01:02:03`.
    #[default]
    Clock,
    /// `1h 2m 3s`.
    Units,
}

impl TimerFormat {
    /// The attribute value the other Lumen adapters use.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Clock => "clock",
            Self::Units => "units",
        }
    }
}

/// Live-region policy.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum TimerAnnounce {
    /// Never announces.
    #[default]
    Off,
    /// Announces when the displayed minute changes, at most once per minute, and at completion.
    Minute,
    /// Announces only the completion label.
    Complete,
}

impl TimerAnnounce {
    /// The attribute value the other Lumen adapters use.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Off => "off",
            Self::Minute => "minute",
            Self::Complete => "complete",
        }
    }
}

/// What a timer shows at one moment.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum TimerState {
    /// Counting.
    Running,
    /// A countdown that reached zero.
    Complete,
    /// No valid instant, so the placeholder is shown.
    Invalid,
}

impl TimerState {
    /// The `data-state` value the other Lumen adapters use.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Running => "running",
            Self::Complete => "complete",
            Self::Invalid => "invalid",
        }
    }
}

/// A unit a timer can display.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum TimerUnit {
    /// Days.
    Days,
    /// Hours.
    Hours,
    /// Minutes.
    Minutes,
    /// Seconds.
    Seconds,
}

impl TimerUnit {
    /// The unit name the other Lumen adapters use, such as `hours`.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Days => "days",
            Self::Hours => "hours",
            Self::Minutes => "minutes",
            Self::Seconds => "seconds",
        }
    }

    fn from_name(name: &str) -> Option<Self> {
        TIMER_UNITS.into_iter().find(|unit| unit.as_str() == name)
    }

    const fn seconds(self) -> u64 {
        match self {
            Self::Days => 86_400,
            Self::Hours => 3600,
            Self::Minutes => 60,
            Self::Seconds => 1,
        }
    }

    const fn iso_designator(self) -> char {
        match self {
            Self::Days => 'D',
            Self::Hours => 'H',
            Self::Minutes => 'M',
            Self::Seconds => 'S',
        }
    }

    /// `Intl` narrow unit suffix in English.
    const fn narrow_suffix(self) -> &'static str {
        match self {
            Self::Days => "d",
            Self::Hours => "h",
            Self::Minutes => "m",
            Self::Seconds => "s",
        }
    }

    /// `Intl` long unit name in English.
    const fn long_name(self, plural: bool) -> &'static str {
        match (self, plural) {
            (Self::Days, false) => "day",
            (Self::Days, true) => "days",
            (Self::Hours, false) => "hour",
            (Self::Hours, true) => "hours",
            (Self::Minutes, false) => "minute",
            (Self::Minutes, true) => "minutes",
            (Self::Seconds, false) => "second",
            (Self::Seconds, true) => "seconds",
        }
    }
}

/// A duration split into display units. Units that are not shown stay zero.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
pub struct TimerParts {
    /// Whole days.
    pub days: u64,
    /// Whole hours.
    pub hours: u64,
    /// Whole minutes.
    pub minutes: u64,
    /// Whole seconds.
    pub seconds: u64,
}

impl TimerParts {
    const fn value(&self, unit: TimerUnit) -> u64 {
        match unit {
            TimerUnit::Days => self.days,
            TimerUnit::Hours => self.hours,
            TimerUnit::Minutes => self.minutes,
            TimerUnit::Seconds => self.seconds,
        }
    }

    const fn set(&mut self, unit: TimerUnit, value: u64) {
        match unit {
            TimerUnit::Days => self.days = value,
            TimerUnit::Hours => self.hours = value,
            TimerUnit::Minutes => self.minutes = value,
            TimerUnit::Seconds => self.seconds = value,
        }
    }
}

/// A complete, normalized timer configuration.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct TimerConfig {
    /// Live-region policy.
    pub announce: TimerAnnounce,
    /// Completion announcement, never blank.
    pub complete_label: String,
    /// Display format.
    pub format: TimerFormat,
    /// Epoch milliseconds to count to or from, or `None` when the input was invalid.
    pub instant: Option<i64>,
    /// Countdown or elapsed time.
    pub mode: TimerMode,
    /// Displayed units, largest first, never empty.
    pub units: Vec<TimerUnit>,
}

impl Default for TimerConfig {
    fn default() -> Self {
        resolve_timer_config(
            TimerMode::default(),
            TimerFormat::default(),
            TimerAnnounce::default(),
            None,
            None,
            &[],
        )
    }
}

/// Everything a timer renders for one moment.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct TimerSnapshot {
    /// ISO 8601 duration for `<time datetime>`; `None` when invalid.
    pub date_time: Option<String>,
    /// Countdown minutes rounded up, elapsed minutes rounded down; drives minute announcements.
    pub minute: u64,
    /// Whole seconds shown.
    pub seconds: u64,
    /// Minute-precision spoken text for the live region.
    pub spoken_minute: String,
    /// Running, complete, or invalid.
    pub state: TimerState,
    /// Visible text.
    pub text: String,
}

/// Whitespace as JavaScript's `String.prototype.trim` sees it: Unicode `White_Space` without
/// U+0085, plus U+FEFF.
fn is_js_whitespace(character: char) -> bool {
    (character.is_whitespace() && character != '\u{85}') || character == '\u{feff}'
}

fn trim_js(value: &str) -> &str {
    value.trim_matches(is_js_whitespace)
}

fn within_epoch_range(time: i64) -> bool {
    (-MAX_EPOCH_MS..=MAX_EPOCH_MS).contains(&time)
}

/// Integer epoch milliseconds: an optional `-` and 1 to 16 ASCII digits.
fn parse_epoch(bytes: &[u8]) -> Option<i64> {
    let (negative, digits) = bytes
        .strip_prefix(b"-")
        .map_or((false, bytes), |rest| (true, rest));

    if digits.is_empty()
        || digits.len() > MAX_EPOCH_DIGITS
        || !digits.iter().all(u8::is_ascii_digit)
    {
        return None;
    }

    let magnitude = digits
        .iter()
        .fold(0_i64, |total, digit| total * 10 + i64::from(digit - b'0'));

    Some(if negative { -magnitude } else { magnitude })
}

/// A forward-only reader over ASCII bytes. Every method advances at most once per byte, so a scan
/// stays linear for any input length.
struct IsoScanner<'a> {
    bytes: &'a [u8],
    position: usize,
}

impl IsoScanner<'_> {
    fn eat(&mut self, expected: u8) -> bool {
        if self.bytes.get(self.position) == Some(&expected) {
            self.position += 1;

            true
        } else {
            false
        }
    }

    /// Reads exactly `width` ASCII digits.
    fn number(&mut self, width: usize) -> Option<i64> {
        let digits = self.bytes.get(self.position..self.position + width)?;

        if !digits.iter().all(u8::is_ascii_digit) {
            return None;
        }

        self.position += width;

        Some(
            digits
                .iter()
                .fold(0, |total, digit| total * 10 + i64::from(digit - b'0')),
        )
    }

    /// Reads 1 to 9 fraction digits. Returns the milliseconds, truncated like V8, and whether any
    /// digit was nonzero.
    fn fraction(&mut self) -> Option<(i64, bool)> {
        let mut count = 0;
        let mut millis = 0;
        let mut nonzero = false;

        while let Some(&byte) = self.bytes.get(self.position)
            && byte.is_ascii_digit()
        {
            if count == MAX_FRACTION_DIGITS {
                return None;
            }

            let digit = i64::from(byte - b'0');

            if count < 3 {
                millis = millis * 10 + digit;
            }

            nonzero |= digit != 0;
            count += 1;
            self.position += 1;
        }

        if count == 0 {
            return None;
        }

        for _ in count..3 {
            millis *= 10;
        }

        Some((millis, nonzero))
    }

    fn done(&self) -> bool {
        self.position == self.bytes.len()
    }
}

const fn is_leap_year(year: i64) -> bool {
    year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)
}

const fn days_in_month(year: i64, month: i64) -> i64 {
    match month {
        2 if is_leap_year(year) => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    }
}

/// Days from 1970-01-01 to a proleptic Gregorian date, valid for any year.
const fn days_from_civil(year: i64, month: i64, day: i64) -> i64 {
    let year = if month <= 2 { year - 1 } else { year };
    let era = year.div_euclid(400);
    let year_of_era = year - era * 400;
    let month_from_march = (month + 9) % 12;
    let day_of_year = (153 * month_from_march + 2) / 5 + day - 1;
    let day_of_era = year_of_era * 365 + year_of_era / 4 - year_of_era / 100 + day_of_year;

    era * 146_097 + day_of_era - 719_468
}

/// `YYYY-MM-DD` (UTC midnight) or `YYYY-MM-DDTHH:MM[:SS[.fraction]](Z|±HH:MM)`, case-sensitive.
fn parse_iso_instant(bytes: &[u8]) -> Option<i64> {
    let mut scanner = IsoScanner { bytes, position: 0 };
    let year = scanner.number(4)?;

    if !scanner.eat(b'-') {
        return None;
    }

    let month = scanner.number(2)?;

    if !scanner.eat(b'-') {
        return None;
    }

    let day = scanner.number(2)?;

    // Strict per-month days, like JavaScriptCore and the ECMAScript format. V8 rolls 02-30 into March.
    if !(1..=12).contains(&month) || !(1..=days_in_month(year, month)).contains(&day) {
        return None;
    }

    let midnight = days_from_civil(year, month, day) * MS_PER_DAY;

    if scanner.done() {
        return Some(midnight);
    }

    if !scanner.eat(b'T') {
        return None;
    }

    let hour = scanner.number(2)?;

    if !scanner.eat(b':') {
        return None;
    }

    let minute = scanner.number(2)?;
    let mut second = 0;
    let mut millis = 0;
    let mut fraction_nonzero = false;

    if scanner.eat(b':') {
        second = scanner.number(2)?;

        if scanner.eat(b'.') {
            (millis, fraction_nonzero) = scanner.fraction()?;
        }
    }

    let offset_minutes = if scanner.eat(b'Z') {
        0
    } else {
        let sign = if scanner.eat(b'+') {
            1
        } else if scanner.eat(b'-') {
            -1
        } else {
            return None;
        };

        let hours = scanner.number(2)?;

        if !scanner.eat(b':') {
            return None;
        }

        let minutes = scanner.number(2)?;

        if hours > 23 || minutes > 59 {
            return None;
        }

        sign * (hours * 60 + minutes)
    };

    if !scanner.done() || minute > 59 || second > 59 {
        return None;
    }

    // Like V8, 24:00 is the next midnight, but only when every later field is zero.
    if hour > 24 || (hour == 24 && (minute > 0 || second > 0 || fraction_nonzero)) {
        return None;
    }

    let time = ((hour * 60 + minute) * 60 + second) * 1000 + millis;

    Some(midnight + time - offset_minutes * 60_000)
}

/// Parses a timer instant into epoch milliseconds.
///
/// Accepts integer epoch milliseconds (an optional `-` and 1 to 16 digits), an ISO 8601 calendar
/// date such as `2026-12-01` (read as UTC midnight), or an ISO 8601 date-time with an explicit `Z`
/// or `±HH:MM` offset. Offset-less date-times are rejected because they resolve to different
/// instants on a server and in each visitor's time zone. Surrounding whitespace is ignored; input
/// longer than 40 characters and instants outside the ECMAScript `Date` range return `None`.
pub fn parse_timer_instant(value: &str) -> Option<i64> {
    let text = trim_js(value);

    // Any non-ASCII text fails both formats, so a byte length check matches the UTF-16 one.
    if text.is_empty() || text.len() > MAX_INSTANT_LENGTH {
        return None;
    }

    let bytes = text.as_bytes();
    let time = parse_epoch(bytes).or_else(|| parse_iso_instant(bytes))?;

    within_epoch_range(time).then_some(time)
}

/// Converts numeric epoch milliseconds into a timer instant.
///
/// Returns `None` for non-finite values and values outside the ECMAScript `Date` range. A
/// fractional value truncates toward zero, as `new Date(value)` does.
pub fn timer_instant_from_millis(value: f64) -> Option<i64> {
    if !value.is_finite() || value.abs() > MAX_EPOCH_MS_FLOAT {
        return None;
    }

    // Within this range the integral value prints exactly, which avoids a lossy float cast.
    parse_epoch(format!("{:.0}", value.trunc()).as_bytes())
}

fn units_from_flags(mode: TimerMode, requested: [bool; 4]) -> Vec<TimerUnit> {
    let units: Vec<TimerUnit> = TIMER_UNITS
        .into_iter()
        .zip(requested)
        .filter_map(|(unit, wanted)| wanted.then_some(unit))
        .collect();

    if !units.is_empty() {
        return units;
    }

    match mode {
        TimerMode::Countdown => TIMER_UNITS.to_vec(),
        TimerMode::Elapsed => vec![TimerUnit::Hours, TimerUnit::Minutes, TimerUnit::Seconds],
    }
}

fn unit_flag(requested: &mut [bool; 4], unit: TimerUnit) {
    if let Some(index) = TIMER_UNITS.iter().position(|candidate| *candidate == unit) {
        requested[index] = true;
    }
}

/// Resolves the displayed units, largest first and without duplicates.
///
/// An empty list falls back to days, hours, minutes, and seconds for a countdown, and to hours,
/// minutes, and seconds for elapsed time.
pub fn resolve_timer_units(mode: TimerMode, units: &[TimerUnit]) -> Vec<TimerUnit> {
    let mut requested = [false; 4];

    for unit in units {
        unit_flag(&mut requested, *unit);
    }

    units_from_flags(mode, requested)
}

/// Resolves units from a comma or whitespace separated list, such as `"hours, minutes"`.
///
/// Only the first 200 UTF-16 code units are read. Unknown names are ignored, and an empty result
/// falls back like [`resolve_timer_units`].
pub fn resolve_timer_units_list(mode: TimerMode, value: &str) -> Vec<TimerUnit> {
    let mut requested = [false; 4];
    let mut item = String::new();
    let mut budget = MAX_UNIT_LIST_LENGTH;

    let mut flush = |item: &mut String| {
        if let Some(unit) = TimerUnit::from_name(item) {
            unit_flag(&mut requested, unit);
        }

        item.clear();
    };

    // Linear scan: commas and whitespace both separate items.
    for character in value.chars() {
        let width = character.len_utf16();

        if width > budget {
            // JavaScript's slice keeps a lone high surrogate here, which spoils the current item.
            if budget > 0 {
                item.push(character);
            }

            break;
        }

        budget -= width;

        if character == ',' || is_js_whitespace(character) {
            flush(&mut item);
        } else {
            item.push(character);
        }
    }

    flush(&mut item);

    units_from_flags(mode, requested)
}

/// Whole seconds to display.
///
/// A countdown rounds up, so it shows `1` until the instant it completes; elapsed time rounds down.
/// Both clamp at zero. The math uses absolute epoch milliseconds, so time zones and
/// daylight-saving transitions cannot change the result.
pub fn timer_seconds(mode: TimerMode, instant: i64, now: i64) -> u64 {
    let difference = match mode {
        TimerMode::Countdown => i128::from(instant) - i128::from(now),
        TimerMode::Elapsed => i128::from(now) - i128::from(instant),
    };

    let Ok(difference) = u128::try_from(difference) else {
        return 0;
    };

    let seconds = match mode {
        TimerMode::Countdown => difference.div_ceil(1000),
        TimerMode::Elapsed => difference / 1000,
    };

    u64::try_from(seconds).unwrap_or(u64::MAX)
}

/// Milliseconds, from 1 to 1000, until the displayed second next changes.
///
/// Countdown and elapsed values both change when `now - instant` crosses a whole second, so ticks
/// stay aligned to that boundary without drift.
pub fn timer_tick_delay(instant: i64, now: i64) -> u64 {
    let remainder = (i128::from(now) - i128::from(instant)).rem_euclid(1000);

    u64::try_from(1000 - remainder).unwrap_or(1000)
}

/// Splits whole seconds into the requested units.
///
/// The largest requested unit absorbs any larger amount (36 hours stay 36 hours when days are not
/// shown); the smallest requested unit truncates the rest.
pub fn split_timer_duration(total_seconds: u64, units: &[TimerUnit]) -> TimerParts {
    let mut parts = TimerParts::default();
    let mut remaining = total_seconds;

    for unit in TIMER_UNITS {
        if !units.contains(&unit) {
            continue;
        }

        let amount = remaining / unit.seconds();

        parts.set(unit, amount);
        remaining -= amount * unit.seconds();
    }

    parts
}

/// Machine-readable ISO 8601 duration for `<time datetime>`, such as `PT1H2M3S` or `P2DT4H`.
pub fn format_timer_iso_duration(parts: TimerParts) -> String {
    let mut time = String::new();

    for unit in [TimerUnit::Hours, TimerUnit::Minutes, TimerUnit::Seconds] {
        let value = parts.value(unit);

        if value > 0 {
            time.push_str(&value.to_string());
            time.push(unit.iso_designator());
        }
    }

    if parts.days == 0 && time.is_empty() {
        return String::from("PT0S");
    }

    let mut duration = String::from("P");

    if parts.days > 0 {
        duration.push_str(&parts.days.to_string());
        duration.push(TimerUnit::Days.iso_designator());
    }

    if !time.is_empty() {
        duration.push('T');
        duration.push_str(&time);
    }

    duration
}

/// English digit grouping, like `Intl.NumberFormat('en')`: `1,234`.
fn group_digits(value: u64) -> String {
    let digits = value.to_string();
    let mut grouped = String::with_capacity(digits.len() + digits.len() / 3);

    for (index, digit) in digits.chars().enumerate() {
        if index > 0 && (digits.len() - index).is_multiple_of(3) {
            grouped.push(',');
        }

        grouped.push(digit);
    }

    grouped
}

/// Drops zero units from the front, keeping at least the smallest unit.
fn trim_leading<'a>(parts: &TimerParts, units: &'a [TimerUnit]) -> &'a [TimerUnit] {
    match units.iter().position(|unit| parts.value(*unit) > 0) {
        Some(first) => &units[first..],
        None => &units[units.len().saturating_sub(1)..],
    }
}

/// `01:02:03`: at least two digits, no grouping. A zero leading `days` field is omitted.
fn format_clock(parts: &TimerParts, units: &[TimerUnit]) -> String {
    let shown = match units {
        [TimerUnit::Days, rest @ ..] if !rest.is_empty() && parts.days == 0 => rest,
        _ => units,
    };

    shown
        .iter()
        .map(|unit| format!("{:02}", parts.value(*unit)))
        .collect::<Vec<_>>()
        .join(":")
}

/// `1h 2m 3s`: `Intl` narrow units joined by spaces. Zero leading units are omitted.
fn format_units(parts: &TimerParts, units: &[TimerUnit]) -> String {
    trim_leading(parts, units)
        .iter()
        .map(|unit| {
            format!(
                "{}{}",
                group_digits(parts.value(*unit)),
                unit.narrow_suffix()
            )
        })
        .collect::<Vec<_>>()
        .join(" ")
}

/// `1 hour, 2 minutes`: `Intl` long units joined like an English unit list.
fn format_spoken(parts: &TimerParts, units: &[TimerUnit]) -> String {
    trim_leading(parts, units)
        .iter()
        .map(|unit| {
            let value = parts.value(*unit);

            format!("{} {}", group_digits(value), unit.long_name(value != 1))
        })
        .collect::<Vec<_>>()
        .join(", ")
}

/// Normalizes component input into a complete timer configuration.
///
/// Pass the countdown target (`to`) for [`TimerMode::Countdown`] and the start (`from`) for
/// [`TimerMode::Elapsed`] as `instant`. A missing or blank `complete_label` falls back to
/// [`TIMER_DEFAULT_COMPLETE_LABEL`], and units resolve like [`resolve_timer_units`].
pub fn resolve_timer_config(
    mode: TimerMode,
    format: TimerFormat,
    announce: TimerAnnounce,
    complete_label: Option<&str>,
    instant: Option<i64>,
    units: &[TimerUnit],
) -> TimerConfig {
    let label = complete_label.map_or("", trim_js);

    TimerConfig {
        announce,
        complete_label: if label.is_empty() {
            TIMER_DEFAULT_COMPLETE_LABEL
        } else {
            label
        }
        .to_owned(),
        format,
        instant: instant.filter(|time| within_epoch_range(*time)),
        mode,
        units: resolve_timer_units(mode, units),
    }
}

/// Computes everything a timer renders at `now` (epoch milliseconds). Pure and deterministic.
pub fn timer_snapshot(config: &TimerConfig, now: i64) -> TimerSnapshot {
    let Some(instant) = config.instant else {
        return TimerSnapshot {
            date_time: None,
            minute: 0,
            seconds: 0,
            spoken_minute: TIMER_PLACEHOLDER.to_owned(),
            state: TimerState::Invalid,
            text: TIMER_PLACEHOLDER.to_owned(),
        };
    };

    let seconds = timer_seconds(config.mode, instant, now);
    let parts = split_timer_duration(seconds, &config.units);

    let minute = match config.mode {
        TimerMode::Countdown => seconds.div_ceil(60),
        TimerMode::Elapsed => seconds / 60,
    };

    let minute_units: Vec<TimerUnit> = config
        .units
        .iter()
        .copied()
        .filter(|unit| *unit != TimerUnit::Seconds)
        .collect();

    let (spoken_units, spoken_seconds) = if minute_units.is_empty() {
        (config.units.as_slice(), seconds)
    } else {
        (minute_units.as_slice(), minute.saturating_mul(60))
    };

    let state = if config.mode == TimerMode::Countdown && seconds == 0 {
        TimerState::Complete
    } else {
        TimerState::Running
    };

    let text = match config.format {
        TimerFormat::Units => format_units(&parts, &config.units),
        TimerFormat::Clock => format_clock(&parts, &config.units),
    };

    TimerSnapshot {
        date_time: Some(format_timer_iso_duration(parts)),
        minute,
        seconds,
        spoken_minute: format_spoken(
            &split_timer_duration(spoken_seconds, spoken_units),
            spoken_units,
        ),
        state,
        text,
    }
}

/// Whether a countdown moved from running to complete between two snapshots.
pub fn is_timer_completion(previous: Option<&TimerSnapshot>, next: &TimerSnapshot) -> bool {
    previous.is_some_and(|previous| previous.state == TimerState::Running)
        && next.state == TimerState::Complete
}

/// Live-region text for a tick, or `None` to stay silent.
///
/// Nothing is announced on the first render (`previous` is `None`). [`TimerAnnounce::Minute`]
/// speaks when the displayed minute changes, so at most once per minute, plus the completion
/// label; [`TimerAnnounce::Complete`] speaks only the completion label.
pub fn timer_announcement(
    config: &TimerConfig,
    previous: Option<&TimerSnapshot>,
    next: &TimerSnapshot,
) -> Option<String> {
    if config.announce == TimerAnnounce::Off {
        return None;
    }

    let previous = previous?;

    if is_timer_completion(Some(previous), next) {
        return Some(config.complete_label.clone());
    }

    let minute_changed = config.announce == TimerAnnounce::Minute
        && next.state == TimerState::Running
        && previous.state == TimerState::Running
        && next.minute != previous.minute;

    minute_changed.then(|| next.spoken_minute.clone())
}

#[cfg(test)]
mod tests {
    use super::*;

    /// `Date.UTC(2026, 0, 1, 12, 0, 0)`.
    const START: i64 = 1_767_268_800_000;

    const ALL: &[TimerUnit] = &TIMER_UNITS;
    const HMS: &[TimerUnit] = &[TimerUnit::Hours, TimerUnit::Minutes, TimerUnit::Seconds];

    fn parts(days: u64, hours: u64, minutes: u64, seconds: u64) -> TimerParts {
        TimerParts {
            days,
            hours,
            minutes,
            seconds,
        }
    }

    fn countdown(instant: i64) -> TimerConfig {
        resolve_timer_config(
            TimerMode::Countdown,
            TimerFormat::Clock,
            TimerAnnounce::Off,
            None,
            Some(instant),
            &[],
        )
    }

    #[test]
    fn parses_epoch_milliseconds_and_offset_iso_date_times() {
        assert_eq!(timer_instant_from_millis(1_767_268_800_000.0), Some(START));
        assert_eq!(parse_timer_instant("1767268800000"), Some(START));
        assert_eq!(parse_timer_instant(" -1000 "), Some(-1000));
        assert_eq!(parse_timer_instant("2026-01-01T12:00:00Z"), Some(START));
        assert_eq!(
            parse_timer_instant("2026-01-01T07:00:00-05:00"),
            Some(START)
        );
        assert_eq!(parse_timer_instant("2026-01-01T12:00Z"), Some(START));
        assert_eq!(
            parse_timer_instant("2026-01-01T12:00:00.250Z"),
            Some(START + 250)
        );
        assert_eq!(parse_timer_instant("2026-01-01"), Some(1_767_225_600_000));
    }

    #[test]
    fn rejects_invalid_ambiguous_and_out_of_range_input() {
        let long = format!("2026-01-01T12:00:00{}Z", "0".repeat(10_000));

        for value in [
            "",
            "   ",
            "soon",
            "March 7 2026",
            "2026-13-45T99:99:99Z",
            "2026-01-01T12:00:00",
            "99999999999999999",
            long.as_str(),
        ] {
            assert_eq!(parse_timer_instant(value), None, "{value:?}");
        }

        assert_eq!(timer_instant_from_millis(f64::NAN), None);
        assert_eq!(timer_instant_from_millis(f64::INFINITY), None);
        assert_eq!(timer_instant_from_millis(f64::NEG_INFINITY), None);
        assert_eq!(timer_instant_from_millis(8.64e15 + 1.0), None);
        assert_eq!(timer_instant_from_millis(-8.64e15 - 1.0), None);
    }

    #[test]
    fn numeric_instants_truncate_toward_zero_within_the_date_range() {
        assert_eq!(timer_instant_from_millis(1000.7), Some(1000));
        assert_eq!(timer_instant_from_millis(-1000.7), Some(-1000));
        assert_eq!(timer_instant_from_millis(-0.0), Some(0));
        assert_eq!(timer_instant_from_millis(8.64e15), Some(MAX_EPOCH_MS));
        assert_eq!(timer_instant_from_millis(-8.64e15), Some(-MAX_EPOCH_MS));
    }

    #[test]
    fn epoch_text_follows_the_sixteen_digit_pattern_and_date_range() {
        assert_eq!(parse_timer_instant("8640000000000000"), Some(MAX_EPOCH_MS));
        assert_eq!(
            parse_timer_instant("-8640000000000000"),
            Some(-MAX_EPOCH_MS)
        );
        assert_eq!(parse_timer_instant("8640000000000001"), None);
        assert_eq!(parse_timer_instant("9999999999999999"), None);
        assert_eq!(
            parse_timer_instant("1234567890123456"),
            Some(1_234_567_890_123_456)
        );
        assert_eq!(parse_timer_instant("-0"), Some(0));
        assert_eq!(parse_timer_instant("0001"), Some(1));
        // A bare year is a valid epoch number, as in the JavaScript model.
        assert_eq!(parse_timer_instant("2026"), Some(2026));

        for value in ["-", "--1", "+1", "1e3", "1.5", "1 000", "0x10"] {
            assert_eq!(parse_timer_instant(value), None, "{value:?}");
        }
    }

    #[test]
    fn iso_dates_validate_the_calendar() {
        assert_eq!(parse_timer_instant("2024-02-29"), Some(1_709_164_800_000));
        assert_eq!(parse_timer_instant("2000-02-29"), Some(951_782_400_000));
        assert_eq!(parse_timer_instant("0000-02-29"), Some(-62_162_121_600_000));
        assert_eq!(parse_timer_instant("0000-01-01"), Some(-62_167_219_200_000));
        assert_eq!(parse_timer_instant("1970-01-01"), Some(0));
        assert_eq!(parse_timer_instant("1969-12-31T23:59:59.999Z"), Some(-1));
        assert_eq!(
            parse_timer_instant("9999-12-31T23:59:59.999Z"),
            Some(253_402_300_799_999)
        );

        // V8 rolls these over into the next month; JavaScriptCore and this port reject them.
        for value in [
            "2023-02-29",
            "1900-02-29",
            "2024-02-30",
            "2026-04-31",
            "2026-02-31",
        ] {
            assert_eq!(parse_timer_instant(value), None, "{value:?}");
        }

        for value in [
            "2026-00-01",
            "2026-13-01",
            "2026-01-00",
            "2026-01-32",
            "2026-1-01",
            "2026-01-1",
            "+2026-01-01",
            "2026-0101",
            "2026/01/01",
        ] {
            assert_eq!(parse_timer_instant(value), None, "{value:?}");
        }
    }

    #[test]
    fn iso_times_validate_ranges_like_v8() {
        let next_midnight = Some(1_767_312_000_000);

        assert_eq!(parse_timer_instant("2026-01-01T24:00Z"), next_midnight);
        assert_eq!(parse_timer_instant("2026-01-01T24:00:00Z"), next_midnight);
        assert_eq!(
            parse_timer_instant("2026-01-01T24:00:00.000Z"),
            next_midnight
        );
        assert_eq!(
            parse_timer_instant("2026-01-01T24:00:00.000000000Z"),
            next_midnight
        );
        assert_eq!(
            parse_timer_instant("2026-12-31T24:00Z"),
            Some(1_798_761_600_000)
        );

        for value in [
            "2026-01-01T24:00:01Z",
            "2026-01-01T24:01Z",
            "2026-01-01T24:00:00.001Z",
            "2026-01-01T24:00:00.0001Z",
            "2026-01-01T25:00Z",
            "2026-01-01T23:60Z",
            "2026-01-01T23:59:60Z",
            "2026-01-01T12:00+24:00",
            "2026-01-01T12:00+23:60",
            "2026-01-01T12:00+99:00",
        ] {
            assert_eq!(parse_timer_instant(value), None, "{value:?}");
        }
    }

    #[test]
    fn iso_offsets_and_fractions_match_date_parse() {
        assert_eq!(
            parse_timer_instant("2026-01-01T12:00+05:30"),
            Some(1_767_249_000_000)
        );
        assert_eq!(parse_timer_instant("2026-01-01T12:00-00:00"), Some(START));
        assert_eq!(parse_timer_instant("2026-01-01T12:00+00:00"), Some(START));
        assert_eq!(
            parse_timer_instant("2026-01-01T12:00+23:59"),
            Some(1_767_182_460_000)
        );
        assert_eq!(
            parse_timer_instant("2026-01-01T12:00:00.1Z"),
            Some(START + 100)
        );
        assert_eq!(
            parse_timer_instant("2026-01-01T12:00:00.12Z"),
            Some(START + 120)
        );
        assert_eq!(
            parse_timer_instant("2026-01-01T12:00:00.001Z"),
            Some(START + 1)
        );
        assert_eq!(
            parse_timer_instant("2026-01-01T12:00:00.9999Z"),
            Some(START + 999)
        );
        assert_eq!(
            parse_timer_instant("2026-01-01T12:00:00.123456789Z"),
            Some(START + 123)
        );
        assert_eq!(
            parse_timer_instant("2026-01-01T00:00:00.5-00:00"),
            Some(1_767_225_600_500)
        );

        for value in [
            "2026-01-01T12:00:00.1234567890Z",
            "2026-01-01T12:00:00.Z",
            "2026-01-01T12:00.5Z",
            "2026-01-01T12:00",
            "2026-01-01T12Z",
            "2026-01-01T12:00:00+0530",
            "2026-01-01T12:00:00+05",
            "2026-01-01 12:00Z",
            "2026-01-01t12:00Z",
            "2026-01-01T12:00z",
            "2026-01-01T12:00:00ZZ",
            "\u{ff12}\u{ff10}\u{ff12}\u{ff16}-01-01",
        ] {
            assert_eq!(parse_timer_instant(value), None, "{value:?}");
        }
    }

    #[test]
    fn trims_like_javascript_before_the_length_check() {
        let padded = format!("{0}2026-01-01{0}", " ".repeat(100_000));

        assert_eq!(parse_timer_instant(&padded), Some(1_767_225_600_000));
        assert_eq!(
            parse_timer_instant("\u{feff}\u{a0}\t2026-01-01\n\u{2028}"),
            Some(1_767_225_600_000)
        );
        // U+0085 is not whitespace to JavaScript's trim.
        assert_eq!(parse_timer_instant("\u{85}2026-01-01"), None);
        assert_eq!(parse_timer_instant(&"0".repeat(41)), None);
    }

    #[test]
    fn stays_linear_on_adversarial_length_input() {
        let started = std::time::Instant::now();

        for value in [
            format!("{}-", "1".repeat(200_000)),
            "2".repeat(100_000),
            format!("2026-01-01T{}", "0".repeat(100_000)),
            format!("2026-01-01T12:00:00.{}Z", "1".repeat(100_000)),
            "-".repeat(100_000),
            ":".repeat(100_000),
        ] {
            assert_eq!(parse_timer_instant(&value), None);
        }

        assert_eq!(
            resolve_timer_units_list(TimerMode::Elapsed, &format!("{}days", ", ".repeat(200_000))),
            HMS
        );
        assert_eq!(
            resolve_timer_units_list(TimerMode::Countdown, &"x".repeat(100_000)),
            ALL
        );
        assert!(started.elapsed() < std::time::Duration::from_millis(500));
    }

    #[test]
    fn rounds_a_countdown_up_and_elapsed_time_down_clamping_at_zero() {
        assert_eq!(timer_seconds(TimerMode::Countdown, START + 1500, START), 2);
        assert_eq!(timer_seconds(TimerMode::Countdown, START + 1, START), 1);
        assert_eq!(timer_seconds(TimerMode::Countdown, START, START), 0);
        assert_eq!(timer_seconds(TimerMode::Countdown, START - 5000, START), 0);
        assert_eq!(timer_seconds(TimerMode::Elapsed, START, START + 1999), 1);
        assert_eq!(timer_seconds(TimerMode::Elapsed, START + 5000, START), 0);
        assert_eq!(
            timer_seconds(TimerMode::Countdown, i64::MAX, i64::MIN),
            u64::MAX.div_ceil(1000)
        );
        assert_eq!(timer_seconds(TimerMode::Elapsed, i64::MAX, i64::MIN), 0);
    }

    #[test]
    fn uses_absolute_milliseconds_across_daylight_saving_changes() {
        let before = parse_timer_instant("2026-03-08T06:00:00Z");
        let after = parse_timer_instant("2026-03-09T06:00:00Z");

        assert_eq!(
            before.zip(after).map(|(before, after)| timer_seconds(
                TimerMode::Countdown,
                after,
                before
            )),
            Some(86_400)
        );
    }

    #[test]
    fn aligns_ticks_to_the_next_displayed_second() {
        assert_eq!(timer_tick_delay(START, START), 1000);
        assert_eq!(timer_tick_delay(START, START + 250), 750);
        assert_eq!(timer_tick_delay(START + 1250, START), 250);
        assert_eq!(timer_tick_delay(START, START - 1), 1);
        assert_eq!(timer_tick_delay(i64::MIN, i64::MAX), 385);
    }

    #[test]
    fn splits_into_requested_units_with_the_largest_absorbing_overflow() {
        assert_eq!(split_timer_duration(93_784, ALL), parts(1, 2, 3, 4));
        assert_eq!(split_timer_duration(93_784, HMS), parts(0, 26, 3, 4));
        assert_eq!(
            split_timer_duration(93_784, &[TimerUnit::Minutes]),
            parts(0, 0, 1563, 0)
        );
        assert_eq!(split_timer_duration(0, ALL), parts(0, 0, 0, 0));
        assert_eq!(split_timer_duration(93_784, &[]), parts(0, 0, 0, 0));
        assert_eq!(
            split_timer_duration(8_640_000_000_000, ALL).days,
            100_000_000
        );
    }

    #[test]
    fn formats_iso_8601_durations() {
        assert_eq!(format_timer_iso_duration(parts(0, 1, 2, 3)), "PT1H2M3S");
        assert_eq!(format_timer_iso_duration(parts(2, 4, 0, 0)), "P2DT4H");
        assert_eq!(format_timer_iso_duration(parts(3, 0, 0, 0)), "P3D");
        assert_eq!(format_timer_iso_duration(parts(0, 0, 0, 0)), "PT0S");
        assert_eq!(format_timer_iso_duration(parts(0, 36, 0, 1)), "PT36H1S");
    }

    #[test]
    fn resolves_units_in_canonical_order_with_mode_defaults() {
        assert_eq!(resolve_timer_units(TimerMode::Countdown, &[]), ALL);
        assert_eq!(resolve_timer_units(TimerMode::Elapsed, &[]), HMS);
        assert_eq!(
            resolve_timer_units(
                TimerMode::Elapsed,
                &[TimerUnit::Seconds, TimerUnit::Minutes, TimerUnit::Minutes]
            ),
            [TimerUnit::Minutes, TimerUnit::Seconds]
        );
        assert_eq!(
            resolve_timer_units_list(TimerMode::Elapsed, "seconds,minutes,minutes,weeks"),
            [TimerUnit::Minutes, TimerUnit::Seconds]
        );
        assert_eq!(
            resolve_timer_units_list(TimerMode::Countdown, "hours, seconds minutes"),
            HMS
        );
        assert_eq!(resolve_timer_units_list(TimerMode::Countdown, "weeks"), ALL);
        assert_eq!(resolve_timer_units_list(TimerMode::Elapsed, ""), HMS);
        assert_eq!(resolve_timer_units_list(TimerMode::Countdown, "Days"), ALL);
    }

    #[test]
    fn unit_lists_split_like_javascript() {
        assert_eq!(
            resolve_timer_units_list(TimerMode::Countdown, "hours\t\n\u{a0}\u{feff}minutes"),
            [TimerUnit::Hours, TimerUnit::Minutes]
        );
        // U+0085 does not separate items in JavaScript, so this is one unknown name.
        assert_eq!(
            resolve_timer_units_list(TimerMode::Countdown, "hours\u{85}minutes"),
            ALL
        );
        // Only the first 200 UTF-16 code units are read.
        assert_eq!(
            resolve_timer_units_list(TimerMode::Countdown, &format!("{}days", " ".repeat(196))),
            [TimerUnit::Days]
        );
        assert_eq!(
            resolve_timer_units_list(TimerMode::Countdown, &format!("{}days", " ".repeat(197))),
            ALL
        );
        // An emoji past the limit is dropped; one split by it spoils the item, as in JavaScript.
        assert_eq!(
            resolve_timer_units_list(
                TimerMode::Countdown,
                &format!("{}days\u{1f600}", " ".repeat(196))
            ),
            [TimerUnit::Days]
        );
        assert_eq!(
            resolve_timer_units_list(
                TimerMode::Countdown,
                &format!("{}days\u{1f600}", " ".repeat(195))
            ),
            ALL
        );
    }

    #[test]
    fn names_match_the_other_adapters() {
        assert_eq!(
            TIMER_UNITS.map(TimerUnit::as_str),
            ["days", "hours", "minutes", "seconds"]
        );
        assert_eq!(TimerMode::Countdown.as_str(), "countdown");
        assert_eq!(TimerMode::Elapsed.as_str(), "elapsed");
        assert_eq!(TimerFormat::Clock.as_str(), "clock");
        assert_eq!(TimerFormat::Units.as_str(), "units");
        assert_eq!(TimerAnnounce::Off.as_str(), "off");
        assert_eq!(TimerAnnounce::Minute.as_str(), "minute");
        assert_eq!(TimerAnnounce::Complete.as_str(), "complete");
        assert_eq!(TimerState::Running.as_str(), "running");
        assert_eq!(TimerState::Complete.as_str(), "complete");
        assert_eq!(TimerState::Invalid.as_str(), "invalid");
    }

    #[test]
    fn formats_clock_unit_and_spoken_text_in_english() {
        let value = parts(0, 1, 2, 3);

        assert_eq!(format_clock(&value, HMS), "01:02:03");
        assert_eq!(format_clock(&value, ALL), "01:02:03");
        assert_eq!(format_clock(&parts(2, 1, 2, 3), ALL), "02:01:02:03");
        assert_eq!(format_clock(&parts(0, 120, 2, 3), HMS), "120:02:03");
        assert_eq!(format_clock(&parts(0, 0, 0, 0), &[TimerUnit::Days]), "00");
        assert_eq!(format_units(&value, ALL), "1h 2m 3s");
        assert_eq!(format_units(&parts(0, 0, 0, 0), HMS), "0s");
        assert_eq!(
            format_spoken(&value, &[TimerUnit::Hours, TimerUnit::Minutes]),
            "1 hour, 2 minutes"
        );
        assert_eq!(
            format_spoken(
                &parts(1, 2, 3, 0),
                &[TimerUnit::Days, TimerUnit::Hours, TimerUnit::Minutes]
            ),
            "1 day, 2 hours, 3 minutes"
        );
        assert_eq!(format_spoken(&parts(0, 0, 0, 1), ALL), "1 second");
        assert_eq!(format_spoken(&parts(0, 0, 0, 0), ALL), "0 seconds");
    }

    #[test]
    fn groups_large_unit_values_but_not_clock_digits() {
        let value = parts(1234, 0, 5, 0);

        assert_eq!(format_units(&value, ALL), "1,234d 0h 5m 0s");
        assert_eq!(format_clock(&value, ALL), "1234:00:05:00");
        assert_eq!(
            format_spoken(&parts(100_000_000, 0, 0, 0), &[TimerUnit::Days]),
            "100,000,000 days"
        );
        assert_eq!(group_digits(0), "0");
        assert_eq!(group_digits(999), "999");
        assert_eq!(group_digits(1000), "1,000");
        assert_eq!(group_digits(1_000_000), "1,000,000");
        assert_eq!(group_digits(u64::MAX), "18,446,744,073,709,551,615");
    }

    #[test]
    fn renders_a_countdown_its_completion_and_elapsed_time() {
        let config = countdown(START + 3_723_000);
        let running = timer_snapshot(&config, START);

        assert_eq!(running.date_time.as_deref(), Some("PT1H2M3S"));
        assert_eq!(running.state, TimerState::Running);
        assert_eq!(running.text, "01:02:03");

        let complete = timer_snapshot(&config, START + 3_723_000);

        assert_eq!(complete.date_time.as_deref(), Some("PT0S"));
        assert_eq!(complete.state, TimerState::Complete);
        assert_eq!(complete.text, "00:00:00");

        let elapsed = resolve_timer_config(
            TimerMode::Elapsed,
            TimerFormat::Units,
            TimerAnnounce::Off,
            None,
            Some(START),
            &[],
        );

        let snapshot = timer_snapshot(&elapsed, START + 10 * 86_400_000);

        assert_eq!(snapshot.date_time.as_deref(), Some("PT240H"));
        assert_eq!(snapshot.state, TimerState::Running);
        assert_eq!(snapshot.text, "240h 0m 0s");
    }

    #[test]
    fn renders_the_placeholder_for_invalid_input() {
        let config = countdown(0);
        let invalid = TimerConfig {
            instant: parse_timer_instant("tomorrow"),
            ..config
        };

        assert_eq!(
            timer_snapshot(&invalid, START),
            TimerSnapshot {
                date_time: None,
                minute: 0,
                seconds: 0,
                spoken_minute: TIMER_PLACEHOLDER.to_owned(),
                state: TimerState::Invalid,
                text: TIMER_PLACEHOLDER.to_owned(),
            }
        );
        assert_eq!(countdown(MAX_EPOCH_MS + 1).instant, None);
    }

    #[test]
    fn resolves_config_defaults_and_labels() {
        let config = TimerConfig::default();

        assert_eq!(config.announce, TimerAnnounce::Off);
        assert_eq!(config.complete_label, TIMER_DEFAULT_COMPLETE_LABEL);
        assert_eq!(config.format, TimerFormat::Clock);
        assert_eq!(config.instant, None);
        assert_eq!(config.mode, TimerMode::Countdown);
        assert_eq!(config.units, ALL);

        let labelled = |label| {
            resolve_timer_config(
                TimerMode::Elapsed,
                TimerFormat::Units,
                TimerAnnounce::Complete,
                label,
                Some(START),
                &[TimerUnit::Seconds],
            )
        };

        assert_eq!(
            labelled(Some("  Offer ended \n")).complete_label,
            "Offer ended"
        );
        assert_eq!(
            labelled(Some(" \u{feff} ")).complete_label,
            TIMER_DEFAULT_COMPLETE_LABEL
        );
        assert_eq!(labelled(None).complete_label, TIMER_DEFAULT_COMPLETE_LABEL);
        assert_eq!(labelled(None).units, [TimerUnit::Seconds]);
        assert_eq!(labelled(None).instant, Some(START));
    }

    #[test]
    fn announcements_are_silent_on_the_first_render_and_while_off() {
        let config = TimerConfig {
            announce: TimerAnnounce::Minute,
            ..countdown(START + 180_000)
        };
        let at = |offset| timer_snapshot(&config, START + offset);

        assert_eq!(timer_announcement(&config, None, &at(0)), None);

        let off = TimerConfig {
            announce: TimerAnnounce::Off,
            ..config.clone()
        };

        assert_eq!(timer_announcement(&off, Some(&at(0)), &at(61_000)), None);
    }

    #[test]
    fn announces_at_most_once_per_minute_and_at_completion() {
        let config = TimerConfig {
            announce: TimerAnnounce::Minute,
            ..countdown(START + 180_000)
        };
        let at = |offset| timer_snapshot(&config, START + offset);
        let announce =
            |previous: i64, next: i64| timer_announcement(&config, Some(&at(previous)), &at(next));

        assert_eq!(announce(0, 1000), None);
        assert_eq!(announce(59_000, 60_000).as_deref(), Some("2 minutes"));
        assert_eq!(announce(60_000, 61_000), None);
        assert_eq!(
            announce(179_000, 180_000).as_deref(),
            Some("Timer complete")
        );
        assert_eq!(announce(180_000, 181_000), None);
    }

    #[test]
    fn complete_mode_only_speaks_the_completion_label() {
        let config = TimerConfig {
            announce: TimerAnnounce::Complete,
            complete_label: String::from("Offer ended"),
            ..countdown(START + 180_000)
        };
        let at = |offset| timer_snapshot(&config, START + offset);

        assert_eq!(
            timer_announcement(&config, Some(&at(59_000)), &at(60_000)),
            None
        );
        assert_eq!(
            timer_announcement(&config, Some(&at(179_000)), &at(180_000)).as_deref(),
            Some("Offer ended")
        );
    }

    #[test]
    fn counts_down_and_completes_once() {
        let config = resolve_timer_config(
            TimerMode::Countdown,
            TimerFormat::Clock,
            TimerAnnounce::Off,
            None,
            Some(START + 2500),
            &[TimerUnit::Minutes, TimerUnit::Seconds],
        );
        let first = timer_snapshot(&config, START);

        assert_eq!(first.text, "00:03");
        assert_eq!(first.date_time.as_deref(), Some("PT3S"));
        assert_eq!(first.state, TimerState::Running);
        assert!(!is_timer_completion(None, &first));
        assert_eq!(timer_tick_delay(START + 2500, START), 500);

        let second = timer_snapshot(&config, START + 500);

        assert_eq!(second.text, "00:02");

        let done = timer_snapshot(&config, START + 2500);

        assert_eq!(done.text, "00:00");
        assert_eq!(done.state, TimerState::Complete);
        assert!(is_timer_completion(Some(&second), &done));

        let later = timer_snapshot(&config, START + 12_500);

        assert!(!is_timer_completion(Some(&done), &later));
        assert_eq!(later.state, TimerState::Complete);
    }

    #[test]
    fn an_already_ended_countdown_does_not_complete() {
        let snapshot = timer_snapshot(&countdown(START - 1000), START);

        assert_eq!(snapshot.state, TimerState::Complete);
        assert!(!is_timer_completion(None, &snapshot));
    }

    #[test]
    fn completes_after_a_resync_past_zero() {
        let config = countdown(START + 5000);
        let hidden = timer_snapshot(&config, START);
        let visible = timer_snapshot(&config, START + 60_000);

        assert_eq!(hidden.text, "00:00:05");
        assert_eq!(visible.text, "00:00:00");
        assert!(is_timer_completion(Some(&hidden), &visible));
    }

    #[test]
    fn keeps_counting_elapsed_time_and_throttles_minute_announcements() {
        let config = resolve_timer_config(
            TimerMode::Elapsed,
            TimerFormat::Clock,
            TimerAnnounce::Minute,
            None,
            Some(START - 58_000),
            &[],
        );
        let at = |offset| timer_snapshot(&config, START + offset);

        assert_eq!(at(0).text, "00:00:58");
        assert_eq!(
            timer_announcement(&config, Some(&at(0)), &at(2000)).as_deref(),
            Some("1 minute")
        );
        assert_eq!(
            timer_announcement(&config, Some(&at(2000)), &at(32_000)),
            None
        );
        assert_eq!(at(62_000).text, "00:02:00");
        assert_eq!(
            timer_announcement(&config, Some(&at(32_000)), &at(62_000)).as_deref(),
            Some("2 minutes")
        );
    }

    #[test]
    fn invalid_input_renders_the_placeholder_and_stops() {
        let config = countdown(0);
        let invalid = TimerConfig {
            instant: parse_timer_instant("not a date"),
            ..config
        };
        let snapshot = timer_snapshot(&invalid, START);

        assert_eq!(snapshot.text, TIMER_PLACEHOLDER);
        assert_eq!(snapshot.date_time, None);
        assert_eq!(snapshot.state, TimerState::Invalid);
        assert_eq!(
            timer_announcement(&invalid, Some(&snapshot), &snapshot),
            None
        );
    }

    #[test]
    fn units_format_shows_minutes_and_seconds() {
        let config = TimerConfig {
            format: TimerFormat::Units,
            ..countdown(START + 65_000)
        };

        assert_eq!(timer_snapshot(&config, START).text, "1m 5s");
    }

    #[test]
    fn spoken_minutes_use_the_seconds_unit_when_it_is_the_only_one() {
        let config = TimerConfig {
            units: vec![TimerUnit::Seconds],
            ..countdown(START + 61_500)
        };
        let snapshot = timer_snapshot(&config, START);

        assert_eq!(snapshot.text, "62");
        assert_eq!(snapshot.minute, 2);
        assert_eq!(snapshot.spoken_minute, "62 seconds");
    }
}
