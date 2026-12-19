# Jetpack Compose Setup

Resolve the selected Lumen Compose version in Maven Central before initial adoption or an upgrade.
Add `mavenCentral()` to the application repositories
and `implementation("com.santi020k:lumen-compose:<version>")` to the app module, keeping an existing
version pin for ordinary UI work. For Wear OS, read [Wear OS setup](wearos.md); its separate
artifact exposes a smaller wearable tier. Wrap Android phone/tablet content in the native theme:

```kotlin
import androidx.compose.foundation.layout.Column
import com.santi020k.lumen.LumenTheme

LumenTheme {
    LumenSurface {
        Column {
            LumenText("Welcome", variant = LumenTextVariant.Title)
            LumenButton(onClick = ::continueFlow) {
                Text("Continue")
            }
        }
    }
}
```

`LumenSurface` stacks its children in a `Box`, so lay out several children with a `Column` or `Row`.

Lumen 7 moves catalog icons, `LumenPhoneInput`, `LumenQRCode` and the bundled fonts into
`lumen-compose-icons`, `lumen-compose-phone`, `lumen-compose-qr` and `lumen-compose-fonts`. Add the
ones the screen uses at the same version as `lumen-compose`; the Kotlin package stays
`com.santi020k.lumen`.

Preserve Compose state, navigation, focus, Material 3 conventions, and TalkBack semantics. Use
`LumenIcons` references such as `LumenIcons.Search` for catalog icons, `LumenIconResource` for app
drawables, or app-provided `ImageVector` icons. Avoid the opt-in `LumenIconCatalog` name lookup
unless names arrive at run time, since it keeps every icon. Do not translate web markup or CSS APIs into Compose.

Use `lumen_get_setup` with `target: "compose"` and native component lookup with
`platform: "compose"`; check `supportedPlatforms` and the returned artifact. Keep the consumer's
Gradle, Kotlin, SDK and Material versions within the installed package's compatibility matrix.
Use the application's Gradle compilation, tests and Android lint plus emulator/device checks for
the changed screen; `lumen_validate` does not inspect Kotlin. Verify enlarged text, TalkBack,
system back, focus, and adaptive phone/tablet layouts where the task affects them.
