export const astro = `---
import { Image } from '@santi020k/lumen-astro'
import still from '@santi020k/lumen/lu/still.webp'
import '@santi020k/lumen/lu/styles.css'
---
<span class="lumen-lu" data-project-lu role="img" aria-label="Lu">
  <Image src={still} width={320} height={352} alt="" radius="none" />
</span>
<script>
  import { mountLu, type LuPlayer } from '@santi020k/lumen/lu'
  import atlas from '@santi020k/lumen/lu/sprites.webp?url'

  const players = new Map<HTMLElement, LuPlayer>()
  const mount = () => {
    for (const host of document.querySelectorAll<HTMLElement>('[data-project-lu]')) {
      if (players.has(host)) continue
      const player = mountLu(host, { atlas })
      // Connect a Lumen Button to player.play() and player.pause().
      players.set(host, player)
    }
  }
  mount()
  document.addEventListener('astro:page-load', mount)
  document.addEventListener('astro:before-swap', () => {
    for (const player of players.values()) player.destroy()
    players.clear()
  })
</script>`
