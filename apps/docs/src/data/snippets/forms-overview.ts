export const nativeExample = `---
import { Button, Field, FieldError, Form, Input, Label } from '@santi020k/lumen-astro'
---

<Form action="/profile" method="POST">
  <Field controlId="email" describedBy="email-error">
    <Label for="email">Email</Label>
    <Input
      aria-describedby="email-error"
      id="email"
      name="email"
      required
      type="email"
    />
    <FieldError id="email-error" />
  </Field>
  <Button type="submit">Save profile</Button>
</Form>`
