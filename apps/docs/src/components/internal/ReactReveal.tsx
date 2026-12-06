import { Button, Card, CardFooter, RevealGroup, ScrollReveal } from '@santi020k/lumen-react'

export const ReactReveal = () => (
  <>
    {/* On screen when enhancement binds, so its controls stay where they are. */}
    <section aria-labelledby="visible-heading">
      <h2 id="visible-heading">Already on screen</h2>
      <RevealGroup data-reveal-id="visible-group">
        {['Read', 'Compare'].map(label => (
          <Card key={label}>
            <h3>{label}</h3>
            <p>Controls that were usable before enhancement keep their place.</p>
            <CardFooter>
              <Button type="button">{label} now</Button>
            </CardFooter>
          </Card>
        ))}
      </RevealGroup>
    </section>
    {/* Every other example starts below the fold, so each one binds and enters. */}
    <div data-reveal-spacer aria-hidden="true" />
    {[false, true].map(once => {
      const mode = once ? 'once' : 'repeat'

      return (
        <section key={mode} aria-labelledby={`${mode}-heading`}>
          <h2 id={`${mode}-heading`}>{once ? 'One entrance' : 'Repeating entrances'}</h2>
          <ScrollReveal animation="slide-up" data-reveal-id={`${mode}-single`} once={once}>
            <Card>
              <h3>Single reveal</h3>
              <p>Content stays readable as the text grows and the viewport changes.</p>
              <CardFooter>
                <Button type="button">Explore {mode}</Button>
              </CardFooter>
            </Card>
          </ScrollReveal>
          <RevealGroup data-reveal-id={`${mode}-group`} once={once}>
            {['Plan', 'Build', 'Review'].map(label => (
              <Card key={label}>
                <h3>{label}</h3>
                <p>Clear headings, flexible spacing, and keyboard access at every text size.</p>
                <CardFooter>
                  <Button type="button">
                    {label} {mode}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </RevealGroup>
        </section>
      )
    })}
    <div data-reveal-spacer aria-hidden="true" />
    <p id="end">End of the reveal examples.</p>
  </>
)
