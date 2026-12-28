---

title: Theme with roles, not colors
description: Name what a color does instead of what it looks like, and a whole site can change its theme without touching a single page.
pubDate: 2026-10-14
tags: [Design, Astro]
cover: glow
coverTone: brand
---

Early in my career I kept a file of colors with names like `purple-500` and `warm-gray-100`. Every page picked from it directly. It worked until a client asked for a dark mode, and I spent two weeks finding every place that assumed the background was white.

The fix wasn't a better palette. It was a different kind of name.

## Name the job, not the paint

A semantic token describes what a color does on the page. `--ink` is the color of text. `--surface` is the color of a card. `--brand` is the color of the one action you want people to take. The value behind each name changes with the theme; the name never does.

| Token                                                                                                      | Its job                                 |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| <span aria-hidden="true" class="starter-token-sample" style="--sample:var(--canvas)"></span>`--canvas`     | The page background                     |
| <span aria-hidden="true" class="starter-token-sample" style="--sample:var(--surface)"></span>`--surface`   | Cards, panels, and menus on that page   |
| <span aria-hidden="true" class="starter-token-sample" style="--sample:var(--ink)"></span>`--ink`           | Headings and body text                  |
| <span aria-hidden="true" class="starter-token-sample" style="--sample:var(--ink-soft)"></span>`--ink-soft` | Supporting text, such as summaries      |
| <span aria-hidden="true" class="starter-token-sample" style="--sample:var(--line)"></span>`--line`         | Borders and dividers                    |
| <span aria-hidden="true" class="starter-token-sample" style="--sample:var(--brand)"></span>`--brand`       | Primary actions, links, and focus rings |

Lumen stores each value as hue, saturation, and lightness channels, so a rule can add its own transparency:

```css
.callout {
  border: 1px solid hsl(var(--line));
  background: hsl(var(--brand) / 0.08);
  color: hsl(var(--ink));
}
```

That rule reads correctly in a light theme, a dark theme, and a theme that doesn't exist yet.

## What changes when you work this way

### Themes become cheap

Switching from light to dark, or from one family to another, means swapping a set of values on the root element. Pages don't change, so there's nothing to forget.

### Contrast becomes a theme problem

When every text color is `--ink` or `--ink-soft`, you check contrast once per theme instead of once per page. If a pair fails, you fix the token and every page improves together.

> A color that is only ever used for one job is easy to change. A color used for six jobs is a migration.

### Exceptions become visible

The rare place that really does need a fixed color, such as a logo, now stands out in review. That's useful friction.

## Start with five

You don't need forty tokens. Start with a canvas, a surface, two inks, a line, and a brand. Add a role only when a real design needs one, and give it a name that says what it's for. The [Lumen theming guide](https://lumen.santi020k.com/docs/web/themes) lists the full set this starter uses.
