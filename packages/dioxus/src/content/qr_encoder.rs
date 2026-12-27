// cspell:words Nayuki
// Port of uqr 0.1.3 (https://github.com/unjs/uqr), which is based on Project Nayuki's QR Code
// generator (https://github.com/nayuki/QR-Code-generator). Both are MIT licensed:
//
// Copyright (c) Project Nayuki
// Copyright (c) 2023 Anthony Fu <https://github.com/antfu>
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
// associated documentation files (the "Software"), to deal in the Software without restriction,
// including without limitation the rights to use, copy, modify, merge, publish, distribute,
// sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or
// substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT
// NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT
// OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

//! Dependency-free QR Code encoder.
//!
//! A port of uqr 0.1.3 (MIT, Anthony Fu), which is based on Project Nayuki's QR Code generator
//! (MIT). For the same text it produces the same module matrix as uqr's `encode`.

use std::cmp::Ordering;

/// Largest UTF-8 input, in bytes, that any QR Code can hold (7089 digits in numeric mode at
/// version 40 with low error correction). Longer input is rejected before any work is done.
const MAX_INPUT_BYTES: usize = 7089;

/// Largest quiet zone, in modules, that [`encode_text`] accepts. It keeps the matrix size bounded.
const MAX_BORDER: usize = 256;

/// Smallest QR Code version.
const MIN_VERSION: u8 = 1;

/// Largest QR Code version.
const MAX_VERSION: u8 = 40;

/// Penalty for each run of five same-colored modules in a row or column.
const PENALTY_N1: usize = 3;

/// Penalty for each 2x2 block of same-colored modules.
const PENALTY_N2: usize = 3;

/// Penalty for each pattern that looks like a finder pattern.
const PENALTY_N3: usize = 40;

/// Penalty for each 5% step away from an even balance of dark and light modules.
const PENALTY_N4: usize = 10;

/// Uppercase hexadecimal digits used by [`encode_uri_component`].
const HEX_DIGITS: &[u8; 16] = b"0123456789ABCDEF";

/// Error correction codewords per block, indexed by `[ecc ordinal][version]`. Index 0 is unused.
const ECC_CODEWORDS_PER_BLOCK: [[u8; 41]; 4] = [
    [
        0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28,
        30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
    ],
    [
        0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28,
        28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
    ],
    [
        0, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30,
        30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
    ],
    [
        0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24,
        30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
    ],
];

/// Error correction blocks, indexed by `[ecc ordinal][version]`. Index 0 is unused.
const NUM_ERROR_CORRECTION_BLOCKS: [[u8; 41]; 4] = [
    [
        0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13,
        14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
    ],
    [
        0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21,
        23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
    ],
    [
        0, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29,
        34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68,
    ],
    [
        0, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32,
        35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81,
    ],
];

/// QR Code error correction level, matching uqr's `ecc` option (`L`, `M`, `Q`, `H`).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub(crate) enum QrErrorCorrection {
    /// Recovers about 7% of the codewords (`L`).
    #[default]
    Low,
    /// Recovers about 15% of the codewords (`M`).
    Medium,
    /// Recovers about 25% of the codewords (`Q`).
    Quartile,
    /// Recovers about 30% of the codewords (`H`).
    High,
}

impl QrErrorCorrection {
    /// Row of this level in the error correction tables.
    const fn ordinal(self) -> usize {
        match self {
            Self::Low => 0,
            Self::Medium => 1,
            Self::Quartile => 2,
            Self::High => 3,
        }
    }

    /// Two-bit value of this level in the format information.
    const fn format_bits(self) -> u32 {
        match self {
            Self::Low => 1,
            Self::Medium => 0,
            Self::Quartile => 3,
            Self::High => 2,
        }
    }
}

/// Reason a value can't be encoded.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum QrEncodeError {
    /// The value doesn't fit in a version 40 QR Code at the requested error correction level.
    /// uqr throws `RangeError("Data too long")` in this case.
    DataTooLong,
    /// The requested quiet zone is wider than 256 modules.
    BorderTooLarge,
}

/// Encoded QR Code, including its quiet zone.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct QrMatrix {
    /// Width and height in modules, quiet zone included.
    pub(crate) size: usize,
    /// QR Code version, from 1 to 40.
    pub(crate) version: u8,
    /// Mask pattern chosen by penalty scoring, from 0 to 7.
    pub(crate) mask: u8,
    /// Modules as `modules[row][column]`, where `true` is dark.
    pub(crate) modules: Vec<Vec<bool>>,
}

/// Percent-encodes `value` like JavaScript's `encodeURIComponent`.
///
/// Letters, digits, and `-_.!~*'()` stay as they are; every other UTF-8 byte becomes `%XX` with
/// uppercase hexadecimal digits.
pub(crate) fn encode_uri_component(value: &str) -> String {
    let mut encoded = String::with_capacity(value.len());

    for &byte in value.as_bytes() {
        if byte.is_ascii_alphanumeric()
            || matches!(
                byte,
                b'-' | b'_' | b'.' | b'!' | b'~' | b'*' | b'\'' | b'(' | b')'
            )
        {
            encoded.push(char::from(byte));
        } else {
            encoded.push('%');
            encoded.push(char::from(HEX_DIGITS[usize::from(byte >> 4)]));
            encoded.push(char::from(HEX_DIGITS[usize::from(byte & 0x0F)]));
        }
    }

    encoded
}

impl QrMatrix {
    /// Ascending alignment mark centers, used on both axes and measured from the first module
    /// inside the quiet zone.
    pub(crate) fn alignment_positions(&self) -> Vec<i32> {
        alignment_positions(self.version)
            .into_iter()
            .filter_map(|position| i32::try_from(position).ok())
            .collect()
    }
}

/// Encodes `value` like uqr's `encode(value, { ecc, boostEcc, border, minVersion })`.
///
/// It picks the smallest version from `min_version` to 40 that fits, chooses the mask with the
/// lowest penalty, and surrounds the symbol with `border` light modules on every side.
/// `boost_ecc` raises the error correction level as far as that version allows.
///
/// # Errors
///
/// Returns [`QrEncodeError::DataTooLong`] when the value doesn't fit in a version 40 symbol, and
/// [`QrEncodeError::BorderTooLarge`] when `border` is larger than 256.
pub(crate) fn encode_text(
    value: &str,
    ecc: QrErrorCorrection,
    boost_ecc: bool,
    border: usize,
    min_version: u8,
) -> Result<QrMatrix, QrEncodeError> {
    if border > MAX_BORDER {
        return Err(QrEncodeError::BorderTooLarge);
    }

    if value.len() > MAX_INPUT_BYTES {
        return Err(QrEncodeError::DataTooLong);
    }

    let segment = make_segment(value);
    let symbol = encode_segment(segment.as_ref(), ecc, boost_ecc, min_version)?;

    Ok(add_border(&symbol, border))
}

/// Encoding mode of a data segment.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Mode {
    /// Decimal digits, three per ten bits.
    Numeric,
    /// Digits, uppercase letters, and ` $%*+-./:`, two per eleven bits.
    Alphanumeric,
    /// Arbitrary bytes, eight bits each.
    Byte,
}

impl Mode {
    /// Four-bit mode indicator.
    const fn indicator(self) -> usize {
        match self {
            Self::Numeric => 1,
            Self::Alphanumeric => 2,
            Self::Byte => 4,
        }
    }

    /// Width of the character count field at `version`.
    fn char_count_bits(self, version: u8) -> usize {
        let widths: [usize; 3] = match self {
            Self::Numeric => [10, 12, 14],
            Self::Alphanumeric => [9, 11, 13],
            Self::Byte => [8, 16, 16],
        };

        widths[(usize::from(version) + 7) / 17]
    }
}

/// Data segment: a mode, its character count, and its encoded data bits.
struct Segment {
    /// Encoding mode.
    mode: Mode,
    /// Number of characters (bytes in byte mode).
    num_chars: usize,
    /// Data bits, most significant first.
    bits: Vec<bool>,
}

/// Picks one segment for `text` like uqr's `makeSegments`: numeric, then alphanumeric, then UTF-8
/// bytes. Empty text has no segment.
fn make_segment(text: &str) -> Option<Segment> {
    let bytes = text.as_bytes();

    if bytes.is_empty() {
        None
    } else if bytes.iter().all(u8::is_ascii_digit) {
        Some(make_numeric(bytes))
    } else if let Some(values) = bytes
        .iter()
        .map(|&byte| alphanumeric_value(byte))
        .collect::<Option<Vec<usize>>>()
    {
        Some(make_alphanumeric(&values))
    } else {
        Some(make_bytes(bytes))
    }
}

/// Builds a numeric segment from ASCII digits.
fn make_numeric(digits: &[u8]) -> Segment {
    let mut bits = Vec::with_capacity(digits.len() / 3 * 10 + 7);

    for group in digits.chunks(3) {
        let value = group
            .iter()
            .fold(0, |total, &digit| total * 10 + usize::from(digit - b'0'));

        append_bits(value, group.len() * 3 + 1, &mut bits);
    }

    Segment {
        mode: Mode::Numeric,
        num_chars: digits.len(),
        bits,
    }
}

/// Builds an alphanumeric segment from character values in the alphanumeric charset.
fn make_alphanumeric(values: &[usize]) -> Segment {
    let mut bits = Vec::with_capacity(values.len() / 2 * 11 + 6);

    for pair in values.chunks(2) {
        let value = pair
            .iter()
            .fold(0, |total, &character| total * 45 + character);

        append_bits(value, pair.len() * 5 + 1, &mut bits);
    }

    Segment {
        mode: Mode::Alphanumeric,
        num_chars: values.len(),
        bits,
    }
}

/// Builds a byte segment.
fn make_bytes(bytes: &[u8]) -> Segment {
    let mut bits = Vec::with_capacity(bytes.len() * 8);

    for &byte in bytes {
        append_bits(usize::from(byte), 8, &mut bits);
    }

    Segment {
        mode: Mode::Byte,
        num_chars: bytes.len(),
        bits,
    }
}

/// Position of `byte` in the alphanumeric charset `0-9A-Z $%*+-./:`.
fn alphanumeric_value(byte: u8) -> Option<usize> {
    let value = match byte {
        b'0'..=b'9' => byte - b'0',
        b'A'..=b'Z' => byte - b'A' + 10,
        b' ' => 36,
        b'$' => 37,
        b'%' => 38,
        b'*' => 39,
        b'+' => 40,
        b'-' => 41,
        b'.' => 42,
        b'/' => 43,
        b':' => 44,
        _ => return None,
    };

    Some(usize::from(value))
}

/// Appends the low `length` bits of `value`, most significant first.
fn append_bits(value: usize, length: usize, bits: &mut Vec<bool>) {
    for index in (0..length).rev() {
        bits.push(((value >> index) & 1) != 0);
    }
}

/// Bits needed to store `segment` at `version`, or `None` when its character count overflows
/// the count field.
fn total_bits(segment: Option<&Segment>, version: u8) -> Option<usize> {
    let Some(segment) = segment else {
        return Some(0);
    };
    let count_bits = segment.mode.char_count_bits(version);

    if segment.num_chars >= 1 << count_bits {
        return None;
    }

    Some(4 + count_bits + segment.bits.len())
}

/// Modules available for data and error correction at `version`, remainder bits included.
fn num_raw_data_modules(version: u8) -> usize {
    let version = usize::from(version);
    let mut result = (16 * version + 128) * version + 64;

    if version >= 2 {
        let num_align = version / 7 + 2;

        result -= (25 * num_align - 10) * num_align - 55;

        if version >= 7 {
            result -= 36;
        }
    }

    result
}

/// Data codewords available at `version` and `ecc`.
fn num_data_codewords(version: u8, ecc: QrErrorCorrection) -> usize {
    let row = ecc.ordinal();
    let column = usize::from(version);

    num_raw_data_modules(version) / 8
        - usize::from(ECC_CODEWORDS_PER_BLOCK[row][column])
            * usize::from(NUM_ERROR_CORRECTION_BLOCKS[row][column])
}

/// Encodes a segment like uqr's `encodeSegments` with automatic masking.
fn encode_segment(
    segment: Option<&Segment>,
    ecc: QrErrorCorrection,
    boost_ecc: bool,
    min_version: u8,
) -> Result<Symbol, QrEncodeError> {
    let (version, used_bits) = (min_version.max(MIN_VERSION)..=MAX_VERSION)
        .find_map(|version| {
            total_bits(segment, version)
                .filter(|&used| used <= num_data_codewords(version, ecc) * 8)
                .map(|used| (version, used))
        })
        .ok_or(QrEncodeError::DataTooLong)?;
    let mut ecc = ecc;

    if boost_ecc {
        for candidate in [
            QrErrorCorrection::Medium,
            QrErrorCorrection::Quartile,
            QrErrorCorrection::High,
        ] {
            if used_bits <= num_data_codewords(version, candidate) * 8 {
                ecc = candidate;
            }
        }
    }

    let capacity = num_data_codewords(version, ecc) * 8;
    let mut bits = Vec::with_capacity(capacity);

    if let Some(segment) = segment {
        append_bits(segment.mode.indicator(), 4, &mut bits);
        append_bits(
            segment.num_chars,
            segment.mode.char_count_bits(version),
            &mut bits,
        );
        bits.extend_from_slice(&segment.bits);
    }

    append_bits(0, 4.min(capacity - bits.len()), &mut bits);
    append_bits(0, (8 - bits.len() % 8) % 8, &mut bits);

    let mut pad = 0xEC;

    while bits.len() < capacity {
        append_bits(pad, 8, &mut bits);
        pad ^= 0xEC ^ 0x11;
    }

    let codewords: Vec<u8> = bits
        .chunks(8)
        .map(|byte| {
            byte.iter()
                .fold(0, |total, &bit| (total << 1) | u8::from(bit))
        })
        .collect();

    Ok(Symbol::new(version, ecc, &codewords))
}

/// Surrounds `symbol` with `border` light modules on each side, like uqr's `addBorder`.
fn add_border(symbol: &Symbol, border: usize) -> QrMatrix {
    let size = symbol.size + border * 2;
    let mut modules = vec![vec![false; size]; size];

    for (target, source) in modules[border..]
        .iter_mut()
        .zip(symbol.modules.chunks(symbol.size))
    {
        target[border..border + symbol.size].copy_from_slice(source);
    }

    QrMatrix {
        size,
        version: symbol.version,
        mask: symbol.mask,
        modules,
    }
}

/// Ascending alignment pattern center positions at `version`, used on both axes.
fn alignment_positions(version: u8) -> Vec<usize> {
    if version == 1 {
        return Vec::new();
    }

    let version = usize::from(version);
    let size = version * 4 + 17;
    let num_align = version / 7 + 2;
    let step = if version == 32 {
        26
    } else {
        (version * 4 + 4).div_ceil(num_align * 2 - 2) * 2
    };
    let mut positions = Vec::with_capacity(num_align);

    positions.push(6);

    for offset in (0..num_align - 1).rev() {
        positions.push(size - 7 - offset * step);
    }

    positions
}

/// QR Code symbol without a quiet zone, like uqr's internal `QrCode` class.
struct Symbol {
    /// Version, from 1 to 40.
    version: u8,
    /// Error correction level.
    ecc: QrErrorCorrection,
    /// Width and height in modules.
    size: usize,
    /// Chosen mask pattern, from 0 to 7.
    mask: u8,
    /// Module colors in row-major order, where `true` is dark.
    modules: Vec<bool>,
    /// Marks function modules, which masking and data placement skip.
    is_function: Vec<bool>,
}

impl Symbol {
    /// Draws a symbol from its data codewords and picks the mask with the lowest penalty.
    fn new(version: u8, ecc: QrErrorCorrection, data_codewords: &[u8]) -> Self {
        let size = usize::from(version) * 4 + 17;
        let mut symbol = Self {
            version,
            ecc,
            size,
            mask: 0,
            modules: vec![false; size * size],
            is_function: vec![false; size * size],
        };

        symbol.draw_function_patterns();

        let codewords = symbol.add_ecc_and_interleave(data_codewords);

        symbol.draw_codewords(&codewords);

        let mut min_penalty = usize::MAX;

        for mask in 0..8 {
            symbol.apply_mask(mask);
            symbol.draw_format_bits(mask);

            let penalty = symbol.penalty_score();

            if penalty < min_penalty {
                symbol.mask = mask;
                min_penalty = penalty;
            }

            symbol.apply_mask(mask);
        }

        symbol.apply_mask(symbol.mask);
        symbol.draw_format_bits(symbol.mask);

        symbol
    }

    /// Color of the module at column `x` and row `y`.
    fn module(&self, x: usize, y: usize) -> bool {
        self.modules[y * self.size + x]
    }

    /// Sets a module's color and marks it as a function module.
    fn set_function_module(&mut self, x: usize, y: usize, dark: bool) {
        let index = y * self.size + x;

        self.modules[index] = dark;
        self.is_function[index] = true;
    }

    /// Draws timing, finder, and alignment patterns plus reserved format and version areas.
    fn draw_function_patterns(&mut self) {
        for index in 0..self.size {
            self.set_function_module(6, index, index % 2 == 0);
            self.set_function_module(index, 6, index % 2 == 0);
        }

        self.draw_finder_pattern(3, 3);
        self.draw_finder_pattern(self.size - 4, 3);
        self.draw_finder_pattern(3, self.size - 4);

        let positions = alignment_positions(self.version);
        let last = positions.len().saturating_sub(1);

        for (column_index, &x) in positions.iter().enumerate() {
            for (row_index, &y) in positions.iter().enumerate() {
                let overlaps_finder = (column_index == 0 && (row_index == 0 || row_index == last))
                    || (column_index == last && row_index == 0);

                if !overlaps_finder {
                    self.draw_alignment_pattern(x, y);
                }
            }
        }

        self.draw_format_bits(0);
        self.draw_version();
    }

    /// Draws both copies of the format bits for this level and `mask`.
    fn draw_format_bits(&mut self, mask: u8) {
        let data = (self.ecc.format_bits() << 3) | u32::from(mask);
        let mut remainder = data;

        for _ in 0..10 {
            remainder = (remainder << 1) ^ ((remainder >> 9) * 0x537);
        }

        let bits = ((data << 10) | remainder) ^ 0x5412;
        let size = self.size;

        for index in 0..=5 {
            self.set_function_module(8, index, bit(bits, index));
        }

        self.set_function_module(8, 7, bit(bits, 6));
        self.set_function_module(8, 8, bit(bits, 7));
        self.set_function_module(7, 8, bit(bits, 8));

        for index in 9..15 {
            self.set_function_module(14 - index, 8, bit(bits, index));
        }

        for index in 0..8 {
            self.set_function_module(size - 1 - index, 8, bit(bits, index));
        }

        for index in 8..15 {
            self.set_function_module(8, size - 15 + index, bit(bits, index));
        }

        self.set_function_module(8, size - 8, true);
    }

    /// Draws both copies of the version bits, for versions 7 and up.
    fn draw_version(&mut self) {
        if self.version < 7 {
            return;
        }

        let version = u32::from(self.version);
        let mut remainder = version;

        for _ in 0..12 {
            remainder = (remainder << 1) ^ ((remainder >> 11) * 0x1F25);
        }

        let bits = (version << 12) | remainder;

        for index in 0..18 {
            let dark = bit(bits, index);
            let a = self.size - 11 + index % 3;
            let b = index / 3;

            self.set_function_module(a, b, dark);
            self.set_function_module(b, a, dark);
        }
    }

    /// Draws a finder pattern with its separator, centered on (`x`, `y`) and clipped to the
    /// symbol.
    fn draw_finder_pattern(&mut self, x: usize, y: usize) {
        for row in y.saturating_sub(4)..=(y + 4).min(self.size - 1) {
            for column in x.saturating_sub(4)..=(x + 4).min(self.size - 1) {
                let distance = column.abs_diff(x).max(row.abs_diff(y));

                self.set_function_module(column, row, distance != 2 && distance != 4);
            }
        }
    }

    /// Draws a 5x5 alignment pattern centered on (`x`, `y`).
    fn draw_alignment_pattern(&mut self, x: usize, y: usize) {
        for row in y - 2..=y + 2 {
            for column in x - 2..=x + 2 {
                let distance = column.abs_diff(x).max(row.abs_diff(y));

                self.set_function_module(column, row, distance != 1);
            }
        }
    }

    /// Splits data codewords into blocks, appends Reed-Solomon codewords, and interleaves them.
    fn add_ecc_and_interleave(&self, data: &[u8]) -> Vec<u8> {
        let row = self.ecc.ordinal();
        let column = usize::from(self.version);
        let num_blocks = usize::from(NUM_ERROR_CORRECTION_BLOCKS[row][column]);
        let block_ecc_len = usize::from(ECC_CODEWORDS_PER_BLOCK[row][column]);
        let raw_codewords = num_raw_data_modules(self.version) / 8;
        let num_short_blocks = num_blocks - raw_codewords % num_blocks;
        let short_block_len = raw_codewords / num_blocks;
        let short_data_len = short_block_len - block_ecc_len;
        let divisor = reed_solomon_divisor(block_ecc_len);
        let mut blocks = Vec::with_capacity(num_blocks);
        let mut remaining = data;

        for index in 0..num_blocks {
            let take = short_data_len + usize::from(index >= num_short_blocks);
            let (block_data, rest) = remaining.split_at(take.min(remaining.len()));
            let mut block = Vec::with_capacity(short_block_len + 1);

            remaining = rest;
            block.extend_from_slice(block_data);

            if index < num_short_blocks {
                block.push(0);
            }

            block.extend(reed_solomon_remainder(block_data, &divisor));
            blocks.push(block);
        }

        let mut result = Vec::with_capacity(raw_codewords);

        for index in 0..=short_block_len {
            for (block_index, block) in blocks.iter().enumerate() {
                if index != short_data_len || block_index >= num_short_blocks {
                    result.extend(block.get(index));
                }
            }
        }

        result
    }

    /// Places codeword bits in the zigzag data area, skipping function modules.
    fn draw_codewords(&mut self, codewords: &[u8]) {
        let total_bits = codewords.len() * 8;
        let mut bit_index = 0;
        let mut right = self.size - 1;

        loop {
            if right == 6 {
                right = 5;
            }

            let upward = ((right + 1) & 2) == 0;

            for vertical in 0..self.size {
                let y = if upward {
                    self.size - 1 - vertical
                } else {
                    vertical
                };

                for x in [right, right - 1] {
                    let index = y * self.size + x;

                    if !self.is_function[index] && bit_index < total_bits {
                        let byte = codewords[bit_index >> 3];

                        self.modules[index] = ((byte >> (7 - (bit_index & 7))) & 1) != 0;
                        bit_index += 1;
                    }
                }
            }

            if right < 3 {
                break;
            }

            right -= 2;
        }
    }

    /// Flips every data module selected by mask pattern `mask`. Applying it twice undoes it.
    fn apply_mask(&mut self, mask: u8) {
        for y in 0..self.size {
            for x in 0..self.size {
                let invert = match mask {
                    0 => (x + y) % 2 == 0,
                    1 => y % 2 == 0,
                    2 => x % 3 == 0,
                    3 => (x + y) % 3 == 0,
                    4 => (x / 3 + y / 2) % 2 == 0,
                    5 => x * y % 2 + x * y % 3 == 0,
                    6 => (x * y % 2 + x * y % 3) % 2 == 0,
                    // Mask 7: callers only pass masks 0 to 7.
                    _ => ((x + y) % 2 + x * y % 3) % 2 == 0,
                };
                let index = y * self.size + x;

                if invert && !self.is_function[index] {
                    self.modules[index] = !self.modules[index];
                }
            }
        }
    }

    /// Penalty score of the current modules; the mask with the lowest score wins.
    fn penalty_score(&self) -> usize {
        let size = self.size;
        let mut result = 0;

        for y in 0..size {
            result += self.line_penalty((0..size).map(|x| self.module(x, y)));
        }

        for x in 0..size {
            result += self.line_penalty((0..size).map(|y| self.module(x, y)));
        }

        for y in 0..size - 1 {
            for x in 0..size - 1 {
                let color = self.module(x, y);

                if color == self.module(x + 1, y)
                    && color == self.module(x, y + 1)
                    && color == self.module(x + 1, y + 1)
                {
                    result += PENALTY_N2;
                }
            }
        }

        let dark = self.modules.iter().filter(|&&dark| dark).count();
        let total = size * size;
        let steps = (dark * 20).abs_diff(total * 10).div_ceil(total);

        result + steps.saturating_sub(1) * PENALTY_N4
    }

    /// Run-length and finder-like penalties for one row or column.
    fn line_penalty(&self, line: impl Iterator<Item = bool>) -> usize {
        let mut result = 0;
        let mut run_color = false;
        let mut run_length = 0;
        let mut history = [0; 7];

        for color in line {
            if color == run_color {
                run_length += 1;

                match run_length.cmp(&5) {
                    Ordering::Less => {}
                    Ordering::Equal => result += PENALTY_N1,
                    Ordering::Greater => result += 1,
                }
            } else {
                self.add_run_history(run_length, &mut history);

                if !run_color {
                    result += count_finder_patterns(&history) * PENALTY_N3;
                }

                run_color = color;
                run_length = 1;
            }
        }

        result + self.terminate_run_history(run_color, run_length, &mut history) * PENALTY_N3
    }

    /// Ends a line's run history and counts finder-like patterns in it.
    fn terminate_run_history(
        &self,
        run_color: bool,
        mut run_length: usize,
        history: &mut [usize; 7],
    ) -> usize {
        if run_color {
            self.add_run_history(run_length, history);
            run_length = 0;
        }

        run_length += self.size;
        self.add_run_history(run_length, history);

        count_finder_patterns(history)
    }

    /// Pushes a run length to the front of the history, treating the first run as touching the
    /// light border.
    fn add_run_history(&self, mut run_length: usize, history: &mut [usize; 7]) {
        if history[0] == 0 {
            run_length += self.size;
        }

        history.rotate_right(1);
        history[0] = run_length;
    }
}

/// Counts finder-like `1:1:3:1:1` patterns (0, 1, or 2) right after a light run was added.
fn count_finder_patterns(history: &[usize; 7]) -> usize {
    let n = history[1];
    let core =
        n > 0 && history[2] == n && history[3] == n * 3 && history[4] == n && history[5] == n;

    usize::from(core && history[0] >= n * 4 && history[6] >= n)
        + usize::from(core && history[6] >= n * 4 && history[0] >= n)
}

/// Bit `index` of `value`.
const fn bit(value: u32, index: usize) -> bool {
    ((value >> index) & 1) != 0
}

/// Reed-Solomon generator polynomial of `degree`, highest coefficient first, leading 1 omitted.
fn reed_solomon_divisor(degree: usize) -> Vec<u8> {
    let mut result = vec![0; degree];
    let mut root = 1;

    if let Some(last) = result.last_mut() {
        *last = 1;
    }

    for _ in 0..degree {
        for index in 0..degree {
            let next = result.get(index + 1).copied().unwrap_or(0);

            result[index] = reed_solomon_multiply(result[index], root) ^ next;
        }

        root = reed_solomon_multiply(root, 2);
    }

    result
}

/// Reed-Solomon error correction codewords of `data` for `divisor`.
fn reed_solomon_remainder(data: &[u8], divisor: &[u8]) -> Vec<u8> {
    let mut result = vec![0; divisor.len()];

    for &byte in data {
        let factor = byte ^ result.first().copied().unwrap_or(0);

        result.rotate_left(1);

        if let Some(last) = result.last_mut() {
            *last = 0;
        }

        for (value, &coefficient) in result.iter_mut().zip(divisor) {
            *value ^= reed_solomon_multiply(coefficient, factor);
        }
    }

    result
}

/// Product of two elements of GF(2^8) modulo `x^8 + x^4 + x^3 + x^2 + 1`.
fn reed_solomon_multiply(x: u8, y: u8) -> u8 {
    let mut product: u8 = 0;

    for index in (0..8).rev() {
        let carry = product & 0x80 != 0;

        product <<= 1;

        if carry {
            product ^= 0x1D;
        }

        if ((y >> index) & 1) != 0 {
            product ^= x;
        }
    }

    product
}

#[cfg(test)]
mod tests {
    use super::{QrEncodeError, QrErrorCorrection, QrMatrix, encode_text, encode_uri_component};

    /// Encodes `value` at exactly `ecc`, like uqr's `encode(value, { ecc, border })`.
    fn encode_qr(
        value: &str,
        ecc: QrErrorCorrection,
        border: usize,
    ) -> Result<QrMatrix, QrEncodeError> {
        encode_text(value, ecc, false, border, 1)
    }

    /// Expected uqr 0.1.3 `encode` result, with rows drawn as `#` (dark) and `.` (light).
    struct Expected {
        /// Encoded text.
        value: &'static str,
        /// Requested error correction level.
        ecc: QrErrorCorrection,
        /// Quiet zone in modules.
        border: usize,
        /// Matrix size, quiet zone included.
        size: usize,
        /// Chosen version.
        version: u8,
        /// Chosen mask.
        mask: u8,
        /// Matrix rows.
        rows: &'static [&'static str],
    }

    // cspell:disable

    /// uqr `encode("0123456789", { ecc: "L", border: 1 })`.
    const NUMERIC_LOW_BORDER_1: Expected = Expected {
        value: "0123456789",
        ecc: QrErrorCorrection::Low,
        border: 1,
        size: 23,
        version: 1,
        mask: 3,
        rows: &[
            ".......................",
            ".#######.#.###.#######.",
            ".#.....#...##..#.....#.",
            ".#.###.#.##.#..#.###.#.",
            ".#.###.#.##..#.#.###.#.",
            ".#.###.#.#..#..#.###.#.",
            ".#.....#..####.#.....#.",
            ".#######.#.#.#.#######.",
            "............##.........",
            ".####..#.######..###.#.",
            "..##.##...#.####..##...",
            ".#..#..#...##.......#..",
            ".######.#.###..####.#..",
            ".###.###...#.#..#......",
            ".........#.##..#.....#.",
            ".#######....##..#..###.",
            ".#.....#..##....##...#.",
            ".#.###.#...#.#######.#.",
            ".#.###.#.#.##..#.##.#..",
            ".#.###.#.###.#.##......",
            ".#.....#.##...#...####.",
            ".#######.#....#..##.#..",
            ".......................",
        ],
    };

    /// uqr `encode("HELLO WORLD", { ecc: "Q", border: 4 })`.
    const ALPHANUMERIC_QUARTILE_BORDER_4: Expected = Expected {
        value: "HELLO WORLD",
        ecc: QrErrorCorrection::Quartile,
        border: 4,
        size: 29,
        version: 1,
        mask: 0,
        rows: &[
            ".............................",
            ".............................",
            ".............................",
            ".............................",
            "....#######.##....#######....",
            "....#.....#.#..#..#.....#....",
            "....#.###.#.#..##.#.###.#....",
            "....#.###.#.#.....#.###.#....",
            "....#.###.#.#.#...#.###.#....",
            "....#.....#...#...#.....#....",
            "....#######.#.#.#.#######....",
            "............#................",
            ".....##.#.##....#.#.#####....",
            ".....#......####....#...#....",
            "......##.###.##...#.##.......",
            ".....##.##.#..##.#.#.###.....",
            "....#...#.#.#.###.###.#.#....",
            "............##.#..#...#.#....",
            "....#######.#.#....#.##......",
            "....#.....#..#.##.##.#.......",
            "....#.###.#.#.#...#######....",
            "....#.###.#..#.#.#.#...#.....",
            "....#.###.#.#..#.###.#..#....",
            "....#.....#.#.####...#.##....",
            "....#######....#.###....#....",
            ".............................",
            ".............................",
            ".............................",
            ".............................",
        ],
    };

    /// uqr `encode` of a URL with CJK text and an emoji, `{ ecc: "M", border: 1 }`.
    const UTF8_MEDIUM_BORDER_1: Expected = Expected {
        value: "https://lumen.santi020k.com/日本語?name=Molina🌞",
        ecc: QrErrorCorrection::Medium,
        border: 1,
        size: 35,
        version: 4,
        mask: 2,
        rows: &[
            "...................................",
            ".#######..###..##.#.#...##.#######.",
            ".#.....#...#......#....#.#.#.....#.",
            ".#.###.#.#..##.#.#.##.###..#.###.#.",
            ".#.###.#.#..##..#..#.#.###.#.###.#.",
            ".#.###.#.###...###.#....#..#.###.#.",
            ".#.....#.###..##...##..#...#.....#.",
            ".#######.#.#.#.#.#.#.#.#.#.#######.",
            ".........#.#####.#.#.##............",
            ".#.#####..#.#.#...#.##.###.#####...",
            "....###.....#.#..####..##..##.##.#.",
            "...#####.##..###.##...##..##.#.#.#.",
            "...#.#...#....#..###..#....#.###...",
            ".##..#.#...##..#.#.....#.##.###.##.",
            ".##.#.#.#...#...#.##..#....#..#.##.",
            "...##.####.....#######....##.#.##..",
            ".##......########...####..##.##....",
            ".###.###.#.##..##.####.####.##...#.",
            "..#.##....##..##...##...#..##.###..",
            ".##..###..##..#.##.#.##.....##.#.#.",
            "..#.....####...###....##..#.####.#.",
            ".#.###.##.####.....###.##.#..##.#..",
            ".##..##.......#####...#.##.##....#.",
            ".#...#.####.###...#.#.#...####.##..",
            ".#....#.#...#.##.#.#..##.....#..#..",
            ".#.#.####..#.#.#..#....#.#####..#..",
            ".........##...##.#####...#...#.#.#.",
            ".#######..##...####....###.#.#.###.",
            ".#.....#.#..#..#.###.##.##...####..",
            ".#.###.#.##.###..#...#.#.######.#..",
            ".#.###.#.#..#..##..###..###..#..##.",
            ".#.###.#.#..###.######.######......",
            ".#.....#..#.#..##.....#...##.#.....",
            ".#######.###.##.#.#..#.####.#.###..",
            "...................................",
        ],
    };

    /// uqr `encode` of short UTF-8 text, `{ ecc: "H", border: 4 }`.
    const UTF8_HIGH_BORDER_4: Expected = Expected {
        value: "Molina🌞 日本",
        ecc: QrErrorCorrection::High,
        border: 4,
        size: 37,
        version: 3,
        mask: 2,
        rows: &[
            ".....................................",
            ".....................................",
            ".....................................",
            ".....................................",
            "....#######.#.##..##......#######....",
            "....#.....#.###.##.#..#.#.#.....#....",
            "....#.###.#.###....#.##...#.###.#....",
            "....#.###.#.....######....#.###.#....",
            "....#.###.#..###..#..###..#.###.#....",
            "....#.....#.##.#.#####....#.....#....",
            "....#######.#.#.#.#.#.#.#.#######....",
            "............#.#...#..####............",
            "......###.#.#..###.##..#.###..###....",
            "....#..##..#.##.####..#.##.#.#.##....",
            ".....##.####.#...#.#.#.#.#...#.......",
            "....#..#.#..#.###..##.###..#.##......",
            "......###.##.#.###.##.###.#...#.#....",
            ".....##..#...#.#.##.#.....#######....",
            "....##....#.#.#..#..#..#.#...####....",
            ".....#.###..###.#..#....#..#.#..#....",
            ".....##.#.#.##.##.#...####..#.#......",
            "....#.#..#....####...#......##.#.....",
            "....#.##..##.#.####.###.##..#.#......",
            "....#.#.##.##..##.#...#..#.#..#......",
            "....#..##.#...#..#.#....######.#.....",
            "............###..##...#.#...###......",
            "....#######...###.##....#.#.#..##....",
            "....#.....#..#....###...#...##.##....",
            "....#.###.#.#...#...#########.#......",
            "....#.###.#.####.....#.####..##......",
            "....#.###.#.#..##....#.##..##..#.....",
            "....#.....#...#.#..#..#...###.##.....",
            "....#######...#####.#.#####...#......",
            ".....................................",
            ".....................................",
            ".....................................",
            ".....................................",
        ],
    };

    /// uqr `encode("")`: empty text still encodes as a version 1 symbol.
    const EMPTY_LOW_BORDER_1: Expected = Expected {
        value: "",
        ecc: QrErrorCorrection::Low,
        border: 1,
        size: 23,
        version: 1,
        mask: 7,
        rows: &[
            ".......................",
            ".#######..#.##.#######.",
            ".#.....#.##.#..#.....#.",
            ".#.###.#.##..#.#.###.#.",
            ".#.###.#..#.#..#.###.#.",
            ".#.###.#.#...#.#.###.#.",
            ".#.....#.#..##.#.....#.",
            ".#######.#.#.#.#######.",
            ".........#####.........",
            ".##.#..##.##...###.##..",
            "..####..#.#....#...#...",
            ".#######.##..##.....##.",
            "...##...##.##.....##.#.",
            ".......#.##..#.#.#.#.#.",
            ".........#..#...###....",
            ".#######.#.#..#.#..###.",
            ".#.....#..#.###.###.##.",
            ".#.###.#...##..#####...",
            ".#.###.#.####.....####.",
            ".#.###.#..##.#...#...#.",
            ".#.....#.#.#..##.#.#...",
            ".#######.#####...###...",
            ".......................",
        ],
    };

    // cspell:enable

    /// Draws a matrix as one string per row, `#` for dark and `.` for light.
    fn draw(matrix: &QrMatrix) -> Vec<String> {
        matrix
            .modules
            .iter()
            .map(|row| {
                row.iter()
                    .map(|&dark| if dark { '#' } else { '.' })
                    .collect()
            })
            .collect()
    }

    /// Asserts that `encode_qr` reproduces an expected uqr result exactly.
    fn assert_matches_uqr(expected: &Expected) {
        let actual = encode_qr(expected.value, expected.ecc, expected.border)
            .map(|matrix| (matrix.size, matrix.version, matrix.mask, draw(&matrix)));
        let rows = expected.rows.iter().map(|&row| row.to_owned()).collect();

        assert_eq!(
            actual,
            Ok((expected.size, expected.version, expected.mask, rows)),
            "{:?}",
            expected.value
        );
    }

    /// Numeric text matches uqr with low error correction and a one-module border.
    #[test]
    fn numeric_text_matches_uqr() {
        assert_matches_uqr(&NUMERIC_LOW_BORDER_1);
    }

    /// Alphanumeric text matches uqr with quartile error correction and a four-module border.
    #[test]
    fn alphanumeric_text_matches_uqr() {
        assert_matches_uqr(&ALPHANUMERIC_QUARTILE_BORDER_4);
    }

    /// Multi-byte UTF-8 text uses byte mode and matches uqr.
    #[test]
    fn utf8_text_matches_uqr() {
        assert_matches_uqr(&UTF8_MEDIUM_BORDER_1);
        assert_matches_uqr(&UTF8_HIGH_BORDER_4);
    }

    /// Empty text encodes as a version 1 symbol, as in uqr.
    #[test]
    fn empty_text_matches_uqr() {
        assert_matches_uqr(&EMPTY_LOW_BORDER_1);
    }

    /// `encode_uri_component` matches JavaScript's `encodeURIComponent`.
    #[test]
    fn uri_component_encoding_matches_javascript() {
        let cases = [
            ("", ""),
            ("a b&c/d?e=f#g", "a%20b%26c%2Fd%3Fe%3Df%23g"),
            ("-_.!~*'()", "-_.!~*'()"),
            ("日本語🌞", "%E6%97%A5%E6%9C%AC%E8%AA%9E%F0%9F%8C%9E"),
            (
                "<b title=\"x\">%,;:@$+=\n\t",
                "%3Cb%20title%3D%22x%22%3E%25%2C%3B%3A%40%24%2B%3D%0A%09",
            ),
        ];

        for (value, expected) in cases {
            assert_eq!(encode_uri_component(value), expected, "{value:?}");
        }
    }

    /// Boosting the error correction level picks the same symbol uqr does, which equals a plain
    /// encode at the boosted level.
    #[test]
    fn boosted_error_correction_matches_uqr() {
        let cases = [
            (
                "HELLO WORLD",
                QrErrorCorrection::Low,
                QrErrorCorrection::Quartile,
                1,
                0,
            ),
            (
                "Molina🌞 日本",
                QrErrorCorrection::Medium,
                QrErrorCorrection::Quartile,
                2,
                1,
            ),
            (
                "0123456789",
                QrErrorCorrection::Medium,
                QrErrorCorrection::High,
                1,
                6,
            ),
            (
                "https://lumen.santi020k.com/日本語?name=Molina🌞",
                QrErrorCorrection::Low,
                QrErrorCorrection::Low,
                3,
                7,
            ),
        ];

        for (value, requested, boosted, version, mask) in cases {
            let actual = encode_text(value, requested, true, 1, 1);

            assert_eq!(actual, encode_qr(value, boosted, 1), "{value:?}");
            assert_eq!(
                actual.map(|matrix| (matrix.version, matrix.mask)),
                Ok((version, mask)),
                "{value:?}"
            );
        }
    }

    /// A zero border returns the bare symbol, like uqr's `addBorder` with `border: 0`.
    #[test]
    fn zero_border_returns_bare_symbol() {
        let bare = encode_qr("HELLO WORLD", QrErrorCorrection::Quartile, 0).map(|matrix| {
            let rows = draw(&matrix);

            (matrix.size, rows)
        });
        let inner = ALPHANUMERIC_QUARTILE_BORDER_4.rows[4..25]
            .iter()
            .map(|row| row[4..25].to_owned())
            .collect();

        assert_eq!(bare, Ok((21, inner)));
    }

    /// Inputs at the largest capacity of each mode encode at version 40, as in uqr.
    #[test]
    fn largest_inputs_encode_like_uqr() {
        let cases = [
            ("1".repeat(3000), QrErrorCorrection::Low, 25, 2),
            ("1".repeat(7089), QrErrorCorrection::Low, 40, 2),
            ("1".repeat(3057), QrErrorCorrection::High, 40, 2),
            ("A".repeat(4296), QrErrorCorrection::Low, 40, 2),
            ("a".repeat(2953), QrErrorCorrection::Low, 40, 1),
        ];

        for (value, ecc, version, mask) in cases {
            let actual = encode_qr(&value, ecc, 1).map(|matrix| (matrix.version, matrix.mask));

            assert_eq!(actual, Ok((version, mask)), "{} x {ecc:?}", value.len());
        }
    }

    /// Inputs one character past each capacity fail where uqr throws `Data too long`.
    #[test]
    fn inputs_past_capacity_fail_like_uqr() {
        let cases = [
            ("1".repeat(7090), QrErrorCorrection::Low),
            ("1".repeat(3058), QrErrorCorrection::High),
            ("A".repeat(4297), QrErrorCorrection::Low),
            ("a".repeat(2954), QrErrorCorrection::Low),
            ("🌞".repeat(739), QrErrorCorrection::Low),
        ];

        for (value, ecc) in cases {
            assert_eq!(
                encode_qr(&value, ecc, 1),
                Err(QrEncodeError::DataTooLong),
                "{} bytes",
                value.len()
            );
        }
    }

    /// Adversarially long inputs are rejected by their byte length before any encoding work.
    #[test]
    fn adversarial_lengths_are_rejected() {
        for value in [
            "x".repeat(100_000),
            "🌞".repeat(3000),
            "1".repeat(1_000_000),
        ] {
            assert_eq!(
                encode_qr(&value, QrErrorCorrection::Low, 1),
                Err(QrEncodeError::DataTooLong)
            );
        }
    }

    /// Quiet zones up to 256 modules are accepted and wider ones are rejected.
    #[test]
    fn border_width_is_bounded() {
        assert_eq!(
            encode_qr("A", QrErrorCorrection::Low, 256).map(|matrix| matrix.size),
            Ok(533)
        );
        assert_eq!(
            encode_qr("A", QrErrorCorrection::Low, 257),
            Err(QrEncodeError::BorderTooLarge)
        );
        assert_eq!(
            encode_qr("A", QrErrorCorrection::Low, usize::MAX),
            Err(QrEncodeError::BorderTooLarge)
        );
    }

    /// A minimum version makes the symbol larger without changing the text, like uqr's `minVersion`.
    #[test]
    fn minimum_version_grows_the_symbol() {
        let version = |min| {
            encode_text("Lumen", QrErrorCorrection::High, true, 0, min).map(|matrix| matrix.version)
        };

        assert_eq!(version(1), Ok(1));
        assert_eq!(version(3), Ok(3));
    }

    /// The default error correction level is low, like uqr's `ecc: "L"` default.
    #[test]
    fn default_error_correction_is_low() {
        assert_eq!(QrErrorCorrection::default(), QrErrorCorrection::Low);
    }
}
