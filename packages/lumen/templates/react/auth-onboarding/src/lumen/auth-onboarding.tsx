import './lumen-template.css'

import {
  Alert,
  Button,
  Card,
  Checkbox,
  Eyebrow,
  Field,
  FieldError,
  Grid,
  Icon,
  Input,
  Label,
  RadioCard,
  RadioGroup,
  Separator,
  Stepper
} from '@santi020k/lumen-react'
import { useId } from 'react'

const setupSteps = ['Account', 'Workspace', 'Preferences', 'Invite']

export const AuthOnboardingTemplate = () => {
  const updatesId = useId()

  return (
    <main className="lumen-template lumen-template__form-shell">
      <Card className="lumen-template__form" density="spacious">
        <Stepper aria-label="Account setup progress" currentStep={1} steps={setupSteps} />
        <header>
          <Eyebrow>Step 2 of 4</Eyebrow>
          <h1>Create your workspace</h1>
          <p className="lumen-template__muted">We’ll use these details to prepare the right starting point.</p>
        </header>
        <form>
          <Field controlId="workspace-name">
            <Label htmlFor="workspace-name">Workspace name</Label>
            <Input
              autoComplete="organization"
              id="workspace-name"
              name="workspace"
              placeholder="Northstar Labs"
              required
            />
          </Field>
          <Field controlId="work-email" describedBy="work-email-error" invalid>
            <Label htmlFor="work-email">Work email</Label>
            <Input
              aria-describedby="work-email-error"
              aria-invalid="true"
              autoComplete="email"
              defaultValue="maya@example"
              id="work-email"
              name="email"
              required
              type="email"
            />
            <FieldError id="work-email-error" message="Enter a complete email address, such as maya@example.com." />
          </Field>
          <RadioGroup className="lumen-template__choices">
            <legend>What are you setting up?</legend>
            <RadioCard
              defaultChecked
              description="Coordinate projects and collaborators."
              icon={<Icon name="users-round" />}
              id="intent-team"
              label="A team workspace"
              name="intent"
              value="team"
            />
            <RadioCard
              description="Organize individual projects and ideas."
              icon={<Icon name="user-round" />}
              id="intent-personal"
              label="A personal workspace"
              name="intent"
              value="personal"
            />
          </RadioGroup>
          <label className="lumen-template__check" htmlFor={updatesId}>
            <Checkbox defaultChecked id={updatesId} name="updates" value="updates" />
            <span>Send occasional onboarding tips</span>
          </label>
          <div className="lumen-template__actions">
            <Button type="button" variant="ghost">
              <Icon decorative name="arrow-left" size="sm" />
              Back
            </Button>
            <Button type="submit">
              Continue
              <Icon decorative name="arrow-right" size="sm" />
            </Button>
          </div>
        </form>
      </Card>

      <section aria-labelledby="login-examples-title" className="lumen-login-examples">
        <header>
          <Eyebrow>Returning members</Eyebrow>
          <h2 id="login-examples-title">A familiar way back in.</h2>
          <p>Email codes and passkeys, composed with Lumen. These visual examples do not send codes or sign you in.</p>
        </header>
        <Grid className="lumen-login-examples__grid" minItemWidth="18rem">
          <Card aria-labelledby="login-welcome-title" as="article" className="lumen-login-examples__card">
            <h3 id="login-welcome-title">Welcome back</h3>
            <p>Use a saved passkey or receive a code by email.</p>
            {/* Sample controls stay inert: the fieldset is aria-disabled, not disabled, and no handler is attached. */}
            <fieldset
              aria-disabled="true"
              aria-labelledby="login-welcome-title"
              className="lumen-login-examples__controls"
            >
              <Button type="button">
                <Icon decorative name="key-round" size="sm" />
                Sign in with a passkey
              </Button>
              <Separator />
              <Field>
                <Label htmlFor="login-email">Email address</Label>
                <Input
                  autoComplete="email"
                  id="login-email"
                  name="login-email"
                  readOnly
                  type="email"
                  value="member@example.com"
                />
              </Field>
              <Button type="button" variant="secondary">
                Send sign-in code
              </Button>
            </fieldset>
            <p>No password to remember.</p>
          </Card>
          <Card aria-labelledby="login-inbox-title" as="article" className="lumen-login-examples__card">
            <h3 id="login-inbox-title">Check your inbox</h3>
            <p>If this address can sign in, a code will arrive shortly.</p>
            <fieldset
              aria-disabled="true"
              aria-labelledby="login-inbox-title"
              className="lumen-login-examples__controls"
            >
              <Field>
                <Label htmlFor="login-code">Email code</Label>
                <Input
                  aria-describedby="login-code-hint"
                  autoComplete="one-time-code"
                  id="login-code"
                  inputMode="numeric"
                  name="login-code"
                  placeholder="Enter your code"
                  readOnly
                />
                <p id="login-code-hint">Paste the complete code from your email.</p>
              </Field>
              <Button type="button">Verify and continue</Button>
              <Button type="button" variant="ghost">
                Resend code
              </Button>
            </fieldset>
            <p>Entered the wrong address? Return to email sign-in.</p>
          </Card>
          <Card aria-labelledby="login-fallback-title" as="article" className="lumen-login-examples__card">
            <h3 id="login-fallback-title">Try another way</h3>
            <p>You can still use email when your passkey is unavailable.</p>
            <Alert variant="destructive">
              <Icon decorative name="circle-x" />
              <span>Passkey sign-in was canceled. You can try again or request a code by email.</span>
            </Alert>
            <fieldset
              aria-disabled="true"
              aria-labelledby="login-fallback-title"
              className="lumen-login-examples__controls"
            >
              <Button type="button">
                <Icon decorative name="key-round" size="sm" />
                Try passkey again
              </Button>
              <Button type="button" variant="secondary">
                Use an email code
              </Button>
            </fieldset>
            <p>Your existing account and workspace stay the same.</p>
          </Card>
        </Grid>
      </section>
    </main>
  )
}
