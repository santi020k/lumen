'use client'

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
  InputOTP,
  Label,
  RadioCard,
  RadioGroup,
  Separator,
  Stepper
} from '@santi020k/lumen-react'
import { type ReactNode, useEffect, useId, useRef } from 'react'

import { bindAuthResend, type RequestCode } from './auth-resend.js'

const setupSteps = ['Account', 'Workspace', 'Preferences', 'Invite']

export interface AuthOnboardingProps {
  captcha?: ReactNode
  oauth?: ReactNode
  onResend?: RequestCode
  resendAt?: number
}

export const AuthOnboardingTemplate = ({ captcha, oauth, onResend, resendAt }: AuthOnboardingProps = {}) => {
  const updatesId = useId()
  const resend = useRef<HTMLDivElement>(null)
  const request = useRef(onResend)
  const enabled = Boolean(onResend)

  useEffect(() => {
    request.current = onResend
  }, [onResend])

  useEffect(() => {
    if (!resend.current || !enabled) return

    return bindAuthResend(
      resend.current,
      signal => {
        if (!request.current) return Promise.reject(new Error('Missing resend handler.'))
        return request.current(signal)
      },
      resendAt
    )
  }, [enabled, resendAt])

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
            <fieldset aria-labelledby="login-welcome-title" className="lumen-login-examples__controls">
              <Button type="button" disabled>
                <Icon decorative name="key-round" size="sm" />
                Sign in with a passkey
              </Button>
              {oauth ?? (
                <Button type="button" variant="outline" disabled>
                  Continue with OAuth
                </Button>
              )}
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
              {captcha}
              <Button type="button" variant="secondary">
                Send sign-in code
              </Button>
            </fieldset>
            <p>No password to remember.</p>
          </Card>
          <Card aria-labelledby="login-inbox-title" as="article" className="lumen-login-examples__card">
            <h3 id="login-inbox-title">Check your inbox</h3>
            <p>If this address can sign in, a code will arrive shortly.</p>
            <fieldset aria-labelledby="login-inbox-title" className="lumen-login-examples__controls">
              <Field>
                <Label htmlFor="login-code">Email code</Label>
                <InputOTP
                  length={6}
                  aria-describedby="login-code-hint"
                  autoComplete="one-time-code"
                  id="login-code"
                  inputMode="numeric"
                  name="login-code"
                  pattern="[0-9]{6}"
                  required
                />
                <p id="login-code-hint">Paste the complete code from your email.</p>
              </Field>
              <Button type="button" disabled>
                Verify and continue
              </Button>
              <div data-auth-resend ref={resend}>
                <Button type="button" variant="ghost" data-resend disabled>
                  <span data-resend-label>Resend code</span>
                </Button>
                <p data-resend-status role="status" />
              </div>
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
