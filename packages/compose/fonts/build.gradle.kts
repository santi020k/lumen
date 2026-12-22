plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.dokka-javadoc") version "2.3.1"
    id("maven-publish")
    id("signing")
}

// The root build script configures the publication, its POM, signing and the API dump.
group = "com.santi020k"
version = providers.gradleProperty("lumenComposeVersion").get()

android {
    namespace = "com.santi020k.lumen.fonts"
    compileSdk {
        version = release(37) { minorApiLevel = 1 }
    }

    defaultConfig {
        minSdk = 23
        consumerProguardFiles("consumer-rules.pro")
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildFeatures {
        compose = true
    }

    publishing {
        singleVariant("release") {
            withSourcesJar()
        }
    }

    lint {
        warningsAsErrors = true
        // These checks look up Maven Central and Google Maven, so a release built from a fixed revision
        // would fail on the day upstream publishes. The report still lists newer versions.
        informational += listOf("GradleDependency", "NewerVersionAvailable")
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2026.12.00")

    api(project(":"))
    implementation(composeBom)
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.runtime:runtime")
    implementation("androidx.compose.ui:ui")
    testImplementation("junit:junit:4.13.2")
}
