import kotlinx.validation.KotlinApiBuildTask
import kotlinx.validation.KotlinApiCompareTask
import org.gradle.api.publish.PublishingExtension
import org.gradle.api.publish.maven.MavenPublication
import org.gradle.api.tasks.bundling.Jar
import org.gradle.api.tasks.bundling.Zip
import org.gradle.plugins.signing.SigningExtension

plugins {
    id("com.android.library")
    id("maven-publish")
    id("org.jetbrains.kotlinx.binary-compatibility-validator") version "0.18.2"
    id("org.jetbrains.dokka-javadoc") version "2.3.1"
    id("org.jetbrains.kotlin.plugin.compose")
    id("signing")
}

group = "com.santi020k"
val lumenComposeVersion = providers.gradleProperty("lumenComposeVersion").get()
version = lumenComposeVersion

/** One published Maven artifact and the Gradle project that builds it. */
data class LumenComposeArtifact(
    val projectPath: String,
    val artifactId: String,
    val title: String,
    val summary: String
)

// Every artifact shares the group, the version and the compose-v tag. The foundation has no
// dependency on the others; each add-on depends on the foundation only.
val lumenComposeArtifacts = listOf(
    LumenComposeArtifact(
        ":",
        "lumen-compose",
        "Lumen UI for Jetpack Compose",
        "Accessible Jetpack Compose foundations and primitives for Lumen UI."
    ),
    LumenComposeArtifact(
        ":icons",
        "lumen-compose-icons",
        "Lumen UI icons for Jetpack Compose",
        "The Lumen icon catalog as vector drawables with direct references."
    ),
    LumenComposeArtifact(
        ":phone",
        "lumen-compose-phone",
        "Lumen UI phone input for Jetpack Compose",
        "Phone number input, country picker and flags for Lumen UI."
    ),
    LumenComposeArtifact(
        ":qr",
        "lumen-compose-qr",
        "Lumen UI QR code for Jetpack Compose",
        "An offline QR code view for Lumen UI."
    ),
    LumenComposeArtifact(
        ":fonts",
        "lumen-compose-fonts",
        "Lumen UI fonts for Jetpack Compose",
        "The bundled Lumen theme fonts and an opt-in typography helper."
    ),
    LumenComposeArtifact(
        ":wear",
        "lumen-compose-wear",
        "Lumen UI for Wear OS",
        "At-a-glance, accessible wearable primitives for Lumen UI."
    )
)

apiValidation {
    ignoredClasses.addAll(
        listOf(
            "com.santi020k.lumen.ComposableSingletons\$OverlayComponentsKt",
            "com.santi020k.lumen.ComposableSingletons\$AppBarComponentsKt",
            "com.santi020k.lumen.R",
            "com.santi020k.lumen.R\$drawable",
            "com.santi020k.lumen.fonts.R",
            "com.santi020k.lumen.fonts.R\$font",
            "com.santi020k.lumen.icons.R",
            "com.santi020k.lumen.icons.R\$drawable",
            "com.santi020k.lumen.phone.R",
            "com.santi020k.lumen.phone.R\$drawable",
            "com.santi020k.lumen.phone.R\$raw",
            "com.santi020k.lumen.qr.R",
            "com.santi020k.lumen.wear.R",
            "com.santi020k.lumen.wear.R\$drawable"
        )
    )
}

fun Project.configureBinaryApiValidation() {
    pluginManager.withPlugin("com.android.library") {
        dependencies.add("bcv-rt-jvm-cp", "org.jetbrains.kotlin:kotlin-metadata-jvm:2.5.0")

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

val signingKey = providers.environmentVariable("MAVEN_SIGNING_KEY")
val signingPassword = providers.environmentVariable("MAVEN_SIGNING_PASSWORD")
val centralStaging = layout.buildDirectory.dir("central-staging")

/** Configures the release publication, its POM, the staging repository and signing. */
fun Project.configureLumenPublication(coordinates: LumenComposeArtifact) {
    pluginManager.withPlugin("maven-publish") {
        val dokkaJavadocJar = tasks.register<Jar>("dokkaJavadocJar") {
            group = "documentation"
            description = "Packages the generated public API reference for Maven consumers."
            dependsOn("dokkaGeneratePublicationJavadoc")
            archiveClassifier.set("javadoc")
            from(layout.buildDirectory.dir("dokka/javadoc"))
        }

        extensions.configure<PublishingExtension> {
            publications {
                register<MavenPublication>("release") {
                    artifactId = coordinates.artifactId
                    artifact(dokkaJavadocJar)

                    afterEvaluate {
                        from(components["release"])
                    }

                    pom {
                        name.set(coordinates.title)
                        description.set(coordinates.summary)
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
                    url = uri(centralStaging)
                }
            }
        }

        if (signingKey.isPresent && signingPassword.isPresent) {
            pluginManager.withPlugin("signing") {
                extensions.configure<SigningExtension> {
                    useInMemoryPgpKeys(signingKey.get(), signingPassword.get())
                    sign(extensions.getByType<PublishingExtension>().publications["release"])
                }
            }
        }
    }
}

for (artifact in lumenComposeArtifacts) {
    project(artifact.projectPath) {
        if (this != rootProject) configureBinaryApiValidation()
        configureLumenPublication(artifact)
    }
}

configureBinaryApiValidation()

fun LumenComposeArtifact.task(name: String): String =
    if (projectPath == ":") ":$name" else "$projectPath:$name"

val publishToCentralStaging = lumenComposeArtifacts.map {
    it.task("publishReleasePublicationToCentralStagingRepository")
}

tasks.named("apiCheck") {
    dependsOn(lumenComposeArtifacts.filter { it.projectPath != ":" }.map { it.task("apiCheck") })
}

tasks.named("apiDump") {
    dependsOn(lumenComposeArtifacts.filter { it.projectPath != ":" }.map { it.task("apiDump") })
}

android {
    namespace = "com.santi020k.lumen"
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
    constraints {
        implementation("androidx.lifecycle:lifecycle-runtime:2.11.1") {
            because("Android Gradle Plugin 9.5 requires compatible Lifecycle lint checks")
        }
    }
    val composeBom = platform("androidx.compose:compose-bom:2026.12.00")

    implementation(composeBom)
    implementation("androidx.compose.animation:animation")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material3:material3-adaptive-navigation-suite")
    implementation("androidx.compose.material3.adaptive:adaptive-layout:1.3.0")
    implementation("androidx.compose.runtime:runtime")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.11.1")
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

// Task actions capture only strings and providers, never the build script.
val stagedArtifactIds = lumenComposeArtifacts.map { it.artifactId }
val stagedFileSuffixes = listOf(".aar", ".module", ".pom", "-sources.jar", "-javadoc.jar")

val verifyMavenPomMetadata = tasks.register<Exec>("verifyMavenPomMetadata") {
    group = "verification"
    description = "Verifies direct Maven coordinates and immutable SCM metadata for every artifact."
    dependsOn(publishToCentralStaging)

    val poms = stagedArtifactIds.map { artifactId ->
        artifactId to centralStaging.get().file(
            "com/santi020k/$artifactId/$lumenComposeVersion/$artifactId-$lumenComposeVersion.pom"
        ).asFile
    }

    inputs.files(poms.map { it.second })

    commandLine(
        listOf(
            "node",
            rootProject.file("../../scripts/check-maven-pom-metadata.mjs").path,
            "--version",
            lumenComposeVersion
        ) + poms.flatMap { (artifactId, pom) -> listOf("--artifact-id", artifactId, "--pom", pom.path) }
    )
}

tasks.register("verifyMavenPublication") {
    group = "verification"
    description = "Verifies the unsigned local publication shape and required Maven Central metadata."
    dependsOn(publishToCentralStaging)
    dependsOn(verifyMavenPomMetadata)

    val stagingDirectory = centralStaging
    val artifactIds = stagedArtifactIds
    val suffixes = stagedFileSuffixes
    val version = lumenComposeVersion

    doLast {
        val missing = artifactIds.flatMap { artifactId ->
            val directory = stagingDirectory.get().dir("com/santi020k/$artifactId/$version").asFile
            suffixes.map { "$artifactId-$version$it" }.filterNot { directory.resolve(it).isFile }
        }

        require(missing.isEmpty()) {
            "Maven publication is missing: ${missing.joinToString()}"
        }
    }
}

tasks.register<Zip>("centralPortalBundle") {
    group = "publishing"
    description = "Builds the signed deployment bundle accepted by the Maven Central Portal."
    dependsOn(publishToCentralStaging)
    dependsOn("verifyMavenPublication")
    archiveFileName.set("lumen-compose-$lumenComposeVersion-central.zip")
    destinationDirectory.set(layout.buildDirectory.dir("central-bundle"))

    for (artifactId in stagedArtifactIds) {
        val coordinatePath = "com/santi020k/$artifactId/$lumenComposeVersion"
        from(centralStaging.map { it.dir(coordinatePath) }) {
            into(coordinatePath)
        }
    }

    val stagingDirectory = centralStaging
    val artifactIds = stagedArtifactIds
    val suffixes = stagedFileSuffixes
    val version = lumenComposeVersion
    val hasSigningKey = signingKey.isPresent && signingPassword.isPresent

    doFirst {
        require(hasSigningKey) {
            "MAVEN_SIGNING_KEY and MAVEN_SIGNING_PASSWORD are required for a Central Portal bundle."
        }
    }

    doLast {
        val missingSignatures = artifactIds.flatMap { artifactId ->
            val directory = stagingDirectory.get().dir("com/santi020k/$artifactId/$version").asFile
            suffixes.map { "$artifactId-$version$it.asc" }.filterNot { directory.resolve(it).isFile }
        }

        require(missingSignatures.isEmpty()) {
            "Maven Central bundle is missing signatures: ${missingSignatures.joinToString()}"
        }
    }
}
