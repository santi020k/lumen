import { dotImageSide, sampleDotImage } from '@santi020k/lumen-core/dot-studio'

// Runs the CPU-only dot sampler off the main thread. It receives decoded pixels only:
// no file, URL, network, canvas, or GPU access happens here.
addEventListener('message', (event: MessageEvent<unknown>) => {
  const message = event.data
  const data = message && typeof message === 'object' && 'data' in message ? message.data : undefined
  const style = message && typeof message === 'object' && 'style' in message ? message.style : undefined
  if (!(data instanceof Uint8ClampedArray) || data.length !== dotImageSide * dotImageSide * 4) {
    postMessage({ ok: false, message: 'Invalid image dimensions.' })
    return
  }
  try {
    const result = sampleDotImage(data, style === 'afterglow' ? 'afterglow' : 'photo')
    postMessage({ ok: true, pixels: result.pixels, density: result.density })
  } catch (error) {
    postMessage({ ok: false, message: error instanceof Error ? error.message : 'This image contains no visible dots.' })
  }
})
