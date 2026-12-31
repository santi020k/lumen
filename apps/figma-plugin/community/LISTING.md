# Lumen for Figma listing materials

These are prepared **Lumen for Figma 7.2.0** (Lumen 7) listing materials, not a published Community listing. Use the [reviewer walkthrough](#reviewer-walkthrough) on the approved candidate.
Publish only after the target packages and documentation are live and verified, following the [publication workflow](../README.md#figma-community-publication).

## Listing fields

| Field         | Prepared value                                                                |
| ------------- | ----------------------------------------------------------------------------- |
| Name          | Lumen for Figma                                                               |
| Tagline       | Your Lumen design. A clearer development handoff.                             |
| Category      | Software development                                                          |
| Support       | <https://lumen.santi020k.com/support>                                         |
| Documentation | <https://lumen.santi020k.com/docs/figma>                                      |
| Privacy       | <https://lumen.santi020k.com/privacy#figma-plugin>                            |
| Publish as    | Santi020k Individual creator · [@santi020k](https://www.figma.com/@santi020k) |
| Author        | [santi020k](https://santi020k.com)                                            |

## Description to paste

Select a frame in a design that uses the [Lumen UI library](https://www.figma.com/community/file/1662337342676541513). Lumen for Figma identifies linked components, shows which layers need work, and exports a starter you can edit.

**For the web:** Export Astro, React TSX, or HTML with Lumen Web Components for Lumen 7.2.0, 7.1.0, 7.0.0, 6.2.0 or 6.0.0, or choose the supported Lumen 5.0.0 and 4.4.0 targets. Match your project's appearance, including Classic, Luminous, Voltage, Signal, Studio, Aura and santi020k Mono on v6 and v7, and add a brand palette generated from your own color. Lumen 4.4 uses Astro 4.4.0 and React or Elements 4.3.0.

**For native apps:** Export React Native, Jetpack Compose for Android, or SwiftUI for iPhone and Mac. Native starters include labeled fields, editable checkboxes, and nested layouts. In the Lumen onboarding template, Back and Continue retain the entered name, email and workspace choices. They flag inferred progress indicators for review. All native targets default to 7.2.0. The retained v6 targets include React Native 6.0.0, Compose 6.1.0 and SwiftUI v6.2.0.

**Version check:** Each export targets the Lumen release you choose. A generated starter does not establish compatibility with a different installed version, so the handoff asks your coding agent to check it first.

Choose your target, click **Inspect selection**, review the findings, then choose **Open handoff** to copy or save the starter and setup instructions where offered. The optional AI handoff includes visible design text, component properties, and items to review. You connect actions, implement unsupported layers, and check accessibility in your app.

Preview colors and zoom to flagged layers. Review **Design data** before using **Export all** to save a ZIP. The plugin remembers export settings locally and runs offline. It does not call an AI model or send your design to Lumen. You choose whether to share an export.

[Setup and documentation](https://lumen.santi020k.com/docs/figma) · [Support](https://lumen.santi020k.com/support) · [Privacy](https://lumen.santi020k.com/privacy#figma-plugin) · Built by [santi020k](https://santi020k.com).

## Reviewer walkthrough

1. Open [Lumen Templates on Community](https://www.figma.com/community/file/1700607667944072280) and choose **Open in Figma** to get an editable copy. On **Auth & Onboarding**, expand **Desktop / 1440 px** and select the **Onboarding form** inside **Onboarding card**. The [original frame](https://www.figma.com/design/DX5clPFAvKTjrSe4wyfMe3/Lumen-Templates?node-id=5-834) shows the selection.
2. Choose **React**, **Lumen 4.4.0**, and **Inspect selection**. Expect a TSX starter with the two linked Inputs, **Back** and **Continue** Buttons, and setup for the React 4.3.0 adapter.
3. Switch to **Web Components** and **Lumen 7.2.0**, then inspect again. Expect an HTML starter and app setup. Choose **Lumen Classic** to include its optional theme stylesheet, then choose **Brand palette → Custom color** and inspect again to see `data-lumen-palette` and the generated CSS in the setup. Select **iPhone · SwiftUI** and confirm that the version defaults to **7.2.0**. Inspect again to see a SwiftUI view for the same onboarding form.
4. Open the handoff, review the starter and setup, and return to setup. Repeat in light and dark appearance using keyboard navigation. Confirm that focus remains visible and the current selection and target are clear.
5. Deselect the frame. The panel should clear the previous result and ask you to select one frame or component. No sign-in to Lumen, network permission, or AI service is required.

## Images

| Asset                           | Dimensions      | Suggested alt text                                                                                    |
| ------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------- |
| [Icon](assets/icon.png)         | 128 × 128 PNG   | Lumen UI monogram with a warm point of light.                                                         |
| [Cover](assets/thumbnail.png)   | 1920 × 1080 PNG | Lumen for Figma for Lumen 7 with the headline “Your design. A clearer handoff.” and three blocks.     |
| [Themes](assets/themes.png)     | 1920 × 1080 PNG | Six selected Lumen theme palettes, from precise Lumen to warm Classic and expressive Signal.          |
| [Workflow](assets/workflow.png) | 1920 × 1080 PNG | The Lumen plugin's local browser preview in light and dark appearance, with illustrative design data. |

The cover pairs generated decorative artwork with the canonical logo and deterministic typography.
The theme sheet draws its palettes from committed Lumen token sources. The workflow image uses
real local browser captures of the plugin interface with illustrative design data; it is not a
Figma host capture. These assets do not establish Figma host verification, plugin approval or package
publication. See [source provenance](https://github.com/santi020k/lumen/blob/main/apps/figma-plugin/community/assets/source/README.md).

Regenerate the tracked publishing assets from the repository root using the existing
`@santi020k/og` renderer and bundled fonts:

```bash
pnpm --filter @santi020k/lumen-docs exec santi-og generate --config scripts/generate-figma-plugin-listing.mjs
```

The canonical logos live in `apps/docs/public/`. Source artwork, capture provenance and licensed
static Inter subsets live in `apps/figma-plugin/community/assets/source/`; the composition lives in
`apps/docs/scripts/generate-figma-plugin-listing.mjs`. Do not edit the generated PNGs by hand.

## Data practices for submission

Use these factual statements when completing Figma's current disclosure form; verify each question
at submission time rather than treating this as a completed or approved disclosure.

| Topic          | Plugin behavior                                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| Design access  | Reads the selected visible structure, text, component identities/properties, layout values, and paint-variable names. |
| Design changes | Does not alter the selection. Adds document-level relaunch metadata only when registered with Figma.                  |
| Network        | Manifest declares no network access. No design data is sent to a server by the plugin.                                |
| AI processing  | No model runs inside the plugin. The user chooses an external coding agent and what to share.                         |
| Storage        | No Lumen server storage or telemetry. Copied or downloaded exports are managed by the user.                           |
| Credentials    | No model API key or separate plugin sign-in is required. Figma handles its own account access.                        |
| User exports   | Can contain sensitive text if it exists in the selection. Review exports before sharing them.                         |

## Remaining publication steps

Follow the [publication checklist](https://github.com/santi020k/lumen/blob/main/apps/figma-plugin/README.md#figma-community-publication) in order. The checklist
covers registration and real Figma testing before launch, the public target package/documentation gate,
submission of the approved candidate, and verification and documentation updates after approval.

Listing materials alone do not establish a registered plugin ID, completed host verification, a
submitted review, or an approved Community listing. Record those outcomes with the exact candidate
revision and checksum in the release PR as they happen. Verify public installation after approval before adding a Community plugin link.

Figma's requirements are documented in its [classic plugin publication guide](https://help.figma.com/hc/en-us/articles/360042293394-Publish-classic-plugins-to-the-Figma-Community).
