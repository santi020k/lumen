// GIF89a, with a fixed RGB palette and a fresh LZW dictionary for each frame.
export const studioGif = (width: number, height: number) => {
  const bytes: number[] = []
  const word = (n: number) => {
    bytes.push(n & 255, (n >> 8) & 255)
  }
  const write = (text: string) => {
    for (const ch of text) bytes.push(ch.charCodeAt(0))
  }
  write('GIF89a')
  word(width)
  word(height)
  bytes.push(247, 0, 0)
  for (let color = 0; color < 256; color++)
    bytes.push(Math.round(((color >> 5) * 255) / 7), Math.round((((color >> 2) & 7) * 255) / 7), (color & 3) * 85)
  bytes.push(33, 255, 11)
  write('NETSCAPE2.0')
  bytes.push(3, 1, 0, 0, 0)
  const frame = (pixels: Uint8ClampedArray, delay: number) => {
    bytes.push(33, 249, 4, 4)
    word(delay)
    bytes.push(0, 0, 44)
    word(0)
    word(0)
    word(width)
    word(height)
    bytes.push(0, 8)
    const table = new Map<number, number>()
    let bits = 9,
      buffer = 0,
      used = 0,
      next = 258
    const packed: number[] = []
    const emit = (code: number) => {
      buffer |= code << used
      used += bits
      while (used >= 8) {
        packed.push(buffer & 255)
        buffer >>>= 8
        used -= 8
      }
    }
    emit(256)
    let prefix = -1
    for (let i = 0; i < pixels.length; i += 4) {
      const index = ((pixels[i] ?? 0) & 224) | (((pixels[i + 1] ?? 0) & 224) >> 3) | ((pixels[i + 2] ?? 0) >> 6)
      if (prefix === -1) {
        prefix = index
        continue
      }
      const pair = prefix * 256 + index
      const cached = table.get(pair)
      if (cached !== undefined) {
        prefix = cached
        continue
      }
      emit(prefix)
      if (next === 1 << bits && bits < 12) bits++
      if (next < 4096) {
        table.set(pair, next)
        next++
      } else {
        emit(256)
        bits = 9
        next = 258
        table.clear()
      }
      prefix = index
    }
    emit(prefix)
    if (next === 1 << bits && bits < 12) bits++
    emit(257)
    if (used) packed.push(buffer & 255)
    for (let i = 0; i < packed.length; i += 255) {
      const block = packed.slice(i, i + 255)
      bytes.push(block.length, ...block)
    }
    bytes.push(0)
  }
  return { frame, finish: () => new Blob([new Uint8Array([...bytes, 59])], { type: 'image/gif' }) }
}
