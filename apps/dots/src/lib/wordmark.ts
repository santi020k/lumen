import type { DotsScene } from '@santi020k/lumen-dots'

// DotScene serializes colors as hex. Use Lumen's brand, accent and both violet ramps.
export const lumenColors = ['#4a2cdd', '#6d2bca', '#998ae5', '#aa99ff']
const lumen = { name: 'Lumen', colors: lumenColors }
export const palettes = [
  lumen,
  { name: 'Ember', colors: ['#ff512e', '#ff9960', '#ffd6ad'] },
  { name: 'Orchid', colors: ['#8c73ff', '#df82ff', '#ff94ac'] },
  { name: 'Lagoon', colors: ['#347eff', '#37e1ef', '#adffbd'] },
  { name: 'Citrus', colors: ['#9dea45', '#fff79a', '#ffad47'] }
]
export const sampleWord = 'Motion'

export const wordArt = (value: string, palette: number) => {
  const word = value.trim() || sampleWord
  return {
    pattern: 'magnet',
    gesture: 'magnet',
    colors: palettes[palette]?.colors ?? lumen.colors,
    weight: 850,
    density: 3900,
    size: Math.min(1.48, 12 / Array.from(word).length),
    elasticity: 0.85,
    text: word
  } satisfies DotsScene
}

/** Keep visitor text in the fragment, including when following the link without the client router. */
export const wordmark = (value: string, palette: number) => {
  const art = wordArt(value, palette)
  const word = art.text
  const config = JSON.stringify(art)
  const params = new URLSearchParams({ mode: 'text', word, design: config })

  return { config, href: `/studio#${params.toString()}` }
}
