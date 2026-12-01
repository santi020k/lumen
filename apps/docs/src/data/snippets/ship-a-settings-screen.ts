export const astroScreenExample = `---
import '@santi020k/lumen-astro/styles.css'
import { Alert, Button, Card, Field, Input, Label, Switch } from '@santi020k/lumen-astro'
---

<Card as="section" aria-labelledby="profile-title">
  <h2 id="profile-title">Profile</h2>
  <form data-ui-form>
    <Field>
      <Label for="display-name">Display name</Label>
      <Input id="display-name" name="displayName" required />
    </Field>
    <Switch name="productUpdates">Product updates</Switch>
    <Button type="submit">Save changes</Button>
  </form>
  <Alert role="status">Changes are saved after a successful response.</Alert>
</Card>`
