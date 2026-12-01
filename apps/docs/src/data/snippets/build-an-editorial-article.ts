export const layoutSource = `---
import UIPrimitives from '@santi020k/lumen-astro/runtime'
---
<html lang="en">
  <body>
    <slot />
    <UIPrimitives />
  </body>
</html>`

export const proseSource = `---
import { Image, Prose } from '@santi020k/lumen-astro'
---
<Prose appearance="editorial">
  <h2 id="principle">Keep the reading path clear</h2>
  <blockquote>
    <p>Your quoted passage.</p>
    <footer>From <cite>The quoted work</cite></footer>
  </blockquote>
  <figure>
    <Image src="/illustration.svg" alt="Describe the image" width="960" height="600" radius="none" />
    <figcaption>Your authored caption.</figcaption>
  </figure>
</Prose>`

export const articleSource = `---
import ArticleReading from '../lumen/article-reading.astro'
const chapters = [{ id: 'design', label: 'Design the reading path' }]
---
<ArticleReading articleId="story" chapters={chapters}>
  <section id="design">
    <h2>Design the reading path</h2>
    <p>Your original article goes here.</p>
  </section>
</ArticleReading>`
