export const compositionExample = `---
import { Badge, Card, Stack } from '@santi020k/lumen-astro'
---

<Card as="section" aria-labelledby="activity-title">
  <Stack gap="group">
    <h2 id="activity-title">Project activity</h2>
    <p>Your team's latest work, in one place.</p>
    <Badge variant="outline">Updated today</Badge>
  </Stack>
</Card>`
