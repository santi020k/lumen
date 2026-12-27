import { createLumenDotDrawingPath } from '@santi020k/lumen-core'

const diamond = 'M18 1 35 18 18 35 1 18Z'
export const textAttribute = (word: string) =>
  word.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

interface StudioState {
  mode: string
  pattern: string
  speed: number
  tone: string
  word: string
  cells: string
  target: string
  config?: string
}

export const studioCode = ({ mode, pattern, speed, tone, word, cells, target, config }: StudioState): string => {
  const elements = target === 'elements'
  const numeric = (n: number) => (elements ? `"${n}"` : `{${n}}`)
  let name = 'Spectrum'
  let props = `speed=${numeric(speed)}`

  if (mode === 'text') {
    name = 'Text'
    props = `text=${elements ? `"${textAttribute(word)}"` : `{${JSON.stringify(word)}}`} count=${numeric(1500)}`
  } else if (mode === 'svg' || mode === 'draw') {
    name = 'Morph'
    props = `label="Custom mark" ${elements ? 'view-box' : 'viewBox'}="0 0 36 36" count=${numeric(900)} path="${createLumenDotDrawingPath(cells) || diamond}"`
  } else if (pattern !== 'spectrum') {
    name = 'Field'
    props = `pattern="${pattern}" density="high" calm=${elements ? '"false"' : '{false}'} ${props}`
  }
  const settings = elements
    ? `"${textAttribute(config ?? '')}"`
    : `{${JSON.stringify(config ?? '').replaceAll('<', '\\u003c')}}`
  const extra = config ? `data-composition="true" data-config=${settings} ` : ''
  const attrs = `${extra}tone="${tone}" ${props}`
  const tag = `lumen-dot-${name.toLowerCase()}`

  return elements ? `<${tag} ${attrs}></${tag}>` : `<Dot${name} ${attrs} />`
}
