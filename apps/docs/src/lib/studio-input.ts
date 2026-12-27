import { dotImageSide, sampleDotImage } from '@santi020k/lumen-core/dot-studio'

const side = 36

// Decode in image context. Scripts and links in the SVG never become part of the page.
export const importMark = async (file: File): Promise<string> => {
  if (file.size > 262144 || !file.name.toLowerCase().endsWith('.svg')) throw new Error('Invalid file')

  const url = URL.createObjectURL(new Blob([file], { type: 'image/svg+xml' }))

  try {
    const image = new Image()

    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')

    canvas.width = side
    canvas.height = side

    const ctx = canvas.getContext('2d')

    if (!ctx) throw new Error('Missing canvas')
    const scale = (side - 2) / Math.max(image.naturalWidth, image.naturalHeight)
    const w = image.naturalWidth * scale
    const h = image.naturalHeight * scale

    ctx.drawImage(image, (side - w) / 2, (side - h) / 2, w, h)
    const pixels = ctx.getImageData(0, 0, side, side).data
    let value = ''

    for (let i = 0; i < side * side; i++) {
      if ((pixels[i * 4 + 3] ?? 0) > 70) value += (i % side).toString(side) + Math.floor(i / side).toString(side)
    }
    if (!value) throw new Error('Blank file')
    return value
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Store bounded color samples, never the original file or SVG markup.
const pictureData = async (source: Blob, side: number) => {
  if (source.size > 8 * 1024 * 1024) throw new Error('Choose an image under 8 MB.')
  const url = URL.createObjectURL(source)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = side
    canvas.height = side
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable.')
    const ratio = side / Math.max(image.naturalWidth, image.naturalHeight)
    const w = image.naturalWidth * ratio,
      h = image.naturalHeight * ratio
    ctx.drawImage(image, (side - w) / 2, (side - h) / 2, w, h)
    return ctx.getImageData(0, 0, side, side).data
  } finally {
    URL.revokeObjectURL(url)
  }
}

type DotImageStyle = 'photo' | 'afterglow'
type DotImageResult = ReturnType<typeof sampleDotImage>

const workerTimeout = 20000

// Sampler errors (such as a blank image) reject. Worker failures resolve to undefined
// so the caller can fall back to sampling on the main thread.
const sampleInWorker = (data: Uint8ClampedArray, style: DotImageStyle) =>
  new Promise<DotImageResult | undefined>((resolve, reject) => {
    if (typeof Worker === 'undefined') {
      resolve(undefined)
      return
    }
    let worker: Worker
    try {
      worker = new Worker(new URL('./studio-sampling.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      resolve(undefined)
      return
    }
    let timer = 0
    const finish = () => {
      clearTimeout(timer)
      worker.terminate()
    }
    timer = window.setTimeout(() => {
      finish()
      resolve(undefined)
    }, workerTimeout)
    worker.addEventListener('message', (event: MessageEvent<unknown>) => {
      finish()
      const reply = event.data
      if (!reply || typeof reply !== 'object' || !('ok' in reply)) {
        resolve(undefined)
        return
      }
      if (reply.ok === true && 'pixels' in reply && 'density' in reply) {
        const { pixels, density } = reply
        if (typeof pixels === 'string' && typeof density === 'number') resolve({ pixels, density })
        else resolve(undefined)
        return
      }
      if (reply.ok === false && 'message' in reply && typeof reply.message === 'string') {
        reject(new Error(reply.message))
        return
      }
      resolve(undefined)
    })
    const fail = () => {
      finish()
      resolve(undefined)
    }
    worker.addEventListener('error', fail)
    worker.addEventListener('messageerror', fail)
    try {
      // Keep the original pixels available for the fallback.
      worker.postMessage({ data, style })
    } catch {
      fail()
    }
  })

export const samplePhoto = async (source: Blob, style: DotImageStyle = 'photo') => {
  const data = await pictureData(source, dotImageSide)
  return (await sampleInWorker(data, style)) ?? sampleDotImage(data, style)
}

export const samplePicture = async (source: Blob) => {
  const side = 48
  const data = await pictureData(source, side)
  const byte = (n: number) => Math.round(n).toString(16).padStart(2, '0')
  let pixels = ''
  for (let i = 0; i < data.length; i += 4) {
    if ((data[i + 3] ?? 0) < 40) continue
    pixels += byte((((i / 4) % side) * 255) / (side - 1)) + byte((Math.floor(i / 4 / side) * 255) / (side - 1))
    pixels += byte(data[i] ?? 0) + byte(data[i + 1] ?? 0) + byte(data[i + 2] ?? 0)
  }
  if (!pixels) throw new Error('This image contains no visible dots.')
  return pixels
}
export const sampleAudio = async (file: File) => {
  if (file.size > 12 * 1024 * 1024) throw new Error('Choose an audio file under 12 MB.')
  const context = new AudioContext()
  try {
    const audio = await context.decodeAudioData(await file.arrayBuffer())
    if (audio.duration > 240) throw new Error('Choose up to four minutes of audio.')
    const channel = audio.getChannelData(0)
    const size = Math.min(2400, Math.ceil(audio.duration * 40))
    const block = Math.max(1, Math.ceil(channel.length / size))
    const levels = Array.from({ length: size }, (_, i) => {
      let strength = 0
      for (let j = i * block; j < (i + 1) * block && j < channel.length; j++) {
        strength += (channel[j] ?? 0) ** 2
      }
      return Math.sqrt(strength / block)
    })
    const peak = Math.max(0.001, ...levels)
    return { levels: levels.map(v => Math.round((100 * v) / peak) / 100), seconds: audio.duration }
  } finally {
    await context.close()
  }
}
