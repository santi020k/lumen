# @santi020k/lumen-dots

## 7.2.0

### Minor Changes

- Add DotSequence to guide reversible particle transitions between scroll sections with native scrolling and reduced motion support.

- Animate image dots with adjustable flow and direction and keep the Afterglow palette editable in Dot Studio.

- Build particle scenes on load and scroll with bindDotScroll and shape up to 20,000 dots into a flowing ribbon.

- Mount Dot Studio scenes on any web page with mountDots and remove them with the returned cleanup function. Existing Lumen imports and native adapters stay available.

- Preserve fine light patterns in Dot Studio image imports and add editable bright centers and bloom to web portraits.

- Preserve the colored edges of sampled lights and let image scenes adjust saturation and bloom tint.

- Render up to 20,000 dots per image in Dot Studio projects. Fade a plain background, disperse the dots and adjust exposure, contrast, shadows, palette tint and glow while keeping the sampled colors editable.

- Turn ordinary portraits into flowing Afterglow dots and preserve glow and bloom in Studio SVG exports.

### Patch Changes

- Keep particle transitions in sync with scrolling when mobile browsers deliver scroll events in batches.

- Move dense dot animations and photo sampling off the main thread and share drawing time across active layers.

- Reduce frame time for Dot Studio transitions, ribbons, detailed pictures and adaptive Dot Field patterns.

- Skip particle calculations while all dots are invisible at the start of scroll animations.
