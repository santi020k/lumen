---

title: Accessible defaults are a design decision
description: The most accessible choice should also be the easiest one. Five defaults I set before drawing a single screen.
exercise: focus
pubDate: 2026-08-19
updatedDate: 2026-11-12
tags: [Accessibility, Design]
cover: orbit
coverTone: neutral
---

Accessibility work tends to arrive late in a project, as an audit with a long list of findings. By then every fix competes with launch dates. I've had better results deciding a handful of defaults on the first day, so the accessible version is simply what gets built.

None of these are advanced techniques. They're choices, and making them early is what makes them stick.

## Five defaults

### Every page has one main heading

One `h1` that names the page, then `h2` and `h3` in order. Screen reader users move through a page by its headings the way sighted readers skim, so the outline is the table of contents. If the visual design wants a big line that isn't the title, style a paragraph; don't borrow a heading level.

### Focus is always visible

Keyboard users need to see where they are. I never remove the focus ring; I design it. A two-pixel outline in the brand color, offset from the element, works on almost any surface.

### Targets are big enough to hit

Controls get at least a 24 by 24 pixel target, and primary actions are larger. A small icon can sit inside a bigger hit area without changing how it looks.

### Motion is optional

Animation should explain a change, not decorate it, and it should stop when someone asks it to. Every transition on this site checks the reduced motion setting first.

### Color is never the only signal

A red border alone doesn't say "error" to everyone. Pair color with text or an icon, and check that text meets the contrast minimums in every theme, light and dark.

## Why defaults beat checklists

A checklist asks people to remember. A default asks them to do nothing. When the base button already has a focus ring and a large target, every new button inherits both, including the ones built in a hurry on a Friday afternoon.

> The goal isn't a perfect audit. It's a codebase where the easy path and the accessible path are the same path.

That's also why I use components instead of styling native elements one page at a time. The decision is made once, tested once, and reused everywhere.

## Where to read more

The [WCAG 2.2 quick reference](https://www.w3.org/WAI/WCAG22/quickref/) explains each success criterion with examples. Start with the AA level, and treat it as a floor rather than a finish line.
