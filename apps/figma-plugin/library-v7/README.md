# Lumen 7 library additions

This one-time local maintenance plugin is separate from the exporter. In Figma Desktop with edit
access, open the [source library](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9), import
this folder’s manifest as a development plugin and run it there. If Figma requires a desktop-issued
plugin ID, create a local Run once plugin and use this folder’s `code.js` as its main script.

The installer checks the file key when Figma exposes it. It always requires the observed
Messaging and Layout page and frame, the local SwipeCard component key, variables and text styles.
It stops before creating nodes if the section or any of the three components is already present
in the target frame. If setup fails, it removes the nodes it created during that run.
It makes no network requests and publishes nothing.

Copy the JSON report from the **Three source assets added** window before closing it. The
`catalogEntriesForReview` field contains a mapping only when all three observed keys are distinct
and complete. If it is null, retrieve the keys from the library after they become available.
Inspect instances of the new components at narrow and wide widths in light and dark modes.
Edit every text property and hide the panel description.
Compare each key with its public component before adding it to
`apps/figma-plugin/src/library-catalog.ts` in the Lumen repository. Remove the verified families
from the pending set in the adjacent `library-catalog.test.ts`.
Follow the [library guide](https://github.com/santi020k/lumen/blob/main/docs/figma-ai-working-guide.md)
for separate team and Community releases.
