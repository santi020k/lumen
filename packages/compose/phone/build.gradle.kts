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
    namespace = "com.santi020k.lumen.phone"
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
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.runtime:runtime")
    implementation("androidx.compose.ui:ui")
    implementation("com.googlecode.libphonenumber:libphonenumber:9.0.46")
    androidTestImplementation(composeBom)
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    androidTestImplementation("androidx.compose.ui:ui-test-junit4-accessibility")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test:runner:1.7.0")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
    testImplementation("junit:junit:4.13.2")
}
