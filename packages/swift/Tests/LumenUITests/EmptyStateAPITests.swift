import SwiftUI
import Testing
@testable import LumenUI

/// These constructions deliberately stay outside a platform guard: the existing icon-based API
/// and its body must remain available on iOS, macOS, tvOS, visionOS, and watchOS.
@MainActor
@Test func emptyStateKeepsAllLocalizedAndRuntimeIconOverloads() {
    let title: LocalizedStringKey = "No projects"
    let description: LocalizedStringKey = "Create a project to begin."
    let runtimeTitle = LumenTextContent.verbatim("**No projects**")
    let runtimeDescription = LumenTextContent.verbatim("[Application-resolved description]")

    _ = LumenEmptyState(title, systemName: "tray", description: description).body
    _ = LumenEmptyState(title, systemName: "tray", description: description).body
    _ = LumenEmptyState(runtimeTitle, systemName: "tray", description: runtimeDescription).body
    _ = LumenEmptyState(runtimeTitle, systemName: "tray", description: runtimeDescription).body
    _ = LumenEmptyState(title, systemName: "tray", description: description) { Text("Create") }.body
    _ = LumenEmptyState(title, systemName: "tray", description: description) { Text("Create") }.body
    _ = LumenEmptyState(runtimeTitle, systemName: "tray", description: runtimeDescription) { Text("Create") }.body
    _ = LumenEmptyState(runtimeTitle, systemName: "tray", description: runtimeDescription) { Text("Create") }.body
}

#if os(iOS) || os(macOS) || os(visionOS)
@MainActor
@Test func emptyStateIllustrationOverloadsAcceptVariantsAndExplicitNil() {
    let title: LocalizedStringKey = "No projects"
    let description: LocalizedStringKey = "Create a project to begin."
    let runtimeTitle = LumenTextContent.verbatim("**No projects**")
    let runtimeDescription = LumenTextContent.verbatim("[Application-resolved description]")

    for illustration: LumenIllustrationVariant? in [nil, .empty, .error, .offline, .success] {
        _ = LumenEmptyState(title, systemName: "tray", description: description, illustration: illustration).body
        _ = LumenEmptyState(title, systemName: "tray", description: description, illustration: illustration).body
        _ = LumenEmptyState(runtimeTitle, systemName: "tray", description: runtimeDescription, illustration: illustration).body
        _ = LumenEmptyState(runtimeTitle, systemName: "tray", description: runtimeDescription, illustration: illustration).body
        _ = LumenEmptyState(title, systemName: "tray", description: description, illustration: illustration) {
            Text("Create")
        }.body
        _ = LumenEmptyState(title, systemName: "tray", description: description, illustration: illustration) {
            Text("Create")
        }.body
        _ = LumenEmptyState(runtimeTitle, systemName: "tray", description: runtimeDescription, illustration: illustration) {
            Text("Create")
        }.body
        _ = LumenEmptyState(runtimeTitle, systemName: "tray", description: runtimeDescription, illustration: illustration) {
            Text("Create")
        }.body
    }
}
#endif
