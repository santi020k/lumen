import './lumen-template.css'

import {
  Badge,
  ButtonLink,
  Card,
  Link,
  Progress,
  Sidebar,
  Stat,
  Table,
  Timeline,
  TimelineItem
} from '@santi020k/lumen-react'

export const ProjectWorkspaceTemplate = () => (
  <div className="lumen-template lumen-template__shell lumen-template--product">
    <Sidebar className="lumen-template__sidebar">
      <strong>Relay Projects</strong>
      <nav aria-label="Projects">
        <Link aria-current="page" href="#overview">
          Overview
        </Link>
        <Link href="#projects">Projects</Link>
        <Link href="#activity">Activity</Link>
      </nav>
    </Sidebar>
    <main className="lumen-template__main" id="overview">
      <header className="lumen-template__header">
        <div>
          <p className="lumen-template__eyebrow">Team delivery</p>
          <h1>Team workspace</h1>
          <p>Priorities, delivery health, and next decisions.</p>
        </div>
        <ButtonLink href="#projects">Review priorities</ButtonLink>
      </header>
      <Card variant="muted" className="lumen-template__focus" aria-labelledby="workspace-focus">
        <div>
          <p className="lumen-template__eyebrow">This week’s focus</p>
          <h2 id="workspace-focus">Make room for the next milestone.</h2>
          <p>Mobile checkout is nearly ready. Resolve the billing retry decision to keep the team moving.</p>
        </div>
        <div className="lumen-template__focus-progress">
          <span>Mobile checkout</span>
          <strong>72%</strong>
          <Progress aria-label="Mobile checkout is 72% complete" value={72} />
          <span>Next milestone · July 8</span>
        </div>
      </Card>
      <section
        className="lumen-template__metrics"
        aria-label="Delivery metrics"
      >
        <Card variant="unstyled" className="lumen-template__metric">
          <Stat variant="bare" label="Open tasks" value="42" />
          <Badge variant="warning">6 due soon</Badge>
        </Card>
        <Card variant="unstyled" className="lumen-template__metric">
          <Stat variant="bare" label="Milestones reached" value="18" />
          <Badge variant="success">+4</Badge>
        </Card>
        <Card variant="unstyled" className="lumen-template__metric">
          <Stat variant="bare" label="At-risk projects" value="2" />
          <Badge variant="destructive">Needs help</Badge>
        </Card>
        <Card variant="unstyled" className="lumen-template__metric">
          <Stat variant="bare" label="Delivery velocity" value="46 pts" />
          <Badge variant="success">+6.4%</Badge>
        </Card>
      </section>
      <section className="lumen-template__grid">
        <Card variant="unstyled" className="lumen-template__panel">
          <h2>Active workstreams</h2>
          <p>Mobile checkout · 72%</p>
          <Progress aria-label="Mobile checkout is 72% complete" value={72} />
          <p>Billing migration · 54%</p>
          <Progress aria-label="Billing migration is 54% complete" value={54} />
        </Card>
        <Card variant="unstyled" className="lumen-template__panel" id="activity">
          <h2>Recent activity</h2>
          <Timeline>
            <TimelineItem>Amina completed checkout validation</TimelineItem>
            <TimelineItem>Jon reviewed billing retries</TimelineItem>
            <TimelineItem>Nora moved tokens to review</TimelineItem>
          </Timeline>
        </Card>
      </section>
      <Card variant="unstyled" className="lumen-template__panel" id="projects">
        <div className="lumen-template__section-header">
          <h2>Priority projects</h2>
          <Badge variant="secondary">Latest updates</Badge>
        </div>
        <Table className="lumen-template__table">
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Progress</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Mobile checkout</td>
                <td>Amina</td>
                <td>
                  <Badge variant="success">Active</Badge>
                </td>
                <td>72%</td>
              </tr>
              <tr>
                <td>Billing migration</td>
                <td>Jon</td>
                <td>
                  <Badge variant="destructive">At risk</Badge>
                </td>
                <td>54%</td>
              </tr>
            </tbody>
          </table>
        </Table>
      </Card>
    </main>
  </div>
)
