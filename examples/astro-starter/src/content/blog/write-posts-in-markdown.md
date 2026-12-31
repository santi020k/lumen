---

title: Write posts in Markdown, publish with Astro
description: How one Markdown file becomes a page, a card, and a feed entry, and the few front matter fields worth setting.
pubDate: 2026-11-30
tags: [Astro, Process]
cover: orbit
coverTone: accent
---

I write every post on this blog as a plain Markdown file. There's no database and no admin screen, only a folder of text files that Astro turns into pages when the site builds. Here's how the pieces fit, in case you want to work the same way.

## One file, three places

Each file in `src/content/blog` shows up in three places:

1. As its own page, at `/blog/` followed by the file name.
2. As a card on the blog index, with its cover, date, and reading time.
3. As an entry in the RSS feed at `/rss.xml`.

The file name becomes the address, so choose it the way you'd choose a title: short, lowercase, with words joined by hyphens. Changing it later breaks every link that already points to the post.

## The front matter

The block between the two `---` lines at the top of a file is the front matter. Astro checks it against the schema in `src/content.config.ts`, so a typo fails the build instead of shipping a broken page.

```yaml
---
title: Write posts in Markdown, publish with Astro
description: How one Markdown file becomes a page, a card, and a feed entry.
pubDate: 2026-11-30
tags: [Astro, Process]
cover: orbit
coverTone: accent
---
```

Only `title`, `description`, and `pubDate` are required. Everything else has a default:

| Field and default     | What it changes                                               |
| --------------------- | ------------------------------------------------------------- |
| `tags` (none)         | Sets the filters on the index and labels on the post.         |
| `cover` (`grid`)      | Selects the artwork pattern from `glow`, `grid`, and `orbit`. |
| `coverTone` (`brand`) | Sets the artwork color to `brand`, `accent`, or `neutral`.    |
| `featured` (`false`)  | Leads the index with this post.                               |
| `updatedDate` (none)  | Shows the revision date beside the publication date.          |
| `draft` (`false`)     | Keeps the post off the site and out of the feed.              |

## Writing the body

Below the front matter, write ordinary Markdown. Start sections at the second level with `##`, because the post title is already the page's only first-level heading. Second- and third-level headings also become the table of contents beside the post.

### Keep drafts private

Set `draft: true` while you work. The post stays out of the index, the feed, and the build until you remove the line, so a half-finished idea never goes live by accident.

### Update instead of rewriting

When you change a published post, add `updatedDate` rather than moving `pubDate`. Readers see both dates, and the post keeps its place in the feed.

## Further reading

Astro's guide to [content collections](https://docs.astro.build/en/guides/content-collections/) covers loaders, schemas, and queries in more depth. The rest is writing.
