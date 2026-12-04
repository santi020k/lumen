# Share setup

Install @santi020k/lumen-astro in the application. Install @santi020k/lumen separately for the CLI,
then run lumen add share --target astro.

Keep the selective imports and mount @santi020k/lumen-astro/runtime once in the root layout.
Pass a unique id, an absolute canonical HTTP(S) url, title, and optional text. Destinations are
explicit application-owned links with label, href, and optional newTab. Validate them in the
application's data boundary.

The native disclosure exposes destinations and the readonly URL without JavaScript. Enhancement
opens the public Dialog with ShareLinks. ShareLinks provides the copy action with manual-copy
recovery and reveals its native-share button only where the browser supports sharing. The recipe
listens for the ui:share-result event that ShareLinks dispatches: a completed share closes the
dialog, while cancellation and failure show a status message and keep the fallback actions
available. Supply localized labels, including labels.actions for the ShareLinks group name.

The recipe passes an empty targets list, so ShareLinks renders no platform links. To add LinkedIn,
X, or email links, set targets in this source and render the same targets in the no-JavaScript
disclosure, for example with a second ShareLinks that sets copy to false. ShareLinks renders no
actions when url is not a safe HTTP(S) URL.
