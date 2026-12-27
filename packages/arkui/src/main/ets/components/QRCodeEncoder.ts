/**
 * Offline QR encoder adapted from uqr 0.1.3 (Project Nayuki / Anthony Fu).
 * https://github.com/unjs/uqr/tree/v0.1.3
 * Adaptations: explicit ArkTS types and checked indexing; only matrix generation retained.
 * MIT License
 *
 * Copyright (c) Project Nayuki
 * Copyright (c) 2023 Anthony Fu <https://github.com/antfu>
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
enum QrCodeDataType {
  Border = -1,
  Data = 0,
  Function = 1,
  Position = 2,
  Timing = 3,
  Alignment = 4
}
const LOW = [0, 1]
const MEDIUM = [1, 0]
const QUARTILE = [2, 3]
const HIGH = [3, 2]
const NUMERIC_REGEX = /^\d*$/
const ALPHANUMERIC_REGEX = /^[A-Z0-9 $%*+./:-]*$/
const ALPHANUMERIC_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'
const MIN_VERSION = 1
const MAX_VERSION = 40
const PENALTY_N1 = 3
const PENALTY_N2 = 3
const PENALTY_N3 = 40
const PENALTY_N4 = 10
const ECC_CODEWORDS_PER_BLOCK = [
  // Version: (note that index 0 is for padding, and is set to an illegal value)
  // 0,  1,  2,  3,  4,  5,  6,  7,  8,  9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40    Error correction level
  [
    -1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30
  ],
  // Low
  [
    -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28,
    28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28
  ],
  // Medium
  [
    -1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30
  ],
  // Quartile
  [
    -1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30
  ]
  // High
]
const NUM_ERROR_CORRECTION_BLOCKS = [
  // Version: (note that index 0 is for padding, and is set to an illegal value)
  // 0, 1, 2, 3, 4, 5, 6, 7, 8, 9,10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40    Error correction level
  [
    -1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19,
    19, 20, 21, 22, 24, 25
  ],
  // Low
  [
    -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31,
    33, 35, 37, 38, 40, 43, 45, 47, 49
  ],
  // Medium
  [
    -1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43,
    45, 48, 51, 53, 56, 59, 62, 65, 68
  ],
  // Quartile
  [
    -1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48,
    51, 54, 57, 60, 63, 66, 70, 74, 77, 81
  ]
  // High
]
class QrCode {
  version: number
  ecc: number[]
  /* -- Constructor (low level) and fields -- */
  // Creates a new QR Code with the given version number,
  // error correction level, data codeword bytes, and mask number.
  // This is a low-level API that most users should not use directly.
  // A mid-level API is the encodeSegments() function.
  constructor(version: number, ecc: number[], dataCodewords: number[], msk: number) {
    this.version = version
    this.ecc = ecc
    if (version < MIN_VERSION || version > MAX_VERSION) throw new RangeError('Version value out of range')
    if (msk < -1 || msk > 7) throw new RangeError('Mask value out of range')
    this.size = version * 4 + 17
    const row: boolean[] = Array.from({ length: this.size }, () => false)
    for (let i = 0; i < this.size; i++) {
      this.modules.push(row.slice())
      this.types.push(row.map(() => 0))
    }
    this.drawFunctionPatterns()
    const allCodewords = this.addEccAndInterleave(dataCodewords)
    this.drawCodewords(allCodewords)
    let selectedMask = msk
    if (selectedMask === -1) {
      let minPenalty = 1e9
      for (let i = 0; i < 8; i++) {
        this.applyMask(i)
        this.drawFormatBits(i)
        const penalty = this.getPenaltyScore()
        if (penalty < minPenalty) {
          selectedMask = i
          minPenalty = penalty
        }
        this.applyMask(i)
      }
    }
    this.mask = selectedMask
    this.applyMask(selectedMask)
    this.drawFormatBits(selectedMask)
  }
  /* -- Fields -- */
  // The width and height of this QR Code, measured in modules, between
  // 21 and 177 (inclusive). This is equal to version * 4 + 17.
  size: number
  // The index of the mask pattern used in this QR Code, which is between 0 and 7 (inclusive).
  // Even if a QR Code is created with automatic masking requested (mask = -1),
  // the resulting object still has a mask value between 0 and 7.
  mask: number
  // The modules of this QR Code (false = light, true = dark).
  // Immutable after constructor finishes. Accessed through getModule().
  modules: boolean[][] = []
  types: number[][] = []
  /* -- Accessor methods -- */
  // Returns the color of the module (pixel) at the given coordinates, which is false
  // for light or true for dark. The top left corner has the coordinates (x=0, y=0).
  // If the given coordinates are out of bounds, then false (light) is returned.
  getModule(x: number, y: number): boolean {
    return x >= 0 && x < this.size && y >= 0 && y < this.size && qrItem(qrItem(this.modules, y), x)
  }
  /* -- Private helper methods for constructor: Drawing function modules -- */
  // Reads this object's version field, and draws and marks all function modules.
  drawFunctionPatterns(): void {
    for (let i = 0; i < this.size; i++) {
      this.setFunctionModule(6, i, i % 2 === 0, QrCodeDataType.Timing)
      this.setFunctionModule(i, 6, i % 2 === 0, QrCodeDataType.Timing)
    }
    this.drawFinderPattern(3, 3)
    this.drawFinderPattern(this.size - 4, 3)
    this.drawFinderPattern(3, this.size - 4)
    const alignPatPos = this.getAlignmentPatternPositions()
    const numAlign = alignPatPos.length
    for (let i = 0; i < numAlign; i++) {
      for (let j = 0; j < numAlign; j++) {
        if (!((i === 0 && j === 0) || (i === 0 && j === numAlign - 1) || (i === numAlign - 1 && j === 0)))
          this.drawAlignmentPattern(qrItem(alignPatPos, i), qrItem(alignPatPos, j))
      }
    }
    this.drawFormatBits(0)
    this.drawVersion()
  }
  // Draws two copies of the format bits (with its own error correction code)
  // based on the given mask and this object's error correction level field.
  drawFormatBits(mask: number): void {
    const data = (qrItem(this.ecc, 1) << 3) | mask
    let rem = data
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 1335)
    const bits = ((data << 10) | rem) ^ 21522
    for (let i = 0; i <= 5; i++) this.setFunctionModule(8, i, getBit(bits, i))
    this.setFunctionModule(8, 7, getBit(bits, 6))
    this.setFunctionModule(8, 8, getBit(bits, 7))
    this.setFunctionModule(7, 8, getBit(bits, 8))
    for (let i = 9; i < 15; i++) this.setFunctionModule(14 - i, 8, getBit(bits, i))
    for (let i = 0; i < 8; i++) this.setFunctionModule(this.size - 1 - i, 8, getBit(bits, i))
    for (let i = 8; i < 15; i++) this.setFunctionModule(8, this.size - 15 + i, getBit(bits, i))
    this.setFunctionModule(8, this.size - 8, true)
  }
  // Draws two copies of the version bits (with its own error correction code),
  // based on this object's version field, iff 7 <= version <= 40.
  drawVersion(): void {
    if (this.version < 7) return
    let rem = this.version
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 7973)
    const bits = (this.version << 12) | rem
    for (let i = 0; i < 18; i++) {
      const color = getBit(bits, i)
      const a = this.size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      this.setFunctionModule(a, b, color)
      this.setFunctionModule(b, a, color)
    }
  }
  // Draws a 9*9 finder pattern including the border separator,
  // with the center module at (x, y). Modules can be out of bounds.
  drawFinderPattern(x: number, y: number): void {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy))
        const xx = x + dx
        const yy = y + dy
        if (xx >= 0 && xx < this.size && yy >= 0 && yy < this.size)
          this.setFunctionModule(xx, yy, dist !== 2 && dist !== 4, QrCodeDataType.Position)
      }
    }
  }
  // Draws a 5*5 alignment pattern, with the center module
  // at (x, y). All modules must be in bounds.
  drawAlignmentPattern(x: number, y: number): void {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        this.setFunctionModule(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1, QrCodeDataType.Alignment)
      }
    }
  }
  // Sets the color of a module and marks it as a function module.
  // Only used by the constructor. Coordinates must be in bounds.
  setFunctionModule(x: number, y: number, isDark: boolean, type: number = QrCodeDataType.Function): void {
    qrItem(this.modules, y)[x] = isDark
    qrItem(this.types, y)[x] = type
  }
  /* -- Private helper methods for constructor: Codewords and masking -- */
  // Returns a new byte string representing the given data with the appropriate error correction
  // codewords appended to it, based on this object's version and error correction level.
  addEccAndInterleave(data: number[]): number[] {
    const ver = this.version
    const ecl = this.ecc
    if (data.length !== getNumDataCodewords(ver, ecl)) throw new RangeError('Invalid argument')
    const numBlocks = qrItem(qrItem(NUM_ERROR_CORRECTION_BLOCKS, qrItem(ecl, 0)), ver)
    const blockEccLen = qrItem(qrItem(ECC_CODEWORDS_PER_BLOCK, qrItem(ecl, 0)), ver)
    const rawCodewords = Math.floor(getNumRawDataModules(ver) / 8)
    const numShortBlocks = numBlocks - (rawCodewords % numBlocks)
    const shortBlockLen = Math.floor(rawCodewords / numBlocks)
    const blocks: number[][] = []
    const rsDiv = reedSolomonComputeDivisor(blockEccLen)
    for (let i = 0, k = 0; i < numBlocks; i++) {
      const dat = data.slice(k, k + shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1))
      k += dat.length
      const ecc = reedSolomonComputeRemainder(dat, rsDiv)
      if (i < numShortBlocks) dat.push(0)
      blocks.push(dat.concat(ecc))
    }
    const result: number[] = []
    for (let i = 0; i < qrItem(blocks, 0).length; i++) {
      blocks.forEach((block, j) => {
        if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) result.push(qrItem(block, i))
      })
    }
    return result
  }
  // Draws the given sequence of 8-bit codewords (data and error correction) onto the entire
  // data area of this QR Code. Function modules need to be marked off before this is called.
  drawCodewords(data: number[]): void {
    if (data.length !== Math.floor(getNumRawDataModules(this.version) / 8)) throw new RangeError('Invalid argument')
    let i = 0
    for (let right = this.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5
      for (let vert = 0; vert < this.size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j
          const upward = ((right + 1) & 2) === 0
          const y = upward ? this.size - 1 - vert : vert
          if (!qrItem(qrItem(this.types, y), x) && i < data.length * 8) {
            qrItem(this.modules, y)[x] = getBit(qrItem(data, i >>> 3), 7 - (i & 7))
            i++
          }
        }
      }
    }
  }
  // XORs the codeword modules in this QR Code with the given mask pattern.
  // The function modules must be marked and the codeword bits must be drawn
  // before masking. Due to the arithmetic of XOR, calling applyMask() with
  // the same mask value a second time will undo the mask. A final well-formed
  // QR Code needs exactly one (not zero, two, etc.) mask applied.
  applyMask(mask: number): void {
    if (mask < 0 || mask > 7) throw new RangeError('Mask value out of range')
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        let invert: boolean
        switch (mask) {
          case 0:
            invert = (x + y) % 2 === 0
            break
          case 1:
            invert = y % 2 === 0
            break
          case 2:
            invert = x % 3 === 0
            break
          case 3:
            invert = (x + y) % 3 === 0
            break
          case 4:
            invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0
            break
          case 5:
            invert = ((x * y) % 2) + ((x * y) % 3) === 0
            break
          case 6:
            invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0
            break
          case 7:
            invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
            break
          default:
            throw new Error('Unreachable')
        }
        if (!qrItem(qrItem(this.types, y), x) && invert)
          qrItem(this.modules, y)[x] = !qrItem(qrItem(this.modules, y), x)
      }
    }
  }
  // Calculates and returns the penalty score based on state of this QR Code's current modules.
  // This is used by the automatic mask choice algorithm to find the mask pattern that yields the lowest score.
  getPenaltyScore(): number {
    let result = 0
    for (let y = 0; y < this.size; y++) {
      let runColor = false
      let runX = 0
      const runHistory = [0, 0, 0, 0, 0, 0, 0]
      for (let x = 0; x < this.size; x++) {
        if (qrItem(qrItem(this.modules, y), x) === runColor) {
          runX++
          if (runX === 5) result += PENALTY_N1
          else if (runX > 5) result++
        } else {
          this.finderPenaltyAddHistory(runX, runHistory)
          if (!runColor) result += this.finderPenaltyCountPatterns(runHistory) * PENALTY_N3
          runColor = qrItem(qrItem(this.modules, y), x)
          runX = 1
        }
      }
      result += this.finderPenaltyTerminateAndCount(runColor, runX, runHistory) * PENALTY_N3
    }
    for (let x = 0; x < this.size; x++) {
      let runColor = false
      let runY = 0
      const runHistory = [0, 0, 0, 0, 0, 0, 0]
      for (let y = 0; y < this.size; y++) {
        if (qrItem(qrItem(this.modules, y), x) === runColor) {
          runY++
          if (runY === 5) result += PENALTY_N1
          else if (runY > 5) result++
        } else {
          this.finderPenaltyAddHistory(runY, runHistory)
          if (!runColor) result += this.finderPenaltyCountPatterns(runHistory) * PENALTY_N3
          runColor = qrItem(qrItem(this.modules, y), x)
          runY = 1
        }
      }
      result += this.finderPenaltyTerminateAndCount(runColor, runY, runHistory) * PENALTY_N3
    }
    for (let y = 0; y < this.size - 1; y++) {
      for (let x = 0; x < this.size - 1; x++) {
        const color = qrItem(qrItem(this.modules, y), x)
        if (
          color === qrItem(qrItem(this.modules, y), x + 1) &&
          color === qrItem(qrItem(this.modules, y + 1), x) &&
          color === qrItem(qrItem(this.modules, y + 1), x + 1)
        ) {
          result += PENALTY_N2
        }
      }
    }
    let dark = 0
    for (const row of this.modules) dark = row.reduce((sum, color) => sum + (color ? 1 : 0), dark)
    const total = this.size * this.size
    const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1
    result += k * PENALTY_N4
    return result
  }
  /* -- Private helper functions -- */
  // Returns an ascending list of positions of alignment patterns for this version number.
  // Each position is in the range [0,177), and are used on both the x and y axes.
  // This could be implemented as lookup table of 40 variable-length lists of integers.
  getAlignmentPatternPositions(): number[] {
    if (this.version === 1) {
      return []
    }

    const numAlign = Math.floor(this.version / 7) + 2
    const step = this.version === 32 ? 26 : Math.ceil((this.version * 4 + 4) / (numAlign * 2 - 2)) * 2
    const result = [6]
    for (let pos = this.size - 7; result.length < numAlign; pos -= step) result.splice(1, 0, pos)
    return result
  }
  // Can only be called immediately after a light run is added, and
  // returns either 0, 1, or 2. A helper function for getPenaltyScore().
  finderPenaltyCountPatterns(runHistory: number[]): number {
    const n = qrItem(runHistory, 1)
    const core =
      n > 0 &&
      qrItem(runHistory, 2) === n &&
      qrItem(runHistory, 3) === n * 3 &&
      qrItem(runHistory, 4) === n &&
      qrItem(runHistory, 5) === n
    return (
      (core && qrItem(runHistory, 0) >= n * 4 && qrItem(runHistory, 6) >= n ? 1 : 0) +
      (core && qrItem(runHistory, 6) >= n * 4 && qrItem(runHistory, 0) >= n ? 1 : 0)
    )
  }
  // Must be called at the end of a line (row or column) of modules. A helper function for getPenaltyScore().
  finderPenaltyTerminateAndCount(currentRunColor: boolean, currentRunLength: number, runHistory: number[]): number {
    let runLength = currentRunLength
    if (currentRunColor) {
      this.finderPenaltyAddHistory(runLength, runHistory)
      runLength = 0
    }
    runLength += this.size
    this.finderPenaltyAddHistory(runLength, runHistory)
    return this.finderPenaltyCountPatterns(runHistory)
  }
  // Pushes the given value to the front and drops the last value. A helper function for getPenaltyScore().
  finderPenaltyAddHistory(currentRunLength: number, runHistory: number[]): void {
    let runLength = currentRunLength
    if (qrItem(runHistory, 0) === 0) runLength += this.size
    runHistory.pop()
    runHistory.unshift(runLength)
  }
}
function appendBits(val: number, len: number, bb: number[]): void {
  if (len < 0 || len > 31 || val >>> len !== 0) throw new RangeError('Value out of range')
  for (let i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1)
}
function getBit(x: number, i: number): boolean {
  return ((x >>> i) & 1) !== 0
}
class QrSegment {
  mode: number[]
  numChars: number
  bitData: number[]
  // Creates a new QR Code segment with the given attributes and data.
  // The character count (numChars) must agree with the mode and the bit buffer length,
  // but the constraint isn't checked. The given bit buffer is cloned and stored.
  constructor(mode: number[], numChars: number, bitData: number[]) {
    this.mode = mode
    this.numChars = numChars
    this.bitData = bitData
    if (numChars < 0) throw new RangeError('Invalid argument')
    this.bitData = bitData.slice()
  }
  /* -- Methods -- */
  // Returns a new copy of the data bits of this segment.
  getData(): number[] {
    return this.bitData.slice()
  }
}
const MODE_NUMERIC = [1, 10, 12, 14]
const MODE_ALPHANUMERIC = [2, 9, 11, 13]
const MODE_BYTE = [4, 8, 16, 16]
function numCharCountBits(mode: number[], ver: number): number {
  return qrItem(mode, Math.floor((ver + 7) / 17) + 1)
}
function makeBytes(data: number[]): QrSegment {
  const bb: number[] = []
  for (const b of data) appendBits(b, 8, bb)
  return new QrSegment(MODE_BYTE, data.length, bb)
}
function makeNumeric(digits: string): QrSegment {
  if (!isNumeric(digits)) throw new RangeError('String contains non-numeric characters')
  const bb: number[] = []
  for (let i = 0; i < digits.length; ) {
    const n = Math.min(digits.length - i, 3)
    appendBits(Number.parseInt(digits.slice(i, i + n), 10), n * 3 + 1, bb)
    i += n
  }
  return new QrSegment(MODE_NUMERIC, digits.length, bb)
}
function makeAlphanumeric(text: string): QrSegment {
  if (!isAlphanumeric(text)) throw new RangeError('String contains unsupported characters in alphanumeric mode')
  const bb: number[] = []
  let i: number
  for (i = 0; i + 2 <= text.length; i += 2) {
    let temp = ALPHANUMERIC_CHARSET.indexOf(text.charAt(i)) * 45
    temp += ALPHANUMERIC_CHARSET.indexOf(text.charAt(i + 1))
    appendBits(temp, 11, bb)
  }
  if (i < text.length) appendBits(ALPHANUMERIC_CHARSET.indexOf(text.charAt(i)), 6, bb)
  return new QrSegment(MODE_ALPHANUMERIC, text.length, bb)
}
function makeSegments(text: string): QrSegment[] {
  if (text === '') return []
  if (isNumeric(text)) return [makeNumeric(text)]
  if (isAlphanumeric(text)) return [makeAlphanumeric(text)]

  return [makeBytes(toUtf8ByteArray(text))]
}
function isNumeric(text: string): boolean {
  return NUMERIC_REGEX.test(text)
}
function isAlphanumeric(text: string): boolean {
  return ALPHANUMERIC_REGEX.test(text)
}
function getTotalBits(segments: QrSegment[], version: number): number {
  let result = 0
  for (const seg of segments) {
    const characterCountBits = numCharCountBits(seg.mode, version)
    if (seg.numChars >= 1 << characterCountBits) return Number.POSITIVE_INFINITY
    result += 4 + characterCountBits + seg.bitData.length
  }
  return result
}
function toUtf8ByteArray(str: string): number[] {
  const encoded = encodeURI(str)
  const result: number[] = []
  for (let i = 0; i < encoded.length; i++) {
    if (encoded.charAt(i) === '%') {
      result.push(Number.parseInt(encoded.slice(i + 1, i + 3), 16))
      i += 2
    } else {
      result.push(encoded.charCodeAt(i))
    }
  }
  return result
}
function getNumRawDataModules(ver: number): number {
  if (ver < MIN_VERSION || ver > MAX_VERSION) throw new RangeError('Version number out of range')
  let result = (16 * ver + 128) * ver + 64
  if (ver >= 2) {
    const numAlign = Math.floor(ver / 7) + 2
    result -= (25 * numAlign - 10) * numAlign - 55
    if (ver >= 7) result -= 36
  }
  return result
}
function getNumDataCodewords(ver: number, ecl: number[]): number {
  return (
    Math.floor(getNumRawDataModules(ver) / 8) -
    qrItem(qrItem(ECC_CODEWORDS_PER_BLOCK, qrItem(ecl, 0)), ver) *
      qrItem(qrItem(NUM_ERROR_CORRECTION_BLOCKS, qrItem(ecl, 0)), ver)
  )
}
function reedSolomonComputeDivisor(degree: number): number[] {
  if (degree < 1 || degree > 255) throw new RangeError('Degree out of range')
  const result: number[] = []
  for (let i = 0; i < degree - 1; i++) result.push(0)
  result.push(1)
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = reedSolomonMultiply(qrItem(result, j), root)
      if (j + 1 < result.length) result[j] = qrItem(result, j) ^ qrItem(result, j + 1)
    }
    root = reedSolomonMultiply(root, 2)
  }
  return result
}
function reedSolomonComputeRemainder(data: number[], divisor: number[]): number[] {
  const result = divisor.map(_ => 0)
  for (const b of data) {
    const leading = result.shift()
    if (leading === undefined) throw new RangeError('Invalid QR divisor')
    const factor = b ^ leading
    result.push(0)
    divisor.forEach((coefficient, i) => {
      result[i] = qrItem(result, i) ^ reedSolomonMultiply(coefficient, factor)
    })
  }
  return result
}
function reedSolomonMultiply(x: number, y: number): number {
  if (x >>> 8 !== 0 || y >>> 8 !== 0) throw new RangeError('Byte out of range')
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 285)
    z ^= ((y >>> i) & 1) * x
  }
  return z
}
function encodeSegments(
  segments: QrSegment[],
  ecl: number[],
  minVersion = 1,
  maxVersion = 40,
  mask = -1,
  boostEcl = false
): QrCode {
  if (!(MIN_VERSION <= minVersion && minVersion <= maxVersion && maxVersion <= MAX_VERSION) || mask < -1 || mask > 7) {
    throw new RangeError('Invalid value')
  }
  let version: number
  let dataUsedBits: number
  for (version = minVersion; ; version++) {
    const dataCapacityBits2 = getNumDataCodewords(version, ecl) * 8
    const usedBits = getTotalBits(segments, version)
    if (usedBits <= dataCapacityBits2) {
      dataUsedBits = usedBits
      break
    }
    if (version >= maxVersion) throw new RangeError('Data too long')
  }
  let errorCorrection = ecl
  for (const newEcl of [MEDIUM, QUARTILE, HIGH]) {
    if (boostEcl && dataUsedBits <= getNumDataCodewords(version, newEcl) * 8) errorCorrection = newEcl
  }
  const bb: number[] = []
  for (const seg of segments) {
    appendBits(qrItem(seg.mode, 0), 4, bb)
    appendBits(seg.numChars, numCharCountBits(seg.mode, version), bb)
    for (const b of seg.getData()) bb.push(b)
  }
  const dataCapacityBits = getNumDataCodewords(version, errorCorrection) * 8
  appendBits(0, Math.min(4, dataCapacityBits - bb.length), bb)
  appendBits(0, (8 - (bb.length % 8)) % 8, bb)
  for (let padByte = 236; bb.length < dataCapacityBits; padByte ^= 236 ^ 17) appendBits(padByte, 8, bb)
  const dataCodewords = Array.from({ length: Math.ceil(bb.length / 8) }, () => 0)
  bb.forEach((b, i) => {
    dataCodewords[i >>> 3] = qrItem(dataCodewords, i >>> 3) | (b << (7 - (i & 7)))
  })
  return new QrCode(version, errorCorrection, dataCodewords, mask)
}
/** Internal adapter: versions 1–40, fixed correction, automatic mask, exact module border. */
export function encodeLumenQRModules(
  value: string,
  correction: number,
  quietZone: number,
  minimumVersion = 1
): boolean[][] {
  const levels: number[][] = [LOW, MEDIUM, QUARTILE, HIGH]
  const qr = encodeSegments(makeSegments(value), qrItem(levels, correction), minimumVersion)
  const size = qr.size + quietZone * 2
  const result: boolean[][] = []
  for (let y = 0; y < size; y++) {
    const row: boolean[] = []
    for (let x = 0; x < size; x++) row.push(qr.getModule(x - quietZone, y - quietZone))
    result.push(row)
  }
  return result
}

function qrItem<T>(items: T[], index: number): T {
  const item = items[index]
  if (item === undefined) throw new RangeError('Invalid QR array index')
  return item
}
