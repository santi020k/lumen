export const astroScreenExample = `---
import '@santi020k/lumen-astro/styles.css'
import { Alert, Button, Card, Form, Switch } from '@santi020k/lumen-astro'
import { TextField } from '@santi020k/lumen-astro/form-controls'
---

<Card as="section" aria-labelledby="profile-title">
  <h2 id="profile-title">Profile</h2>
  <Form preset="soft">
    <TextField label="Display name" name="displayName" required />
    <Switch name="productUpdates">Product updates</Switch>
    <Button type="submit">Save changes</Button>
  </Form>
  <Alert role="status">Changes are saved after a successful response.</Alert>
</Card>`
