export const example = `---
import { Button, Card, Field, Input, Label, Stack } from '@santi020k/lumen-astro'
---

<Card>
  <Stack gap="group">
    <Field>
      <Label for="workspace">Workspace name</Label>
      <Input id="workspace" value="Lumen Labs" />
    </Field>
    <Stack direction="horizontal" gap="related" wrap>
      <Button>Save changes</Button>
      <Button variant="outline">Cancel</Button>
    </Stack>
  </Stack>
</Card>`
