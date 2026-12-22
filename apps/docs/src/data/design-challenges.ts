import type { DesignSettings } from '../lib/design-playground.js'

interface Challenge {
  slug: string
  name: string
  description: string
  assets?: readonly string[]
  title: string
  direction: DesignSettings['direction']
  task: string
  decision: string
  phone: string
  wide: string
}

export const challenges = [
  {
    slug: 'festival',
    name: 'Low Tide',
    description:
      'Filter a two-stage festival schedule by arrival time and stage. Try the interactive program and copy the responsive Astro component.',
    title: 'Music festival',
    direction: 'Playful',
    task: 'A visitor reaching the festival at 18:30 wants the next set on the Yard stage.',
    decision:
      'Give the poster room for character. Put arrival and stage filters above a time-ordered Agenda. Include sets starting exactly at arrival and offer a way back when a stage has closed.',
    phone:
      'Keep the artist and venue together as a long band name wraps. Can you reach the filters without scrolling past a full-screen poster?',
    wide: 'Line up the start times. Change the stage with arrow keys and check that focus stays in the filter.'
  },
  {
    slug: 'architecture',
    name: 'Formwerk',
    description:
      'Browse architectural drawings, project details and floor plans in a Swiss studio index. Explore the case studies and copy the Astro source.',
    title: 'Architecture studio',
    direction: 'Swiss',
    task: 'A school principal needs to find a completed renovation of a building like theirs.',
    decision:
      'Arrange projects by building use. Pair one exterior view with a floor plan and a short index of year, location and scope. Use Image and Link to connect each project to its case study.',
    phone: 'Show the scope beside the project name before the plan. Keep plan labels legible when enlarged.',
    wide: 'Align the captions. Can you distinguish completed renovations from proposals without opening each project?'
  },
  {
    slug: 'magazine',
    name: 'The Sounding',
    description:
      'Read a collection of short essays on water and place. Explore an illustrated issue with linked stories and copy the Astro source.',
    title: 'Independent magazine',
    direction: 'Editorial',
    task: 'A first-time reader wants to sample the current issue and return to the essay that caught their eye.',
    decision:
      'Open with one illustrated essay, then list the remaining stories by section. Use a linked headline, a visible byline and Prose for the excerpt. Give each story a stable URL.',
    phone: 'Check that a three-line headline stays with its byline and that Back returns to the issue.',
    wide: 'Keep the contents visible alongside the lead. Check that the excerpt stays within a comfortable reading width as the page grows.'
  },
  {
    slug: 'furniture',
    name: 'Rowan',
    description:
      'Compare three oak finishes on a bench, check availability and measure the fit in a recess. Copy the Astro source and download the sample images.',
    assets: ['/examples/rowan/oak.webp', '/examples/rowan/smoked.webp', '/examples/rowan/limed.webp'],
    title: 'Luxury furniture',
    direction: 'Boutique',
    task: 'A buyer needs to know if an oak bench fits a 140 cm alcove and comes in their preferred finish.',
    decision:
      'Pair a large material detail with dimensions, price and a labeled RadioGroup of finishes. Show how the chosen finish affects the image and availability. Keep unavailable finishes identifiable.',
    phone: 'After choosing a finish, can you still see the width, unit and price without reopening a panel?',
    wide: 'Keep the controls still as images change. Check that a keyboard user can identify the selected finish by name.'
  },
  {
    slug: 'restaurant',
    name: 'Fennel',
    description:
      'Browse a seasonal supper menu and try a local reservation preview. Copy a responsive Astro example with a botanical illustration and sold-out dishes.',
    title: 'Restaurant',
    direction: 'Utility',
    task: 'A guest outside the door wants to see tonight’s menu, prices and last seating time.',
    decision:
      'Lead with service hours and a booking link. Use SectionHeader for courses and pair each dish with its price and description. Give sold-out dishes an explicit label.',
    phone: 'Try the longest dish name and a sold-out label. Keep the price attached to the right dish.',
    wide: 'Compare two courses at a glance. Verify that the booking link goes to the correct location and service.'
  },
  {
    slug: 'travel',
    name: 'Cape Alder',
    description:
      'Choose a coastal rail itinerary, trace the connections and check the time left before the last train. Try the guide and copy the Astro source.',
    assets: ['/demo-media/coast-morning.webp'],
    title: 'Travel',
    direction: 'Cinematic',
    task: 'A rail passenger wants to know whether a coastal day trip leaves enough time for the last train home.',
    decision:
      'Open with a wide view of the destination. Place the return deadline beside the trip length, then use Timeline for stops, departures and transfer times. Identify the local time zone.',
    phone: 'Read the last departure before the first stop. Keep the time and platform with each connection.',
    wide: 'Trace the outward and return legs in order. Does the route still make sense if the photo fails to load?'
  },
  {
    slug: 'terminal',
    name: 'Relay',
    description:
      'Inspect simulated quotes and try a connection failure in a keyboard-friendly watchlist. Copy the Astro source for a compact data table.',
    title: 'Financial terminal',
    direction: 'Industrial',
    task: 'An analyst needs to tell which quotes in a simulated watchlist have stopped updating.',
    decision:
      'Lead with a DataTable of symbols, values, currencies and last update times. Mark delayed rows in words, distinguish missing values from zero and preserve the selected symbol during refresh.',
    phone: 'Keep the symbol, value and freshness visible together. Can you reach the rest of the row by keyboard?',
    wide: 'Align decimals and timestamps. Simulate a failed refresh and check that old values retain their timestamps.'
  },
  {
    slug: 'portfolio',
    name: 'Lola Paz',
    description:
      'Explore three original motion studies with project credits and a reel you can pause. Copy the responsive Astro portfolio and try reduced motion.',
    title: 'Creative portfolio',
    direction: 'Playful',
    task: 'An art director wants to find a motion project and understand exactly what the applicant contributed.',
    decision:
      'Vary the scale of project stills. Pair each linked title with the role and medium. Use a Button to start or pause a reel and keep project credits available before playback.',
    phone:
      'Keep the title, role and action with each still. Check that every project is discoverable without hovering.',
    wide: 'Follow the projects by keyboard. Check that the visual sequence matches focus order and the work reads with motion reduced.'
  }
] as const satisfies readonly Challenge[]

export type ChallengeSlug = (typeof challenges)[number]['slug']

export const challengeUrl = (slug: ChallengeSlug) => `/guides/design-challenges/${slug}`

export const getChallenge = (slug: ChallengeSlug): Challenge => {
  const match = challenges.find(item => item.slug === slug)
  if (!match) throw new Error(`Missing design challenge ${slug}`)
  return match
}

export const challengePrompt = (brief: Challenge): string =>
  `# ${brief.title}

Use $lumen-ui to build a page for this project. ${brief.task}

Inspect the existing design brief, related pages and available content. Keep the app’s framework, controls and semantic colors. Compare two ways to group the same content. Try ${brief.direction} as a visual direction. ${brief.decision}

Build the layout that best supports the task. Use real destinations and label any simulated data.

## Phone review
${brief.phone}

## Wide screen review
${brief.wide}

Report which interactions and layouts you verified and what remains untested.`
