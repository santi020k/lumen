plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
}

val lumenComposeVersion = providers.gradleProperty("lumenComposeVersion")

android {
    namespace = "com.santi020k.lumen.playground.wear"
    compileSdk {
        version = release(37) { minorApiLevel = 1 }
    }

    defaultConfig {
        applicationId = "com.santi020k.lumen.playground.wear"
        minSdk = 30
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        targetSdk = 37
        versionCode = 1
        versionName = "1.0"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2026.12.00")

    implementation("com.santi020k:lumen-compose-wear:${lumenComposeVersion.get()}")
    implementation("com.santi020k:lumen-compose-icons:${lumenComposeVersion.get()}")
    implementation(composeBom)
    implementation("androidx.activity:activity-compose:1.13.1")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.runtime:runtime")
    implementation("androidx.compose.ui:ui")
    androidTestImplementation(composeBom)
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test:runner:1.7.0")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
}

tasks.register("verifyLumenArtifactVersions") {
    group = "verification"
    description = "Verifies the exact foundation, icon and Wear artifact versions."

    doLast {
        val lumenVersions = configurations
            .getByName("debugRuntimeClasspath")
            .incoming
            .resolutionResult
            .allComponents
            .mapNotNull { it.moduleVersion }
            .filter { it.group == "com.santi020k" && it.name.startsWith("lumen-compose") }
            .associate { it.name to it.version }
        val expectedVersion = lumenComposeVersion.get()
        val expectedVersions = if (providers.gradleProperty("lumenComposeRepository").isPresent) {
            mapOf(
                "lumen-compose" to expectedVersion,
                "lumen-compose-icons" to expectedVersion,
                "lumen-compose-wear" to expectedVersion
            )
        } else {
            mapOf("lumen-compose" to expectedVersion)
        }

        require(lumenVersions == expectedVersions) {
            "The watch consumer resolved $lumenVersions instead of $expectedVersions."
        }
    }
}
