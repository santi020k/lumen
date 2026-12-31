import { lumenButtonPresets as buttons, lumenActionGroups as groups } from '@santi020k/lumen-core'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Form,
  Label,
  Progress,
  RadioGroup,
  Select,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger
} from '@santi020k/lumen-react'
import { SelectField, TextField } from '@santi020k/lumen-react/form-controls'
import { type SubmitEvent, useEffect, useRef, useState } from 'react'

type Stage = 'signin' | 'onboarding' | 'workspace'
type Role = 'Owner' | 'Admin' | 'Member'
type PlanId = 'starter' | 'team' | 'scale'

interface Member {
  email: string
  name: string
  role: Role
}

const roleOptions = ['Admin', 'Member'].map(value => ({ label: value, value }))
const sizeOptions = ['Just me', '2–10', '11–50', '51+'].map(value => ({ label: value, value }))

const plans = [
  { id: 'starter', name: 'Starter', price: '$0', seats: 3 },
  { id: 'team', name: 'Team', price: '$12 per seat', seats: 10 },
  { id: 'scale', name: 'Scale', price: '$24 per seat', seats: 50 }
] as const satisfies readonly { id: PlanId; name: string; price: string; seats: number }[]

const seedMembers: Member[] = [
  { email: 'maya@northwind.test', name: 'Maya Chen', role: 'Admin' },
  { email: 'jon@northwind.test', name: 'Jon Bell', role: 'Member' }
]

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u
const isEmail = (value: string) => value.length <= 254 && emailPattern.test(value)
const nameFromEmail = (email: string) => {
  const local = email.split('@')[0] ?? email

  return local.charAt(0).toUpperCase() + local.slice(1)
}

const initialSettings = { digest: true, mentions: true, twoStep: false }

export const StarterApp = () => {
  const [stage, setStage] = useState<Stage>('signin')
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [simulateOutage, setSimulateOutage] = useState(false)
  const [signInError, setSignInError] = useState('')
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState(1)
  const [workspace, setWorkspace] = useState('')
  const [teamSize, setTeamSize] = useState('')
  const [onboardingError, setOnboardingError] = useState('')
  const [tab, setTab] = useState('team')
  const [members, setMembers] = useState<Member[]>([])
  const [invite, setInvite] = useState({ email: '', role: 'Member' as Role })
  const [inviteError, setInviteError] = useState('')
  const [removed, setRemoved] = useState<{ index: number; member: Member } | undefined>()
  const [settings, setSettings] = useState(initialSettings)
  const [displayName, setDisplayName] = useState('')
  const [settingsError, setSettingsError] = useState('')
  const [plan, setPlan] = useState<PlanId>('starter')
  const [pendingPlan, setPendingPlan] = useState<PlanId>('starter')
  const [billingError, setBillingError] = useState('')
  const [status, setStatus] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const timerRef = useRef<number | undefined>(undefined)

  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current)
    },
    []
  )

  const focusHeading = () => requestAnimationFrame(() => headingRef.current?.focus())
  const focusById = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus())

  const reset = () => {
    window.clearTimeout(timerRef.current)
    setStage('signin')
    setEmail('')
    setEmailError('')
    setSimulateOutage(false)
    setSignInError('')
    setBusy(false)
    setStep(1)
    setWorkspace('')
    setTeamSize('')
    setOnboardingError('')
    setTab('team')
    setMembers([])
    setInvite({ email: '', role: 'Member' })
    setInviteError('')
    setRemoved(undefined)
    setSettings(initialSettings)
    setDisplayName('')
    setSettingsError('')
    setPlan('starter')
    setPendingPlan('starter')
    setBillingError('')
    setStatus('Demo reset. Nothing was stored.')
    focusHeading()
  }

  const signIn = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSignInError('')

    const value = email.trim()

    if (!isEmail(value)) {
      setEmailError('Enter an email address such as name@company.com.')

      return
    }

    setEmailError('')
    setBusy(true)

    // Local stand-in for an identity provider; no password or token is collected or sent.
    timerRef.current = window.setTimeout(() => {
      setBusy(false)

      if (simulateOutage) {
        setSignInError('The sign-in service did not respond. Your email is kept; try again.')
        setSimulateOutage(false)

        return
      }

      setDisplayName(nameFromEmail(value))
      setStage('onboarding')
      focusHeading()
    }, 400)
  }

  const nextStep = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (step === 1) {
      const name = workspace.trim()

      if (name.length < 2 || name.length > 40) {
        setOnboardingError('Use 2 to 40 characters for the workspace name.')

        return
      }

      setOnboardingError('')
      setStep(2)

      return
    }

    if (!teamSize) {
      setOnboardingError('Choose a team size to continue.')

      return
    }

    setOnboardingError('')
    const ownerEmail = email.trim().toLowerCase()

    // The owner may share an address with a sample teammate; keep one row per email.
    setMembers([
      { email: ownerEmail, name: displayName, role: 'Owner' },
      ...seedMembers.filter(member => member.email !== ownerEmail)
    ])
    setStage('workspace')
    setStatus(`Welcome to ${workspace.trim()}.`)
    focusHeading()
  }

  const seatLimit = plans.find(item => item.id === plan)?.seats ?? 0

  const addMember = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const value = invite.email.trim().toLowerCase()
    let error = ''

    if (!isEmail(value)) error = 'Enter a valid email address.'
    else if (members.some(member => member.email.toLowerCase() === value)) error = 'This person is already on the team.'
    else if (members.length >= seatLimit)
      error = `Your plan includes ${seatLimit} seats. Upgrade in Billing to add more people.`

    setInviteError(error)

    if (error) return

    setMembers(current => [...current, { email: value, name: nameFromEmail(value), role: invite.role }])
    setInvite({ email: '', role: 'Member' })
    // The invite may re-add the removed person or use the freed seat, so the undo is stale.
    setRemoved(undefined)
    setStatus(`Invited ${value} as ${invite.role}.`)
  }

  const removeMember = (index: number) => {
    const member = members[index]

    if (!member) return

    setMembers(current => current.filter((_, position) => position !== index))
    setRemoved({ index, member })
    setStatus(`Removed ${member.name}.`)
    focusById('saas-undo')
  }

  const undoRemove = () => {
    if (!removed) return

    const { index, member } = removed

    setRemoved(undefined)

    if (members.some(item => item.email.toLowerCase() === member.email.toLowerCase())) {
      setStatus(`${member.name} is already on the team.`)
      focusHeading()

      return
    }

    if (members.length >= seatLimit) {
      setStatus(`Your plan includes ${seatLimit} seats, so ${member.name} can’t be restored. Upgrade in Billing first.`)
      focusHeading()

      return
    }

    setMembers(current => [...current.slice(0, index), member, ...current.slice(index)])
    setStatus(`Restored ${member.name}.`)
    focusById(`saas-remove-${member.email}`)
  }

  const saveSettings = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const name = displayName.trim()

    if (!name || name.length > 60) {
      setSettingsError('Use 1 to 60 characters for your display name.')

      return
    }

    setSettingsError('')
    setStatus('Settings saved.')
  }

  const changePlan = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const target = plans.find(item => item.id === pendingPlan)

    if (!target || target.id === plan) {
      setBillingError('Choose a different plan first.')

      return
    }

    if (members.length > target.seats) {
      setBillingError(
        `${target.name} includes ${target.seats} seats and your team has ${members.length}. Remove people first.`
      )

      return
    }

    setBillingError('')
    setPlan(target.id)
    setStatus(`Plan changed to ${target.name}. No payment was taken in this demo.`)
  }

  return (
    <div className="starter-app" data-starter="saas">
      <header className="starter-app__header">
        <strong>Northwind</strong>
        {stage === 'workspace' && <Badge variant="secondary">{workspace.trim()}</Badge>}
        <Button onClick={reset} variant="ghost">
          Reset demo
        </Button>
      </header>
      <p aria-live="polite" className="starter-app__status" role="status">
        {status}
      </p>

      <main className="starter-app__main">
        {stage === 'signin' && (
          <Card as="section" aria-labelledby="saas-heading">
            <CardHeader>
              <CardTitle as="h1" id="saas-heading" ref={headingRef} tabIndex={-1}>
                Sign in to Northwind
              </CardTitle>
              <CardDescription>
                Demo sign-in: enter any email. This starter never asks for or stores a password.
              </CardDescription>
            </CardHeader>
            <Form preset="soft" noValidate onSubmit={signIn}>
              <CardContent>
                {signInError && (
                  <Alert role="alert" variant="destructive">
                    <strong>Couldn’t sign in</strong>
                    <p>{signInError}</p>
                  </Alert>
                )}
                <TextField
                  error={emailError}
                  label="Work email"
                  required
                  name="email"
                  autoComplete="email"
                  onChange={event => {
                    setEmail(event.currentTarget.value)
                  }}
                  type="email"
                  value={email}
                />
                <Label className="starter-app__check">
                  <Checkbox
                    checked={simulateOutage}
                    onChange={event => {
                      setSimulateOutage(event.currentTarget.checked)
                    }}
                  />
                  Simulate a sign-in outage
                </Label>
              </CardContent>
              <CardFooter>
                <Button loading={busy} type="submit">
                  {signInError ? 'Try again' : 'Continue'}
                </Button>
              </CardFooter>
            </Form>
          </Card>
        )}

        {stage === 'onboarding' && (
          <Card as="section" aria-labelledby="saas-heading">
            <CardHeader>
              <CardTitle as="h1" id="saas-heading" ref={headingRef} tabIndex={-1}>
                Set up your workspace
              </CardTitle>
              <CardDescription>Step {step} of 2</CardDescription>
              <Progress aria-label={`Step ${step} of 2`} max={2} value={step} />
            </CardHeader>
            <Form preset="soft" noValidate onSubmit={nextStep}>
              <CardContent>
                {step === 1 ? (
                  <TextField
                    error={onboardingError}
                    hint="People see this name in invitations."
                    label="Workspace name"
                    required
                    name="workspace"
                    autoComplete="organization"
                    maxLength={40}
                    onChange={event => {
                      setWorkspace(event.currentTarget.value)
                    }}
                    value={workspace}
                  />
                ) : (
                  <SelectField
                    error={onboardingError}
                    label="Team size"
                    required
                    name="teamSize"
                    onValueChange={setTeamSize}
                    options={sizeOptions}
                    placeholder="Choose a size"
                    value={teamSize}
                  />
                )}
              </CardContent>
              <CardFooter>
                {step === 2 && (
                  <Button
                    onClick={() => {
                      setOnboardingError('')
                      setStep(1)
                    }}
                    {...groups.steps.back}
                  >
                    Back
                  </Button>
                )}
                <Button {...groups.steps.next}>{step === 1 ? 'Next' : 'Finish setup'}</Button>
              </CardFooter>
            </Form>
          </Card>
        )}

        {stage === 'workspace' && (
          <section aria-labelledby="saas-heading" className="starter-app__workspace">
            <h1 id="saas-heading" ref={headingRef} tabIndex={-1}>
              {workspace.trim()}
            </h1>
            <Tabs onValueChange={setTab} value={tab}>
              <TabsList aria-label="Workspace">
                <TabsTrigger value="team">Team</TabsTrigger>
                <TabsTrigger value="settings">Settings</TabsTrigger>
                <TabsTrigger value="billing">Billing</TabsTrigger>
              </TabsList>

              <TabsPanel value="team">
                <h2>
                  Team <Badge variant="outline">{`${members.length} of ${seatLimit} seats`}</Badge>
                </h2>
                {removed && (
                  <Alert role="status">
                    <p>{removed.member.name} was removed.</p>
                    <Button id="saas-undo" onClick={undoRemove} {...buttons.compact}>
                      Undo
                    </Button>
                  </Alert>
                )}
                <Table aria-label="Team members" layout="records">
                  <table>
                    <TableHeader>
                      <TableRow>
                        <TableCell header record="title">
                          Name
                        </TableCell>
                        <TableCell header>Role</TableCell>
                        <TableCell header>Actions</TableCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.map((member, index) => (
                        <TableRow key={member.email}>
                          <TableCell record="title">
                            {member.name}
                            <span className="starter-app__meta">{member.email}</span>
                          </TableCell>
                          <TableCell>
                            {member.role === 'Owner' ? (
                              <Badge>Owner</Badge>
                            ) : (
                              <Select
                                aria-label={`Role for ${member.name}`}
                                onValueChange={role => {
                                  setMembers(current =>
                                    current.map(item =>
                                      item.email === member.email ? { ...item, role: role as Role } : item
                                    )
                                  )
                                }}
                                options={roleOptions}
                                value={member.role}
                                visualSize="sm"
                              />
                            )}
                          </TableCell>
                          <TableCell record="actions">
                            {member.role !== 'Owner' && (
                              <Button
                                aria-label={`Remove ${member.name}`}
                                id={`saas-remove-${member.email}`}
                                onClick={() => {
                                  removeMember(index)
                                }}
                                {...buttons.compactGhost}
                              >
                                Remove
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </table>
                </Table>
                <Form
                  preset="soft"
                  density="compact"
                  className="starter-app__inline-form"
                  noValidate
                  onSubmit={addMember}
                >
                  <TextField
                    error={inviteError}
                    label="Invite by email"
                    name="inviteEmail"
                    onChange={event => {
                      setInvite({ ...invite, email: event.currentTarget.value })
                    }}
                    type="email"
                    value={invite.email}
                  />
                  <SelectField
                    label="Role"
                    name="role"
                    onValueChange={role => {
                      setInvite({ ...invite, role: role as Role })
                    }}
                    options={roleOptions}
                    value={invite.role}
                  />
                  <Button type="submit">Send invite</Button>
                </Form>
              </TabsPanel>

              <TabsPanel value="settings">
                <Form preset="soft" noValidate onSubmit={saveSettings}>
                  <h2>Settings</h2>
                  <TextField
                    error={settingsError}
                    label="Display name"
                    required
                    name="displayName"
                    autoComplete="name"
                    maxLength={60}
                    onChange={event => {
                      setDisplayName(event.currentTarget.value)
                    }}
                    value={displayName}
                  />
                  {(
                    [
                      ['mentions', 'Email me when someone mentions me'],
                      ['digest', 'Send a weekly activity digest'],
                      ['twoStep', 'Require two-step verification for the team']
                    ] as const
                  ).map(([key, label]) => (
                    <Label className="starter-app__check" key={key}>
                      <Switch
                        checked={settings[key]}
                        onChange={event => {
                          setSettings({ ...settings, [key]: event.currentTarget.checked })
                        }}
                      />
                      {label}
                    </Label>
                  ))}
                  <Button type="submit">Save settings</Button>
                </Form>
              </TabsPanel>

              <TabsPanel value="billing">
                <Form preset="soft" noValidate onSubmit={changePlan}>
                  <RadioGroup aria-describedby={billingError ? 'saas-billing-error' : undefined}>
                    <legend>Plan</legend>
                    {plans.map(item => (
                      <Label key={item.id}>
                        <input
                          checked={pendingPlan === item.id}
                          name="plan"
                          onChange={() => {
                            setPendingPlan(item.id)
                          }}
                          type="radio"
                          value={item.id}
                        />
                        {item.name} · {item.price} · up to {item.seats} seats
                        {plan === item.id && <Badge variant="success">Current</Badge>}
                      </Label>
                    ))}
                  </RadioGroup>
                  {billingError && (
                    <Alert id="saas-billing-error" role="alert" variant="destructive">
                      <p>{billingError}</p>
                    </Alert>
                  )}
                  <Button disabled={pendingPlan === plan} type="submit">
                    Change plan
                  </Button>
                </Form>
              </TabsPanel>
            </Tabs>
          </section>
        )}
      </main>
    </div>
  )
}
