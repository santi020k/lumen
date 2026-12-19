---
"@santi020k/lumen-react-native": major
"@santi020k/lumen": major
---

Move the React Native icon catalog and phone field out of the root entry, which Metro bundles whole. `lumenIcons`, `lumenIconNames`, `getLumenIconGraphic`, `LumenIconName`, and `LumenIcon` and `LumenIconButton` that draw by name move to `@santi020k/lumen-react-native/icons`. The root `LumenIcon` and `LumenIconButton` take `icon` only, and every root component icon prop takes a graphic: `LumenStatusBar` takes `icon` instead of `iconName`, and `LumenNavigationBar` items drop `iconName` and `selectedIconName`. The phone field, flags and country helpers move to `@santi020k/lumen-react-native/phone`, which loads each flag and the phone engine on demand; until the engine loads, `LumenPhoneInput` keeps the number as typed and shows no validation error. Native code imports `resolveLumenPhoneNumber` from `@santi020k/lumen-core/phone`. `lumen doctor` reports moved imports as `moved-react-native-export`.
