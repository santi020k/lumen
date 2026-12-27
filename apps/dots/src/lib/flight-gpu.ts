import type { DotScrollFrame } from '@santi020k/lumen-dots'
import { fragmentSource, vertexSource } from './flight-shaders'

interface TrackSet {
  points: Float32Array
  width: number
}

interface Seed {
  delay: number
  flare: number
  spread: number
  strand: number
}

// Adjust only the number of pixels painted per CSS pixel. Keep every particle,
// and never go below the existing canvas resolution. A pause isn't a slow frame.
export const flightResolution = () => {
  let previous = 0
  let late = 0
  let fast = 0
  let target = 2
  let scale = target
  return (now: number, visible = false) => {
    const delta = now - previous
    if (!previous || delta > 90) {
      late = 0
      fast = 0
    } else if (delta > 24) {
      late++
      fast = 0
      if (late >= 4) target = 1.5
    } else if (delta > 0) {
      fast++
      late = Math.max(0, late - 1)
      if (fast >= 40) target = 2
    }
    previous = now
    // Reallocating a visible drawing buffer causes a hitch of its own.
    if (!visible) scale = target
    return scale
  }
}

const setup = (canvas: HTMLCanvasElement, seeds: Seed[], density: () => number) => {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, alpha: true })
  if (!gl) return
  const program = gl.createProgram()
  if (!program) return
  const activate = gl.useProgram.bind(gl)
  const buffers: WebGLBuffer[] = []
  const dispose = () => {
    for (const buffer of buffers) gl.deleteBuffer(buffer)
    activate(null)
    gl.deleteProgram(program)
  }
  const attach = (type: number, source: string) => {
    const shader = gl.createShader(type)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER, vertexSource)
  attach(gl.FRAGMENT_SHADER, fragmentSource)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose()
    return
  }
  activate(program)
  const bind = (slot: number, stride: number) => {
    const buffer = gl.createBuffer()
    if (!buffer) return
    buffers.push(buffer)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.enableVertexAttribArray(slot)
    gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, stride * 4, 0)
    if (stride === 7) {
      gl.enableVertexAttribArray(slot + 1)
      gl.vertexAttribPointer(slot + 1, 3, gl.FLOAT, false, stride * 4, 16)
    }
    let uploaded: Float32Array | undefined
    return (data: Float32Array) => {
      if (data === uploaded) return
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      uploaded = data
    }
  }
  const from = bind(0, 7)
  const to = bind(2, 7)
  const random = bind(4, 4)
  if (!from || !to || !random) {
    dispose()
    return
  }
  const values = new Float32Array(seeds.length * 4)
  for (const [i, seed] of seeds.entries()) {
    values[4 * i] = seed.delay
    values[4 * i + 1] = seed.flare
    values[4 * i + 2] = seed.spread
    values[4 * i + 3] = seed.strand
  }
  random(values)
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const source = uniform('fromBox')
  const target = uniform('toBox')
  const viewport = uniform('screen')
  const pixels = uniform('pixels')
  const radius = uniform('radiusScale')
  const time = uniform('t')
  const opacity = uniform('light')
  const direction = uniform('writing')
  const portrait = uniform('hasPortrait')
  gl.uniform1f(uniform('count'), seeds.length)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE)
  // Trigger the driver's first draw before scrolling begins.
  const blank = new Float32Array(7)
  from(blank)
  to(blank)
  gl.uniform2f(viewport, 1, 1)
  gl.uniform2f(pixels, 1, 1)
  gl.drawArrays(gl.POINTS, 0, 1)
  const resize = ({ width, height }: DotScrollFrame) => {
    const ratio = Math.min(window.devicePixelRatio || 1, density(), Math.sqrt(2200000 / (width * height)))
    const w = Math.round(width * ratio)
    const h = Math.round(height * ratio)
    if (canvas.width !== w || canvas.height !== h) {
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
      gl.viewport(0, 0, w, h)
    }
    gl.uniform2f(viewport, width, height)
    gl.uniform2f(pixels, w, h)
  }
  const draw = (
    frame: DotScrollFrame,
    a: DOMRect,
    first: TrackSet,
    b: DOMRect,
    last: TrackSet,
    t: number,
    light: number,
    writing: boolean,
    hasPortrait = false
  ) => {
    if (gl.isContextLost()) return false
    resize(frame)
    from(first.points)
    to(last.points)
    gl.uniform4f(source, a.left, a.top, a.width, a.height)
    gl.uniform4f(target, b.left, b.top, b.width, b.height)
    gl.uniform2f(radius, a.width / first.width, b.width / last.width)
    gl.uniform1f(time, t)
    gl.uniform1f(opacity, light)
    gl.uniform1i(direction, writing ? 1 : 0)
    gl.uniform1i(portrait, hasPortrait ? 1 : 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.POINTS, 0, seeds.length)
    return true
  }
  return { draw, dispose, from, to, resize }
}

// Bind to a separate transparent surface. Captions, controls, and the 2D
// fallback remain usable when WebGL is unavailable or loses its context.
export const flightGPU = (canvas: HTMLCanvasElement, refresh: () => void) => {
  let renderer: ReturnType<typeof setup>
  let current: Seed[] | undefined
  const resolution = flightResolution()
  let scale = 2
  const hide = () => {
    if (!canvas.hidden) canvas.hidden = true
  }
  const clear = () => {
    hide()
    renderer?.dispose()
    renderer = undefined
  }
  const lost = (event: Event) => {
    event.preventDefault()
    clear()
    refresh()
  }
  const restored = () => {
    current = undefined
    refresh()
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  return {
    sample(frame: DotScrollFrame) {
      const next = resolution(performance.now(), !canvas.hidden)
      if (scale === next) return
      scale = next
      renderer?.resize(frame)
    },
    prepared: (seeds: Seed[]) => current === seeds,
    prepare(seeds: Seed[], frame: DotScrollFrame) {
      if (current === seeds) return
      clear()
      current = seeds
      renderer = setup(canvas, seeds, () => scale)
      renderer?.resize(frame)
    },
    preload(tracks: TrackSet, source: boolean) {
      if (!renderer) return
      if (source) renderer.from(tracks.points)
      else renderer.to(tracks.points)
    },
    draw(...args: Parameters<NonNullable<ReturnType<typeof setup>>['draw']>) {
      const visible = renderer?.draw(...args) ?? false
      if (canvas.hidden === visible) canvas.hidden = !visible
      return visible
    },
    hide,
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      clear()
      current = undefined
    }
  }
}
