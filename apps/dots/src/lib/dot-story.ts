import { bindDotScroll, type DotScrollFrame } from '@santi020k/lumen-dots'
import { ease, lettering, type Point, particles, portrait } from './constellation'
import { sampleWord, wordmark } from './wordmark'

const colors = [
  ['#ff774b', '#ffae73', '#ffdbab', '#ffafd1', '#da9aff', '#aa92ff', '#807cff'],
  ['#5150fa', '#9184ff', '#c1aeff', '#fff6ed', '#ffb6dc', '#f475bc', '#fc8151'],
  ['#ff7742', '#ff9261', '#ffbc88', '#ffe2be', '#ffdab9', '#ffa180', '#ff6969'],
  ['#6342cd', '#4733a1', '#ec4c33', '#ef792d', '#e34862', '#9a3898', '#5336bf'],
  ['#36348b', '#4843c3', '#3276ce', '#229b9b', '#2883d3', '#564fdc', '#373486'],
  ['#8268ff', '#9e74ff', '#ff6db2', '#ff9c6b', '#fc4770', '#b475ff', '#6c7aff'],
  ['#8c73ff', '#ab78ff', '#d784ff', '#df82ff', '#ee88db', '#ff94ac', '#ffa07a'],
  ['#ff8a51', '#ffb67b', '#ffdfa4', '#fff1e3', '#ffd2e6', '#ff99ab', '#ff7968']
] as const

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
  let field: ReturnType<typeof particles> = []
  let face: Point[] = []
  let word: Point[] = []
  let active = -1
  let raf = 0
  let pointerX = -1000
  let pointerY = -1000
  let dark = document.documentElement.dataset.theme === 'dark'
  const write = () => {
    if (!frame) return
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
  const resize = () => {
    if (!frame || signal.aborted) return
    const { width, height } = frame
    const ratio = Math.min(window.devicePixelRatio, 2, 2200 / width)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, (width * ratio) / 2, (height * ratio) / 2)
    field = particles(width, height, face)
    write()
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
    const progress = reduced ? Math.round(frame.progress) : frame.progress
    const index = Math.floor(progress)
    const amount = ease((progress - index - 0.14) / 0.72)
    const stage = Math.round(progress)
    select(stage)
    const paper = !dark && (stage === 3 || stage === 4)
    root.toggleAttribute('data-paper', paper)
    const reveal = ease((progress - 6.76) / 0.24)
    finish.hidden = reveal === 0
    if (reveal) finish.style.transform = `scale(${reveal})`
    const palette = dark && (stage === 3 || stage === 4) ? colors[1] : (colors[stage] ?? colors[0])
    const paths = palette.map(() => new Path2D())
    ctx.clearRect(-width / 2, -height / 2, width, height)
    const birth = ease((intro - 0.06) / 0.94)
    const collapse = 1 - ease((progress - 6.46) / 0.29) + ease((progress - 6.76) / 0.24)
    const mix = amount * (1 - amount) * 4
    const amplitude = height * 0.08
    const weight = 1 - mix
    const spin = time * 0.08
    const last = Math.min(index + 1, 7)
    const factor = width < 700 ? 1.06 : 1.16
    if (birth < 0.05 || collapse < 0.15) {
      ctx.fillStyle = '#ffaf84'
      ctx.shadowColor = '#ff6a42'
      ctx.shadowBlur = 22
      ctx.beginPath()
      ctx.arc(0, 0, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    }
    if (birth > 0.005 && collapse > 0.005)
      for (const [i, p] of field.entries()) {
        const { u, v, z, star, stops: poses } = p
        const from = (index === 6 ? word[i] : poses[index]) ?? star
        const to = (last === 6 ? word[i] : poses[last]) ?? star
        let x = from.x + (to.x - from.x) * amount
        let y = from.y + (to.y - from.y) * amount
        let r = from.size + (to.size - from.size) * amount
        if (index === 0 && amount > 0) {
          x += from.x * mix * 1.3
          y += from.y * mix * 1.3
        }
        x += (u - 0.5) * width * mix * 0.38
        y += (v - 0.5) * height * mix * 0.55
        if (stage === 1) {
          const a = x * Math.cos(spin) - (y + x * 0.28) * 2 * Math.sin(spin)
          y += weight * (x * Math.sin(spin) * 0.5 + (y + x * 0.28) * Math.cos(spin) - a * 0.28 - y)
          x += (a - x) * weight
        }
        if (stage === 3 && i % 6) y += weight * Math.abs(x) * 0.38 * Math.sin(time * 2.6)
        if (stage === 5) {
          const phase = u * 12 + time * 1.6 + v * 3
          y += weight * amplitude * (Math.sin(phase) + Math.cos(phase * 1.65)) * (1 + 0.45 * Math.sin(time + u * 6))
        }
        if (stage === 6) y -= weight * height * 0.072
        if (stage === 0 && i > field.length * 0.65) y += weight * 9 * Math.sin(time * 0.7 + u * 9)
        x *= birth * collapse
        y *= birth * collapse
        if (!reduced && birth === 1 && collapse === 1 && stage !== 7) {
          const dx = x + width / 2 - pointerX
          const dy = y + height / 2 - pointerY
          const distance = Math.sqrt(dx * dx + dy * dy)
          if (distance < 180) {
            const force = (1 - distance / 180) ** 2 * (0.95 + 0.45 * Math.cos(distance / 14 - time * 4))
            x += dx * force
            y += dy * force
          }
        }
        r *= factor * (0.86 + 0.14 * Math.sin(time * 1.5 + z * 14))
        if (stage === 7) r *= collapse * 0.85
        const band = Math.min(
          6,
          Math.max(0, Math.floor(7 * (0.5 + x / width + (y / height) * 0.32 + 0.14 * (z - 0.5))))
        )
        if (r > 0.08) {
          const path = paths[band]
          if (!path) continue
          path.moveTo(x + r, y)
          path.arc(x, y, r, 0, Math.PI * 2)
        }
      }
    paths.forEach((path, i) => {
      ctx.fillStyle = palette[i] ?? palette[0]
      ctx.fill(path)
    })
    if (!reduced && stage !== 7) raf = requestAnimationFrame(draw)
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
    if (changed) resize()
    schedule()
  })
  const image = new Image()
  image.onload = () => {
    face = portrait(image)
    resize()
    schedule()
  }
  image.src = '/afterglow-source.webp'
  const refreshLettering = async () => {
    await document.fonts.ready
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
    controller.abort()
    observer.disconnect()
    image.onload = null
    cancelAnimationFrame(raf)
    dispose()
  }
}
