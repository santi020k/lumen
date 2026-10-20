import { Button, Card, RevealGroup, ScrollReveal } from '@santi020k/lumen-react'

export const TallReveal = () => (
  <>
    {[false, true].map(once => (
      <section key={String(once)}>
        <h2>{once ? 'One entrance' : 'Repeated entrances'}</h2>
        <ScrollReveal threshold={0.5} data-tall-id={`${once}-single`} once={once}>
          <Card className="tall-content">
            <h3>Long section</h3>
            <Button>Section end</Button>
          </Card>
        </ScrollReveal>
        <RevealGroup data-tall-id={`${once}-group`} once={once}>
          {['First', 'Middle', 'Last'].map(label => (
            <Card className="tall-content" key={label}>
              <h3>
                {label}
                {' '}
                card
              </h3>
              <Button>
                {label}
                {' '}
                action
              </Button>
            </Card>
          ))}
        </RevealGroup>
      </section>
    ))}
  </>
)
