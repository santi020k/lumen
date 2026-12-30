import { bindDotScroll, type DotScrollFrame } from '@santi020k/lumen-dots'
import {
  buildsGradually,
  density,
  drain,
  ease,
  lettering,
  type Particle,
  type Point,
  particleSteps,
  portrait,
  setBird,
  setPortrait,
  setTerrain
} from './constellation'
import { followFlight } from './flight-progress'
import { hoverMotion } from './hover-motion'
import { birdSpan } from './hummingbird'
import { skyOffsets } from './mountain-sky'
import { drawShootingStar } from './shooting-star'
import { sampleWord, wordmark } from './wordmark'

const colors = [
  ['#ff774b', '#ffae73', '#ffdbab', '#ffafd1', '#da9aff', '#aa92ff', '#807cff'],
  ['#5150fa', '#9184ff', '#c1aeff', '#fff6ed', '#ffb6dc', '#f475bc', '#fc8151'],
  ['#824263', '#bd5366', '#f27257', '#ff9460', '#ffbd8a', '#ffdfb7', '#fff4d9'],
  ['#142045', '#3245a3', '#007b96', '#16b79b', '#b31655', '#ff9638', '#f33d50'],
  ['#1c215f', '#293d91', '#3551ad', '#306ac6', '#398fc8', '#63b3c9', '#fa6532'],
  ['#8268ff', '#9e74ff', '#ff6db2', '#ff9c6b', '#fc4770', '#b475ff', '#6c7aff'],
  ['#8c73ff', '#ab78ff', '#d784ff', '#df82ff', '#ee88db', '#ff94ac', '#ffa07a'],
  ['#ff8a51', '#ffb67b', '#ffdfa4', '#fff1e3', '#ffd2e6', '#ff99ab', '#ff7968']
] as const

const nightPeaks = ['#6866dc', '#717cff', '#7eaeff', '#83c7fe', '#93ddf2', '#899aca', '#ff9959']
const paletteAt = (scene: number, dark: boolean) => {
  if (dark && scene === 4) return nightPeaks
  if (dark && scene === 3) return ['#aaa5ff', '#8279ff', '#3fbbf8', '#60f5ca', '#e94072', '#ffdf97', '#ff714b']
  return colors[scene] ?? colors[0]
}

const blend = (a: string, b: string, t: number) => {
  if (t === 0 || a === b) return a
  if (t === 1) return b
  const channels = [1, 3, 5].map(offset => {
    const start = Number.parseInt(a.slice(offset, offset + 2), 16)
    return Math.round(start + (Number.parseInt(b.slice(offset, offset + 2), 16) - start) * t)
  })
  return `rgb(${channels.join(' ')})`
}

/** Narrowest viewport, in CSS pixels, that keeps the full backing store while animating. */
const compactStoryWidth = 700
/** Highest device pixel ratio for animation on a compact canvas. */
export const compactMotionRatio = 1.5

/**
 * Device pixels per CSS pixel for the story canvas. Phones redraw thousands of soft dots every
 * frame, so while motion runs they rasterize at most 1.5x; a still frame under reduced motion and
 * every large screen keep the earlier sharpness. Geometry stays in CSS pixels either way.
 */
export const storyPixelRatio = ({
  devicePixelRatio,
  width,
  reduced
}: {
  devicePixelRatio: number
  width: number
  reduced: boolean
}) => {
  const device = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1
  const ratio = Math.min(device, 2, 2200 / width)
  return !reduced && width < compactStoryWidth ? Math.min(ratio, compactMotionRatio) : ratio
}

export const mountStory = (root: HTMLElement) => {
  const canvas = root.querySelector('canvas')
  const ctx = canvas?.getContext('2d')
  const input = root.querySelector('input')
  const next = root.querySelector<HTMLAnchorElement>('[data-next]')
  const edit = root.querySelector<HTMLAnchorElement>('[data-remix]')
  const writer = root.querySelector<HTMLElement>('.writer')
  const finish = root.querySelector<HTMLElement>('.finish')
  const number = root.querySelector('[data-number]')
  const title = root.querySelector('[data-title]')
  const hint = root.querySelector('[data-hint]')
  if (!canvas || !ctx || !input || !next || !edit || !writer || !finish || !number || !title || !hint)
    return () => undefined
  const stops = Array.from(root.querySelectorAll<HTMLElement>('[data-dot-stop]'))
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('nav a'))
  const controller = new AbortController()
  const { signal } = controller
  let frame: DotScrollFrame | undefined
  let field: Particle[] = []
  // The opening frames draw only the center light, so the field can be built
  // across a few tasks instead of inside the first frame. Anything that reads
  // the field calls `settle` first, which finishes the remaining steps at once.
  let building: ReturnType<typeof particleSteps> | undefined
  let buildTask = 0
  const settle = () => {
    if (!building) return
    clearTimeout(buildTask)
    buildTask = 0
    field = drain(building)
    building = undefined
  }
  const advance = () => {
    buildTask = 0
    if (!building || signal.aborted) return
    const start = performance.now()
    do {
      const step = building.next()
      if (step.done) {
        field = step.value
        building = undefined
        return
      }
    } while (performance.now() - start < 8)
    buildTask = window.setTimeout(advance, 0)
  }
  const image = new Image()
  let face: Point[] = []
  let sampled = 0
  let word: Point[] = []
  let active = -1
  let raf = 0
  let displayed = 0
  let previousTime = 0
  let light = -1
  let pointerX = -1000
  let pointerY = -1000
  let dark = document.documentElement.dataset.theme === 'dark'
  const write = () => {
    if (!frame) return
    settle()
    const text = input.value.trim() || sampleWord
    const letters = Array.from(text)
    const middle = Math.ceil(letters.length / 2)
    const lines =
      frame.width < 600 && letters.length > 10
        ? [letters.slice(0, middle).join(''), letters.slice(middle).join('')]
        : [text]
    word = lettering(lines, Math.min(frame.width * 0.88, frame.height * 1.4), frame.height * 0.3, field.length * 0.76)
    edit.href = wordmark(text, 2).href
  }
  let prepared = 0
  let portraitReady = false
  let waitingForFont = false
  const prepare = () => {
    if (!frame || signal.aborted) return
    const { width, height } = frame
    const progress = Math.max(displayed, frame.progress)
    // Every later pose is written into the field, so leaving the opening needs all of it.
    if (progress > 0) settle()
    if (progress > 0 && !portraitReady && image.naturalWidth) {
      if (density(width) !== sampled) {
        sampled = density(width)
        face = portrait(image, sampled)
      }
      setPortrait(field, face, Math.min(width * 0.91, height * 0.69))
      portraitReady = true
    }
    if (progress > 1 && prepared < 2) {
      setBird(field, width, height)
      prepared = 2
    }
    if (progress > 2 && prepared < 3) {
      setTerrain(field, width, height)
      prepared = 3
    }
    if (progress > 4 && prepared < 4) {
      write()
      prepared = 4
    }
  }
  // Size the backing store separately from the field. Assigning a canvas dimension reallocates
  // and clears it even when the value is unchanged, so only a different size touches it.
  let fitted = ''
  const fitCanvas = () => {
    if (!frame || signal.aborted) return
    const { width, height, reduced } = frame
    const ratio = storyPixelRatio({ devicePixelRatio: window.devicePixelRatio, width, reduced })
    const pixelWidth = Math.round(width * ratio)
    const pixelHeight = Math.round(height * ratio)
    const key = `${pixelWidth}x${pixelHeight}@${ratio}`
    if (key === fitted) return
    fitted = key
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight
    ctx.setTransform(ratio, 0, 0, ratio, (width * ratio) / 2, (height * ratio) / 2)
  }
  const resize = () => {
    if (!frame || signal.aborted) return
    const { width, height } = frame
    waitingForFont = !document.fonts.check('800 360px "Lumen Geist"', 'Lumen Dots')
    clearTimeout(buildTask)
    building = particleSteps(width, height)
    field = []
    if (buildsGradually(frame, displayed)) buildTask = window.setTimeout(advance, 0)
    else settle()
    prepared = 0
    portraitReady = false
    prepare()
  }
  const select = (index: number) => {
    const stop = stops[index]
    if (!stop || index === active) return
    active = index
    const chapter = links.findIndex(link => link.title === stop.dataset.name)
    links.forEach((link, i) => {
      if (i === chapter) link.setAttribute('aria-current', 'step')
      else link.removeAttribute('aria-current')
    })
    number.textContent = String(chapter + 1).padStart(2, '0')
    title.textContent = stop.dataset.name ?? ''
    hint.textContent = index === 7 ? 'Start again' : (stop.dataset.hint ?? '')
    next.hash = stops[index + 1]?.id ?? 'origin'
    writer.hidden = index !== 6
  }
  const draw = (now: number) => {
    raf = 0
    if (!frame || signal.aborted) return
    const { width, height, reduced, intro } = frame
    const time = reduced ? 0 : now / 1000
    const elapsed = previousTime ? Math.min(64, now - previousTime) : 0
    let progress = frame.progress
    if (reduced) progress = Math.round(progress)
    else if (previousTime) progress = followFlight(displayed, progress, elapsed)
    const speed = elapsed && !reduced ? Math.min(1, (Math.abs(progress - displayed) * 550) / elapsed) : 0
    displayed = progress
    previousTime = now
    const index = Math.floor(progress)
    const amount = ease((progress - index - 0.06) / 0.88)
    const stage = Math.round(progress)
    select(stage)
    const last = Math.min(index + 1, 7)
    const paper = dark ? 0 : ease((progress - 2.12) / 0.76) - ease((progress - 4.12) / 0.76)
    if (paper !== light) {
      light = paper
      root.toggleAttribute('data-paper', paper > 0.75)
      document.body.style.setProperty('--flight-dusk', String(ease(paper * 2)))
      document.body.style.setProperty('--flight-light', String(ease(paper * 2 - 1)))
    }
    const reveal = ease((progress - 6.76) / 0.24)
    if (finish.hidden !== (reveal === 0)) finish.hidden = reveal === 0
    if (reveal) finish.style.transform = `scale(${reveal})`
    const destination = paletteAt(last, dark)
    const layers = paletteAt(index, dark).map((tone, i) => ({
      color: blend(tone, destination[i] ?? tone, amount),
      paths: [new Path2D()],
      count: 0
    }))
    ctx.clearRect(-width / 2, -height / 2, width, height)
    const birth = ease((intro - 0.06) / 0.94)
    const collapse = 1 - ease((progress - 6.46) / 0.29) + ease((progress - 6.76) / 0.24)
    // A single path of thousands of overlapping circles is expensive to rasterize
    // when the field converges. Bound each path and preserve the palette paint order.
    const batchSize = birth * collapse < 0.5 ? 16 : 64
    const mix = amount * (1 - amount) * 4
    const meteorOpacity = stage === 1 ? birth * (1 - mix) : 0
    const amplitude = height * 0.08
    // Keep the core glow behind the stars, fading it as the camera leaves the disk.
    if (stage === 1) {
      const core = Math.min(width, height) * 0.24
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, core)
      glow.addColorStop(0, '#fff3dcba')
      glow.addColorStop(0.18, '#ff94c555')
      glow.addColorStop(1, '#9a60ff00')
      ctx.globalAlpha = 1 - mix
      ctx.fillStyle = glow
      ctx.fillRect(-core, -core, core * 2, core * 2)
      ctx.globalAlpha = 1
    }
    const sky = index === 4 || last === 4 ? skyOffsets(time, width, height) : []
    const hover = hoverMotion(time)
    const tipBeat = reduced ? 0 : hoverMotion(time - 0.034).beat
    const turn = 0.1 * Math.sin(time * 0.46)
    const turnSin = Math.sin(turn)
    const turnCos = Math.cos(turn)
    const span = birdSpan(width, height)
    const pitch = Math.sin(hover.pitch)
    const bank = Math.cos(hover.pitch)
    const spin = time * 0.08
    const roll = mix * (index % 2 ? -0.19 : 0.19)
    const sin = Math.sin(roll)
    const cos = Math.cos(roll)
    const trail = speed * mix
    const followsPointer = !reduced && birth === 1 && collapse === 1 && stage !== 7 && pointerX >= 0
    const factor = width < compactStoryWidth ? 1.06 : 1.16
    const compactOpening = !reduced && width < compactStoryWidth && index === 0 && amount === 0
    if (birth < 0.05 || collapse < 0.15) {
      ctx.fillStyle = '#ffaf84'
      ctx.shadowColor = '#ff6a42'
      ctx.shadowBlur = 22
      ctx.beginPath()
      ctx.arc(0, 0, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    }
    const showsField = birth > 0.005 && collapse > 0.005
    // A slow device may reach the first visible particles before the build does.
    if (showsField) settle()
    if (showsField)
      for (let i = 0; i < field.length; i += 1) {
        const p = field[i]
        if (!p) continue
        const { u, v, z, star, stops: poses } = p
        const from = (index === 6 ? word[i] : poses[index]) ?? star
        const to = (last === 6 ? word[i] : poses[last]) ?? star
        // The camera crosses each particle plane at a different point in the scroll.
        // At the near clip the outgoing dot disappears and its next pose starts in the distance.
        const crossing = 0.24 + z * 0.54
        const outgoing = amount < crossing
        const scene = outgoing ? index : last
        const pose = outgoing ? from : to
        const travel = outgoing ? amount / crossing : (1 - amount) / (1 - crossing)
        const zoom = outgoing ? 1 / Math.max(0.055, 1 - travel) : 1 / (1 + travel * travel * 3.4)
        const visibility = 1 - ease((travel - 0.78) / 0.22)
        if (!visibility) continue
        let x = pose.x
        let y = pose.y
        let r = pose.size * visibility * (outgoing ? Math.min(5, zoom ** 0.78) : Math.sqrt(zoom))
        if (scene === 1) {
          const a = x * Math.cos(spin) - (y + x * 0.28) * 2 * Math.sin(spin)
          y = x * Math.sin(spin) * 0.5 + (y + x * 0.28) * Math.cos(spin) - a * 0.28
          x = a
        }
        if (scene === 2 && pose.breeze && !reduced) {
          const wave = time * 1.65 - (x / span) * 5 + (y / span) * 9
          x += pose.breeze * (0.013 * Math.sin(wave) + 0.007 * Math.sin(wave * 1.55))
          y += pose.breeze * 0.015 * Math.sin(wave * 0.78)
        }
        if (scene === 3) {
          // Let the night canvas show through the pupil while keeping the eye glint.
          if (dark && pose.pupil) r *= mix
          // A foreshortened far wing and a wider near wing hinge at the shoulder.
          if (pose.wing) {
            const rear = pose.wing < 0
            const beat = hover.beat + (tipBeat - hover.beat) * (pose.reach ?? 0) ** 2
            const sweep = rear ? 0.69 + 0.21 * beat : 0.4 * beat
            const along = x * Math.cos(sweep) - y * Math.sin(sweep)
            y = (x * Math.sin(sweep) + y * Math.cos(sweep)) * (rear ? 0.76 : 0.92)
            x = along * (rear ? 0.55 : 0.95)
            if (rear) r *= 0.78
          }
          if (!pose.wing && y > span * 0.18) {
            x += (y - span * 0.18) * 0.09 * Math.sin(time * 3.6)
          }
          const horizontal = x * bank - y * pitch
          y = x * pitch + y * bank + span * hover.y
          x = horizontal + span * hover.x
        }
        if (scene === 4) {
          if (pose.sun) y += span * 0.012 * Math.sin(time * 0.48)
          if (pose.sky !== undefined) {
            const offset = sky[pose.sky]
            if (offset) {
              x += offset.x
              y += offset.y + (pose.flap ?? 0) * offset.beat
            }
          }
        }
        if (scene === 7) {
          const nextX = x * turnCos - y * turnSin
          y = x * turnSin + y * turnCos
          x = nextX
        }
        if (scene === 5) {
          const strand = Math.floor(v * 32) / 32
          const phase = u * 12 + time * 1.6 + strand * 3
          y += (strand - 0.5) * amplitude * 2.1
          y += amplitude * 0.22 * Math.sin(4 * phase + strand * 8) * Math.cos(time + u * 7)
          y += amplitude * (Math.sin(phase) + Math.cos(phase * 1.65)) * (1 + 0.45 * Math.sin(time + u * 6))
        }
        if (scene === 6) y -= height * 0.072
        if (scene === 0 && i > field.length * 0.59) y += 9 * Math.sin(time * 0.7 + u * 9)
        if (mix > 0) {
          const lateral = (u - 0.5) * width * (outgoing ? 0.18 : 0.055) * mix
          const lift = (v - 0.5) * height * (outgoing ? 0.25 : 0.075) * mix
          const rotated = x * cos - y * sin
          y = (x * sin + y * cos + lift) * zoom
          x = (rotated + lateral) * zoom
        }
        x *= birth * collapse
        y *= birth * collapse
        if (followsPointer) {
          const dx = x + width / 2 - pointerX
          const dy = y + height / 2 - pointerY
          const squared = dx * dx + dy * dy
          if (squared < 180 * 180) {
            const distance = Math.sqrt(squared)
            const force = (1 - distance / 180) ** 2 * (0.95 + 0.45 * Math.cos(distance / 14 - time * 4))
            x += dx * force
            y += dy * force
          }
        }
        r *= factor * (0.86 + 0.14 * Math.sin(time * 1.5 + z * 14))
        if (scene === 7) r *= collapse * 0.85
        if (Math.abs(x) > width * 0.6 + r || Math.abs(y) > height * 0.6 + r) continue
        const band = Math.min(
          6,
          Math.max(0, Math.floor(7 * (pose.tone ?? 0.5 + x / width + (y / height) * 0.32 + 0.14 * (z - 0.5))))
        )
        if (r > 0.08) {
          const layer = layers[band]
          if (!layer) continue
          if (layer.count === batchSize) {
            layer.paths.push(new Path2D())
            layer.count = 0
          }
          layer.count += 1
          const path = layer.paths.at(-1)
          if (!path) continue
          const streak = outgoing ? trail * (zoom - 1) * 0.035 : 0
          const radius = streak > 0 ? Math.sqrt(x * x + y * y) : 0
          const length = radius * streak
          if (length > 0.35) {
            path.moveTo(x + (x * r) / radius, y + (y * r) / radius)
            path.ellipse(
              x * (1 - streak * 0.5),
              y * (1 - streak * 0.5),
              length * 0.5 + r,
              r,
              Math.atan2(y, x),
              0,
              Math.PI * 2
            )
          } else if (compactOpening && r <= 1) {
            // At most three backing pixels across. Keep the same area and palette order
            // without asking the phone to rasterize thousands of tiny arcs per frame.
            const side = r * Math.sqrt(Math.PI)
            path.rect(x - side / 2, y - side / 2, side, side)
          } else {
            path.moveTo(x + r, y)
            path.arc(x, y, r, 0, Math.PI * 2)
          }
        }
      }
    for (const { color, paths } of layers) {
      ctx.fillStyle = color
      for (const path of paths) ctx.fill(path)
    }
    if (meteorOpacity > 0) drawShootingStar(ctx, time, width, height, meteorOpacity)
    if (reduced) previousTime = 0
    else raf = requestAnimationFrame(draw)
  }
  const schedule = () => {
    if (!raf && !signal.aborted) raf = requestAnimationFrame(draw)
  }
  root.dataset.ready = ''
  const initial = stops.find(stop => stop.id === window.location.hash.slice(1))
  if (initial && window.scrollY === 0) initial.scrollIntoView()
  const dispose = bindDotScroll(root, reading => {
    const changed = reading.width !== frame?.width || reading.height !== frame.height
    frame = reading
    fitCanvas()
    if (changed) resize()
    else prepare()
    schedule()
  })
  image.onload = () => {
    prepare()
    schedule()
  }
  image.src = '/afterglow-source.webp'
  const refreshLettering = async () => {
    await document.fonts.ready
    // The initial frame often used the loaded font already. Keep its sampled field.
    if (!waitingForFont || signal.aborted) return
    resize()
    schedule()
  }
  void refreshLettering()
  const observer = new MutationObserver(() => {
    dark = document.documentElement.dataset.theme === 'dark'
    schedule()
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  input.addEventListener(
    'input',
    () => {
      write()
      schedule()
    },
    { signal }
  )
  input.addEventListener(
    'keydown',
    event => {
      if (event.key === 'Enter' && !event.isComposing) next.click()
    },
    { signal }
  )
  root.addEventListener(
    'pointermove',
    e => {
      pointerX = e.clientX
      pointerY = e.clientY
    },
    { signal }
  )
  const clear = () => {
    pointerX = -1000
    pointerY = -1000
  }
  root.addEventListener('pointerleave', clear, { signal })
  root.addEventListener('pointercancel', clear, { signal })
  return () => {
    document.body.style.removeProperty('--flight-dusk')
    document.body.style.removeProperty('--flight-light')
    controller.abort()
    observer.disconnect()
    image.onload = null
    clearTimeout(buildTask)
    building = undefined
    cancelAnimationFrame(raf)
    dispose()
  }
}
