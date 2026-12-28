import { Alert, Button, Card, CardContent, CardHeader, CardTitle, Form, FormActions } from '@santi020k/lumen-react'
import { TextField } from '@santi020k/lumen-react/form-controls'
import { useId, useState } from 'react'

export default function NotificationPreferences() {
  const id = useId()
  const [email, setEmail] = useState('ada@example.com')
  const [details, setDetails] = useState(false)
  const [savedEmail, setSavedEmail] = useState<string | null>(null)

  return (
    <Card as="section" aria-labelledby={`${id}-title`}>
      <CardHeader>
        <CardTitle as="h2" id={`${id}-title`}>
          Notification preferences
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Form
          preset="soft"
          onSubmit={event => {
            event.preventDefault()

            setSavedEmail(email)
          }}
        >
          <TextField
            label="Email address"
            id={`${id}-email`}
            name="email"
            required
            type="email"
            value={email}
            onChange={event => {
              setEmail(event.target.value)
              setSavedEmail(null)
            }}
          />
          <FormActions>
            <Button
              aria-controls={`${id}-details`}
              aria-expanded={details}
              onClick={() => {
                setDetails(!details)
              }}
              type="button"
              variant="outline"
            >
              Show delivery details
            </Button>
            <Button type="submit">Save preferences</Button>
          </FormActions>
          <p hidden={!details} id={`${id}-details`}>
            Weekly summaries arrive on Monday.
          </p>
          <Alert hidden={savedEmail === null} role="status" variant="success">
            {savedEmail === null ? '' : `Preferences saved for ${savedEmail}.`}
          </Alert>
        </Form>
      </CardContent>
    </Card>
  )
}
