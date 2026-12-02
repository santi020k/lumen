---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-tokens": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react-native": minor
---

Reorder the default categorical chart series so neighboring series stay distinct.

- The series now run indigo, green, gold, teal, rose, purple, orange, slate (previously indigo, green,
  purple, orange, rose, teal, gold, slate). Charts with two to four series no longer put two cool
  violets next to each other, and the first three colors stay apart under common color vision
  deficiencies.
- Light, dark and santi020k mono themes use the new order. Lumen Classic keeps its Lumen 5 palette.
- WaterfallChart decreases default to `series-5` (rose) instead of `series-3`, so they keep a warm
  decrease color against green increases. A `tone` set on a step still wins.

Migration: charts that pin a tone by index, such as `tone="series-3"`, now draw gold instead of
purple. Use `series-6` to keep purple, `series-7` for orange, `series-4` for teal and `series-3` for gold.
