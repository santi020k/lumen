import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Form,
  Stack
} from '@santi020k/lumen-react'
import { TextField } from '@santi020k/lumen-react/form-controls'

export const ContentFlowSettingsRecipe = () => (
  <Card as="section" aria-labelledby="notification-heading">
    <CardHeader>
      <CardTitle as="h2" id="notification-heading">
        Notifications
      </CardTitle>
      <CardDescription>Choose where your team receives updates.</CardDescription>
    </CardHeader>
    <Form preset="soft" method="dialog">
      <CardContent>
        <Stack gap="group">
          <TextField id="team-name" label="Team name" name="team" autoComplete="organization" />
          <TextField id="team-email" label="Team email" name="email" type="email" autoComplete="email" />
        </Stack>
      </CardContent>
      <CardFooter>
        <Button type="submit">Save preferences</Button>
        <Button type="reset" variant="secondary">
          Discard changes
        </Button>
      </CardFooter>
    </Form>
  </Card>
)
