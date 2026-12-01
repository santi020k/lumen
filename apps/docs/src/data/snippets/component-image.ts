export const astroImageOptimizationExample = `---
import { Image } from '@santi020k/lumen-astro'
import hero from '../assets/hero.jpg'
---

<Image
  alt="Mountain valley at sunrise"
  layout="full-width"
  priority
  quality={80}
  src={hero}
/>`
