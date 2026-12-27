/*
 * Version 3-H QR encoder for short logo payloads, ported from Lumen's ArkUI QRCodeEncoder.ts,
 * which adapts uqr 0.1.3 (Project Nayuki / Anthony Fu). https://github.com/unjs/uqr/tree/v0.1.3
 * Adaptations: fixed version 3 and high correction, numeric, alphanumeric or UTF-8 byte mode.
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

/// A version 3, high-correction matrix with `quietZone` light modules on each side, or nil when the
/// value is empty or does not fit. Core Image picks versions 1 or 2 for very short values, which
/// leave no room for a logo; this keeps the logo layout available for them.
func lumenQRLogoMatrix(_ value: String, quietZone: Int) -> [[Bool]]? {
    // Version 3-H holds at most 58 digits, so longer input can be rejected before encoding.
    guard !value.isEmpty, value.utf8.count <= 58, (4...32).contains(quietZone) else { return nil }
    let bytes = Array(value.utf8)
    let size = 29, dataCodewords = 26, blockData = 13, blockEcc = 22
    let capacity = dataCodewords * 8

    // Segment bits. Version 3 uses 10, 9 and 8 character-count bits for the three modes.
    var bits = [Bool]()
    func append(_ value: Int, _ length: Int) {
        for i in stride(from: length - 1, through: 0, by: -1) { bits.append((value >> i) & 1 == 1) }
    }
    let charset = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:".utf8)
    let codes = bytes.map { byte in charset.firstIndex(of: byte) }
    if bytes.allSatisfy({ (48...57).contains($0) }) {
        append(1, 4); append(bytes.count, 10)
        var i = 0
        while i < bytes.count {
            let n = min(3, bytes.count - i)
            let digits = bytes[i..<(i + n)].reduce(0) { $0 * 10 + Int($1 - 48) }
            append(digits, n * 3 + 1)
            i += n
        }
    } else if codes.allSatisfy({ $0 != nil }) {
        let values = codes.compactMap { $0 }
        append(2, 4); append(values.count, 9)
        var i = 0
        while i + 1 < values.count { append(values[i] * 45 + values[i + 1], 11); i += 2 }
        if i < values.count { append(values[i], 6) }
    } else {
        append(4, 4); append(bytes.count, 8)
        for byte in bytes { append(Int(byte), 8) }
    }
    guard bits.count <= capacity else { return nil }
    append(0, min(4, capacity - bits.count))
    append(0, (8 - bits.count % 8) % 8)
    var pad = 236
    while bits.count < capacity { append(pad, 8); pad ^= 236 ^ 17 }
    var data = [Int](repeating: 0, count: dataCodewords)
    for (i, bit) in bits.enumerated() where bit { data[i >> 3] |= 1 << (7 - (i & 7)) }

    // Reed-Solomon over GF(2^8) with the 0x11D polynomial; two equal blocks, so interleaving is plain.
    func multiply(_ x: Int, _ y: Int) -> Int {
        var z = 0
        for i in stride(from: 7, through: 0, by: -1) {
            z = (z << 1) ^ ((z >> 7) * 285)
            z ^= ((y >> i) & 1) * x
        }
        return z
    }
    var divisor = [Int](repeating: 0, count: blockEcc)
    divisor[blockEcc - 1] = 1
    var root = 1
    for _ in 0..<blockEcc {
        for j in 0..<blockEcc {
            divisor[j] = multiply(divisor[j], root)
            if j + 1 < blockEcc { divisor[j] ^= divisor[j + 1] }
        }
        root = multiply(root, 2)
    }
    let blocks = (0..<2).map { index -> [Int] in
        let block = Array(data[(index * blockData)..<((index + 1) * blockData)])
        var remainder = [Int](repeating: 0, count: blockEcc)
        for byte in block {
            let factor = byte ^ remainder.removeFirst()
            remainder.append(0)
            for (i, coefficient) in divisor.enumerated() { remainder[i] ^= multiply(coefficient, factor) }
        }
        return block + remainder
    }
    let codewords = (0..<(blockData + blockEcc)).flatMap { i in blocks.map { $0[i] } }

    // Function patterns.
    var modules = [[Bool]](repeating: [Bool](repeating: false, count: size), count: size)
    var function = modules
    func set(_ x: Int, _ y: Int, _ dark: Bool) { modules[y][x] = dark; function[y][x] = true }
    for i in 0..<size { set(6, i, i % 2 == 0); set(i, 6, i % 2 == 0) }
    for (cx, cy) in [(3, 3), (size - 4, 3), (3, size - 4)] {
        for dy in -4...4 {
            for dx in -4...4 {
                let x = cx + dx, y = cy + dy
                guard (0..<size).contains(x), (0..<size).contains(y) else { continue }
                let distance = max(abs(dx), abs(dy))
                set(x, y, distance != 2 && distance != 4)
            }
        }
    }
    for dy in -2...2 { for dx in -2...2 { set(22 + dx, 22 + dy, max(abs(dx), abs(dy)) != 1) } }
    func drawFormat(_ mask: Int) {
        let format = (2 << 3) | mask // high correction has format bits 0b10
        var remainder = format
        for _ in 0..<10 { remainder = (remainder << 1) ^ ((remainder >> 9) * 1335) }
        let value = ((format << 10) | remainder) ^ 21522
        func bit(_ i: Int) -> Bool { (value >> i) & 1 == 1 }
        for i in 0...5 { set(8, i, bit(i)) }
        set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8))
        for i in 9..<15 { set(14 - i, 8, bit(i)) }
        for i in 0..<8 { set(size - 1 - i, 8, bit(i)) }
        for i in 8..<15 { set(8, size - 15 + i, bit(i)) }
        set(8, size - 8, true)
    }
    drawFormat(0)

    // Codeword placement in the zigzag order.
    var index = 0
    var right = size - 1
    while right >= 1 {
        if right == 6 { right = 5 }
        for vertical in 0..<size {
            for j in 0..<2 {
                let x = right - j
                let y = (right + 1) & 2 == 0 ? size - 1 - vertical : vertical
                if !function[y][x] && index < codewords.count * 8 {
                    modules[y][x] = (codewords[index >> 3] >> (7 - (index & 7))) & 1 == 1
                    index += 1
                }
            }
        }
        right -= 2
    }

    func applyMask(_ mask: Int) {
        for y in 0..<size {
            for x in 0..<size where !function[y][x] {
                let invert: Bool
                switch mask {
                case 0: invert = (x + y) % 2 == 0
                case 1: invert = y % 2 == 0
                case 2: invert = x % 3 == 0
                case 3: invert = (x + y) % 3 == 0
                case 4: invert = (x / 3 + y / 2) % 2 == 0
                case 5: invert = (x * y) % 2 + (x * y) % 3 == 0
                case 6: invert = ((x * y) % 2 + (x * y) % 3) % 2 == 0
                default: invert = ((x + y) % 2 + (x * y) % 3) % 2 == 0
                }
                if invert { modules[y][x].toggle() }
            }
        }
    }
    func penalty() -> Int {
        var result = 0
        func addHistory(_ length: Int, _ history: inout [Int]) {
            history.removeLast()
            history.insert(history[0] == 0 ? length + size : length, at: 0)
        }
        func patterns(_ h: [Int]) -> Int {
            let n = h[1]
            let core = n > 0 && h[2] == n && h[3] == n * 3 && h[4] == n && h[5] == n
            return (core && h[0] >= n * 4 && h[6] >= n ? 1 : 0) + (core && h[6] >= n * 4 && h[0] >= n ? 1 : 0)
        }
        for horizontal in [true, false] {
            for a in 0..<size {
                var color = false, run = 0
                var history = [Int](repeating: 0, count: 7)
                for b in 0..<size {
                    let module = horizontal ? modules[a][b] : modules[b][a]
                    if module == color {
                        run += 1
                        if run == 5 { result += 3 } else if run > 5 { result += 1 }
                    } else {
                        addHistory(run, &history)
                        if !color { result += patterns(history) * 40 }
                        color = module
                        run = 1
                    }
                }
                if color { addHistory(run, &history); run = 0 }
                addHistory(run + size, &history)
                result += patterns(history) * 40
            }
        }
        for y in 0..<(size - 1) {
            for x in 0..<(size - 1) {
                let color = modules[y][x]
                if color == modules[y][x + 1] && color == modules[y + 1][x] && color == modules[y + 1][x + 1] {
                    result += 3
                }
            }
        }
        let dark = modules.reduce(0) { $0 + $1.filter { $0 }.count }
        let total = size * size
        result += ((abs(dark * 20 - total * 10) + total - 1) / total - 1) * 10
        return result
    }
    var best = 0, lowest = Int.max
    for mask in 0..<8 {
        applyMask(mask); drawFormat(mask)
        let score = penalty()
        if score < lowest { best = mask; lowest = score }
        applyMask(mask)
    }
    applyMask(best); drawFormat(best)

    let side = size + quietZone * 2
    return (0..<side).map { y in
        (0..<side).map { x in
            let mx = x - quietZone, my = y - quietZone
            return (0..<size).contains(mx) && (0..<size).contains(my) && modules[my][mx]
        }
    }
}
