pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

apply(from = "../../../../packages/compose/gradle/security-dependencies.gradle")

rootProject.name = "lumen-compose-preview"
include(":app")

// The included build keeps the module's own Gradle properties, including lumenComposeVersion.
includeBuild("../../../../packages/compose") {
    dependencySubstitution {
        substitute(module("com.santi020k:lumen-compose")).using(project(":"))
    }
}
