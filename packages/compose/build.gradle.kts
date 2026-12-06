import kotlinx.validation.KotlinApiBuildTask
import kotlinx.validation.KotlinApiCompareTask
import org.gradle.api.tasks.bundling.Jar
import org.gradle.api.tasks.bundling.Zip

plugins {
    id("com.android.library")
    id("maven-publish")
    id("org.jetbrains.kotlinx.binary-compatibility-validator") version "0.18.2"
    id("org.jetbrains.dokka-javadoc") version "2.3.0"
    id("org.jetbrains.kotlin.plugin.compose")
    id("signing")
}

group = "com.santi020k"
val lumenComposeVersion = providers.gradleProperty("lumenComposeVersion").get()
version = lumenComposeVersion

apiValidation {
    ignoredClasses.addAll(
        listOf(
            "com.santi020k.lumen.ComposableSingletons\$OverlayComponentsKt",
            "com.santi020k.lumen.ComposableSingletons\$AppBarComponentsKt",
            "com.santi020k.lumen.R",
            "com.santi020k.lumen.R\$drawable",
            "com.santi020k.lumen.R\$font",
            "com.santi020k.lumen.R\$raw",
            "com.santi020k.lumen.wear.R"
        )
    )
}

fun Project.configureBinaryApiValidation() {
    pluginManager.withPlugin("com.android.library") {
        dependencies.add("bcv-rt-jvm-cp", "org.jetbrains.kotlin:kotlin-metadata-jvm:2.4.21")

        val generatedApi = layout.buildDirectory.file("api/${project.name}.api")
        val referenceApi = layout.projectDirectory.file("api/${project.name}.api")
        val releaseClasses = layout.buildDirectory.file(
            "intermediates/compile_library_classes_jar/release/" +
                "bundleLibCompileToJarRelease/classes.jar"
        )
        val buildApi = tasks.register<KotlinApiBuildTask>("buildKotlinApi") {
            dependsOn("bundleLibCompileToJarRelease")
            inputJar.set(releaseClasses)
            outputApiFile.set(generatedApi)
            runtimeClasspath.from(configurations.named("bcv-rt-jvm-cp-resolver"))
        }
        val checkApi = tasks.register<KotlinApiCompareTask>("apiCheck") {
            dependsOn(buildApi)
            mustRunAfter("apiDump")
            generatedApiFile.set(generatedApi)
            projectApiFile.set(referenceApi)
        }

        tasks.register("apiDump") {
            dependsOn(buildApi)
            inputs.file(generatedApi)
            outputs.file(referenceApi)

            doLast {
                generatedApi.get().asFile.copyTo(referenceApi.asFile, overwrite = true)
            }
        }
        tasks.named("check") {
            dependsOn(checkApi)
        }
    }
}

configureBinaryApiValidation()

if (project == rootProject) {
    project(":wear") {
        configureBinaryApiValidation()
    }

    tasks.named("apiCheck") {
        dependsOn(":wear:apiCheck")
    }

    tasks.named("apiDump") {
        dependsOn(":wear:apiDump")
    }
}

android {
    namespace = "com.santi020k.lumen"
    compileSdk = 37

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
    constraints {
        implementation("androidx.lifecycle:lifecycle-runtime:2.11.1") {
            because("Android Gradle Plugin 9.5 requires compatible Lifecycle lint checks")
        }
    }
    val composeBom = platform("androidx.compose:compose-bom:2026.09.00")

    implementation(composeBom)
    implementation("androidx.compose.animation:animation")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material3:material3-adaptive-navigation-suite")
    implementation("androidx.compose.material3.adaptive:adaptive-layout:1.3.0")
    implementation("androidx.compose.runtime:runtime")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.11.1")
    implementation("com.googlecode.libphonenumber:libphonenumber:9.0.44")
    implementation("com.google.zxing:core:3.5.4")
    androidTestImplementation(composeBom)
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    androidTestImplementation("androidx.compose.ui:ui-test-junit4-accessibility")
    androidTestImplementation("androidx.lifecycle:lifecycle-runtime-testing:2.11.1")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test:runner:1.7.0")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
    testImplementation("junit:junit:4.13.2")
}

val dokkaJavadocJar = tasks.register<Jar>("dokkaJavadocJar") {
    group = "documentation"
    description = "Packages the generated public API reference for Maven consumers."
    dependsOn(tasks.named("dokkaGeneratePublicationJavadoc"))
    archiveClassifier.set("javadoc")
    from(layout.buildDirectory.dir("dokka/javadoc"))
}

publishing {
    publications {
        register<MavenPublication>("release") {
            artifactId = "lumen-compose"
            artifact(dokkaJavadocJar)

            afterEvaluate {
                from(components["release"])
            }

            pom {
                name.set("Lumen UI for Jetpack Compose")
                description.set("Accessible Jetpack Compose foundations and primitives for Lumen UI.")
                url.set("https://github.com/santi020k/lumen")

                licenses {
                    license {
                        name.set("MIT License")
                        url.set("https://opensource.org/license/mit")
                        distribution.set("repo")
                    }
                }

                developers {
                    developer {
                        id.set("santi020k")
                        name.set("Santiago Molina")
                        url.set("https://santi020k.com")
                    }
                }

                scm {
                    connection.set("scm:git:https://github.com/santi020k/lumen.git")
                    developerConnection.set("scm:git:ssh://git@github.com/santi020k/lumen.git")
                    tag.set("compose-v$lumenComposeVersion")
                    url.set("https://github.com/santi020k/lumen/tree/compose-v$lumenComposeVersion")
                }
            }
        }
    }

    repositories {
        maven {
            name = "centralStaging"
            url = uri(layout.buildDirectory.dir("central-staging"))
        }
    }
}

val signingKey = providers.environmentVariable("MAVEN_SIGNING_KEY")
val signingPassword = providers.environmentVariable("MAVEN_SIGNING_PASSWORD")

if (signingKey.isPresent && signingPassword.isPresent) {
    signing {
        useInMemoryPgpKeys(signingKey.get(), signingPassword.get())
        sign(publishing.publications["release"])
    }
}

val verifyMavenPomMetadata = tasks.register<Exec>("verifyMavenPomMetadata") {
    group = "verification"
    description = "Verifies direct Maven coordinates and immutable SCM metadata for Compose and Wear."
    dependsOn("publishReleasePublicationToCentralStagingRepository")
    dependsOn(":wear:publishReleasePublicationToCentralStagingRepository")

    val composePom = layout.buildDirectory.file(
        "central-staging/com/santi020k/lumen-compose/$lumenComposeVersion/" +
            "lumen-compose-$lumenComposeVersion.pom"
    )
    val wearPom = layout.buildDirectory.file(
        "central-staging/com/santi020k/lumen-compose-wear/$lumenComposeVersion/" +
            "lumen-compose-wear-$lumenComposeVersion.pom"
    )

    inputs.files(composePom, wearPom)

    commandLine(
        "node",
        rootProject.file("../../scripts/check-maven-pom-metadata.mjs"),
        "--version",
        lumenComposeVersion,
        "--artifact-id",
        "lumen-compose",
        "--pom",
        composePom.get().asFile,
        "--artifact-id",
        "lumen-compose-wear",
        "--pom",
        wearPom.get().asFile
    )
}

tasks.register("verifyMavenPublication") {
    group = "verification"
    description = "Verifies the unsigned local publication shape and required Maven Central metadata."
    dependsOn("publishReleasePublicationToCentralStagingRepository")
    dependsOn(":wear:publishReleasePublicationToCentralStagingRepository")
    dependsOn(verifyMavenPomMetadata)

    doLast {
        val coordinateDirectory = layout.buildDirectory
            .dir("central-staging/com/santi020k/lumen-compose/$lumenComposeVersion")
            .get()
            .asFile
        val prefix = "lumen-compose-$lumenComposeVersion"
        val requiredArtifacts = listOf(
            "$prefix.aar",
            "$prefix.module",
            "$prefix.pom",
            "$prefix-sources.jar",
            "$prefix-javadoc.jar"
        )
        val missingArtifacts = requiredArtifacts.filterNot { coordinateDirectory.resolve(it).isFile }

        require(missingArtifacts.isEmpty()) {
            "Maven publication is missing: ${missingArtifacts.joinToString()}"
        }

        val wearPrefix = "lumen-compose-wear-$lumenComposeVersion"
        val wearDirectory = layout.buildDirectory
            .dir("central-staging/com/santi020k/lumen-compose-wear/$lumenComposeVersion")
            .get()
            .asFile
        val missingWearArtifacts = listOf(
            "$wearPrefix.aar",
            "$wearPrefix.module",
            "$wearPrefix.pom",
            "$wearPrefix-sources.jar",
            "$wearPrefix-javadoc.jar"
        ).filterNot { wearDirectory.resolve(it).isFile }

        require(missingWearArtifacts.isEmpty()) {
            "Lumen Wear publication is missing: ${missingWearArtifacts.joinToString()}"
        }

    }
}

tasks.register<Zip>("centralPortalBundle") {
    group = "publishing"
    description = "Builds the signed deployment bundle accepted by the Maven Central Portal."
    dependsOn("publishReleasePublicationToCentralStagingRepository")
    dependsOn(":wear:publishReleasePublicationToCentralStagingRepository")
    dependsOn("verifyMavenPublication")
    archiveFileName.set("lumen-compose-$lumenComposeVersion-central.zip")
    destinationDirectory.set(layout.buildDirectory.dir("central-bundle"))

    val coordinatePath = "com/santi020k/lumen-compose/$lumenComposeVersion"
    from(layout.buildDirectory.dir("central-staging/$coordinatePath")) {
        into(coordinatePath)
    }
    val wearCoordinatePath = "com/santi020k/lumen-compose-wear/$lumenComposeVersion"
    from(layout.buildDirectory.dir("central-staging/$wearCoordinatePath")) {
        into(wearCoordinatePath)
    }

    doFirst {
        require(signingKey.isPresent && signingPassword.isPresent) {
            "MAVEN_SIGNING_KEY and MAVEN_SIGNING_PASSWORD are required for a Central Portal bundle."
        }
    }

    doLast {
        val coordinateDirectory = layout.buildDirectory
            .dir("central-staging/$coordinatePath")
            .get()
            .asFile
        val prefix = "lumen-compose-$lumenComposeVersion"
        val signedArtifacts = listOf(
            "$prefix.aar",
            "$prefix.module",
            "$prefix.pom",
            "$prefix-sources.jar",
            "$prefix-javadoc.jar"
        )
        val missingSignatures = signedArtifacts
            .map { "$it.asc" }
            .filterNot { coordinateDirectory.resolve(it).isFile }

        val wearDirectory = layout.buildDirectory.dir("central-staging/$wearCoordinatePath").get().asFile
        val wearPrefix = "lumen-compose-wear-$lumenComposeVersion"
        val missingWearSignatures = listOf(
            "$wearPrefix.aar",
            "$wearPrefix.module",
            "$wearPrefix.pom",
            "$wearPrefix-sources.jar",
            "$wearPrefix-javadoc.jar"
        ).map { "$it.asc" }.filterNot { wearDirectory.resolve(it).isFile }

        require(missingSignatures.isEmpty() && missingWearSignatures.isEmpty()) {
            "Maven Central bundle is missing signatures: " +
                (missingSignatures + missingWearSignatures).joinToString()
        }
    }
}
