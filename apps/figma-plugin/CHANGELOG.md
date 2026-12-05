# Lumen for Figma

## Unreleased

- Recognize the canonical Button / Tone wrapper as one Button, preserving its nested settings and emitting independent danger/success tone only for v6 targets. Reject wrappers with substituted content or an unverified identity.
- Offer the explicit Lumen foundation and Project/Light/Dark starting modes for v6 web exports. Preserve mode choices between supported appearances, validate them at the plugin boundary, and clear them for older or native contracts.
- Default to the Lumen 6 preview contract while retaining Lumen 5 and 4.4 web exports and previous native targets. Label candidate contracts in setup and handoff without implying publication.
- Add Classic, Luminous, Voltage, Signal and Studio web appearances and independent danger/success Button tones for the v6 web and native contracts. Studio exports the v6 product theme; Lumen 5 and 4.4 targets keep their Studio preset.
- Add the Aura web appearance for v6 targets. Exports import the Aura stylesheet and preset, which draw its brand gradient in code; Figma variables hold only its solid brand color.
- Match native defaults to React Native 4.3.0, Compose 5.0.0 and Swift v6.0.0; keep native version selection and generated setup aligned.
- Refresh the plugin interface and Community artwork with the Lumen v6 brand.

## 1.1.0

- Polish the Figma export flow with filterable review notes, preserved review and handoff positions,
  clear installation labels, and downloads for every output. Clarify selection and export context
  and keep the branded setup usable in narrow panels.

- Guide the Figma export through Setup, Review and Handoff. Group the santi020k palette under one appearance with a separate starting mode.

- Refresh the Figma plugin’s selection, export settings, design review and handoff panels, and follow the editor’s color theme.

- Show a live format hint for an invalid teammate email on the native Onboarding Invite step.
  Clear it for valid or empty values while preserving the draft across Back and Continue.

- Extend native Onboarding exports through Invite and preserve edits when navigating back.

- Wire the native Onboarding form to its Preferences step and preserve the draft when returning.

- Preserve the teammate email in native Onboarding exports when revisiting Invite.
