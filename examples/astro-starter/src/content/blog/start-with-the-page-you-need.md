---

title: Start with the page you need
description: Why this starter ships five small templates instead of one large theme, and how to shape the one you keep in three passes.
pubDate: 2026-11-24
tags: [Process, Astro]
cover: grid
coverTone: brand
featured: true
---

Most projects I take on begin with the same request: "We need a website." When we talk it through, the need is almost always narrower. A launch page. A place to sell twelve products. A dashboard the team opens every morning. One page that does one job well beats five pages that each do a little.

That idea shaped this starter. It ships five small templates instead of one large theme, so you can start with the page you need and delete the rest.

## Pick one job

Before you open an editor, write down the one thing the page has to do. Keep it to a sentence a visitor would recognize:

- "Show me what you sell and let me buy it."
- "Tell me how the business did this week."
- "Help me decide whether to hire you."

If you can't write the sentence, the page isn't ready for design yet. If you can, you already know which template to keep.

## Make it yours in three passes

I work through every new page in the same order. Each pass is small enough to finish in an afternoon, and each one makes the next easier.

### Replace the words

Start with content, not color. Open the page component, such as `src/components/Portfolio.astro`, and rewrite every heading and paragraph in your own voice. Real words change a layout more than any setting does: a long product name wraps, a short headline leaves room, and a missing section shows up at once.

### Remove what you don't use

Delete every section that doesn't serve the sentence you wrote. To drop a whole template, remove its entry from `starterPages` in `src/site.ts`. Its routes, navigation, footer links, search results, and sitemap entries all follow that list. To publish a single template, set `template` in `starterConfig` and it moves to `/`.

### Choose a theme last

Open the theme picker in the header once the content is real. Each family changes type, shape, and color together, so you're choosing a character for the site rather than a hex value. Check it in light and dark before you decide.

## Keep the parts that hold up

A few things are worth keeping even when everything else changes:

1. The skip link and the visible focus rings.
2. The light and dark modes, which follow the visitor's system setting.
3. One `h1` per page and headings in order.

They cost nothing to keep and a lot to rebuild later.

When you want to go further, the [Lumen component docs](https://lumen.santi020k.com/docs/components) list every primitive these templates use. Ship the one page first, and add the second when someone asks for it.
