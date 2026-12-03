---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

The styles for Note, Timeline, Pill, ScrollProgress, CoverImage, the icon ButtonLink, Stepper,
FileUpload, Tour, Anchor, Segmented, Descriptions, Popconfirm and the shared Popover panel, Transfer,
TreeSelect, Cascader, Mentions, QRCode, Watermark, Affix, SpeedDial, DeviceFrame, MediaViewport,
MediaThumbnail, MediaFilmstrip and AmountField, plus the reduced-motion hover reset for Button and
Card, now sit in the `lumen.components` cascade layer like the rest of the catalog, so theme presets,
glass variants and your own CSS can override them without extra selector weight. Anchored Popover,
Popconfirm, Cascader and TreeSelect panels now follow the shared top-layer placement as written, so
Cascader and TreeSelect panels open 8px from their trigger instead of 6px.
