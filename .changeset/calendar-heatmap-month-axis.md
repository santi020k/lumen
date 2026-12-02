---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-mcp": patch
---

Name months on the CalendarHeatmap axis instead of printing raw dates.

- **CalendarHeatmap**
  - The axis shows short month names such as `Jan` and `Feb`, once per month, under the week column of the month's first day. It no longer prints an `MM-DD` date every fourth week.
  - A partial first or last month without two columns of room is left unnamed, so names never overlap or run past the plot.
  - Month names follow the chart's `lang` attribute (for example `lang="es"` shows `ene`, `feb`) and default to English. They always use the Gregorian calendar and read months from the `YYYY-MM-DD` dates, so time zones never shift them.
  - Month names use the new `ui-calendar-heatmap__month` class instead of `ui-calendar-heatmap__weekday`.
  - Every adapter orders the legend as low value, scale, high value, then the missing-day mark. Astro now prefixes the values with the `low` and `high` labels, and React reads `× Not available` with a space like the others.
- **Core**
  - `resolveLumenCalendarHeatmapMonthLabels(model, { locale })` returns the month names and columns for a `createLumenCalendarHeatmapGeometry` result.
