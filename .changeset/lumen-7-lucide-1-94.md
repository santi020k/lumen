---
"@santi020k/lumen-core": minor
"@santi020k/lumen-mcp": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-react-native": minor
---

Update Lucide from 1.84 to 1.94. It adds 50 icons, such as `duck`, `volcano` and `person-walking`,
and redraws others, such as `mountain`, `mountain-snow`, `send`, `navigation`, `mouse-pointer` and
`star`. Lucide renamed 11 icons. Their former names keep working everywhere Lumen takes an icon name
or exports an icon, and draw the icon under its new name: `getLumenIcon`, `loadLumenIcon`, `Icon`,
`lumen-icon`, the `@santi020k/lumen-core/icon-data` and `@santi020k/lumen-react/icons` exports (such
as `Unlink`, now `LinkBroken`), the React Native `@santi020k/lumen-react-native/icons` catalog
(`LumenIcon` names, `lumenIcons` and `getLumenIconGraphic`) and its `/icons/*` graphics, and the
SwiftUI, Compose, ArkUI, Dioxus and GPUI catalogs. The MCP icon snapshot lists the new icons and
resolves the former names.

| Former name               | Draws                        |
| ------------------------- | ---------------------------- |
| `accessibility`           | `person-wheelchair-mobility` |
| `bike`                    | `person-cycling`             |
| `link-2`                  | `link-horizontal`            |
| `link-2-off`              | `link-horizontal-off`        |
| `navigation-2`            | `navigation-vertical`        |
| `navigation-2-off`        | `navigation-vertical-off`    |
| `person-standing`         | `person-arms-spread`         |
| `square-split-horizontal` | `square-axis-vertical`       |
| `square-split-vertical`   | `square-axis-horizontal`     |
| `unlink`                  | `link-broken`                |
| `unlink-2`                | `link-horizontal-broken`     |
