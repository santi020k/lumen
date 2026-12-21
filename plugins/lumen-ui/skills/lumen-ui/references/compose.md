# Jetpack Compose Setup

Resolve the selected Lumen Compose version in Maven Central before initial adoption or an upgrade.
Add `mavenCentral()` to the application repositories
and `implementation("com.santi020k:lumen-compose:<version>")` to the app module, keeping an existing
version pin for ordinary UI work. For Wear OS, read [Wear OS setup](wearos.md); its separate
artifact exposes a smaller wearable tier. Wrap Android phone/tablet content in the native theme:

```kotlin
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenSurface
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenTheme

@Composable
fun WelcomeScreen(onContinue: () -> Unit) {
    LumenTheme {
        LumenSurface {
            Column {
                LumenText("Welcome", variant = LumenTextVariant.Title)
                LumenButton(onClick = onContinue) {
                    LumenText("Continue")
                }
            }
        }
    }
}
```

`LumenSurface` stacks its children in a `Box`, so lay out several children with a `Column` or `Row`.

Lumen 7 requires Android compile SDK 37.1 or newer. It moves catalog icons, `LumenPhoneInput`,
`LumenQRCode` and the bundled fonts into
`lumen-compose-icons`, `lumen-compose-phone`, `lumen-compose-qr` and `lumen-compose-fonts`. Add the
ones the screen uses at the same version as `lumen-compose`. The Kotlin package stays
`com.santi020k.lumen`. Themes use system fonts by default. Call `withBundledFont()` on a
named theme to use its bundled family. For compact, square controls with JetBrains Mono in v7,
wrap the content in `LumenThemeScope(LumenNamedThemes.Mono.withBundledFont())`.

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
