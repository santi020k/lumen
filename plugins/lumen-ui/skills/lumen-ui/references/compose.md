# Jetpack Compose Setup

Lumen Compose is published to Maven Central. Add `mavenCentral()` to the application repositories
and `implementation("com.santi020k:lumen-compose:<version>")` to the app module, keeping an existing
version pin for ordinary UI work. Wear OS apps add `com.santi020k:lumen-compose-wear` at the same
version. Wrap content in the native theme:

```kotlin
import com.santi020k.lumen.LumenTheme

LumenTheme {
    LumenSurface {
        LumenText("Welcome", variant = LumenTextVariant.Title)
        LumenButton(onClick = ::continueFlow) {
            Text("Continue")
        }
    }
}
```

Preserve Compose state, navigation, focus, Material 3 conventions, and TalkBack semantics. Use
`LumenIconName` values for catalog icons, or app-provided `ImageVector` icons. Do not translate web markup or CSS APIs into Compose.
