// Keep the reviewed copy in the publishing guide. Stop if a heading is missing or duplicated.
export const listingCopy = markdown => {
  const blocks = markdown.split(/^#{2,3} /mu)
  const section = heading => {
    const matches = blocks.filter(block => block.startsWith(`${heading}\n`))
    const body = matches[0]?.slice(heading.length).trim()
    if (matches.length !== 1 || !body) throw new Error(`Expected one nonempty ${heading} section`)

    return body
      .split('\n\n')
      .map(paragraph => paragraph.split('\n').join(' '))
      .join('\n\n')
  }

  return {
    title: 'Lumen Astro Starter',
    short: section('Short description'),
    description: section('Full description')
  }
}
