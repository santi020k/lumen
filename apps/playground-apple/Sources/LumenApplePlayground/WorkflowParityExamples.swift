import LumenIcons
import LumenUI
import SwiftUI

struct WorkflowParityExamples: View {
    let matches: (String) -> Bool
    @State private var website = "lumen"
    @State private var search = ""
    @State private var bio = "Design systems engineer building calm interfaces for web and native apps."
    @State private var selectedError = "None"
    @State private var filters: [LumenActiveFilter] = [
        .init(id: "status", label: "Status", value: "Active"),
        .init(id: "owner", label: "Owner", value: "Ana Torres")
    ]
    @State private var filterQuery = ""
    @State private var filterScope = "all"
    @State private var selection = 3
    @State private var speedDialOpen = true
    @State private var lastAction = "None"

    private let formErrors = LumenFormErrors(
        fields: [
            .init(name: "email", message: "Enter an email address, like name@example.com."),
            .init(name: "password", message: "Use at least 12 characters for the password."),
            .init(name: "terms", message: "Accept the terms to continue.", focusable: false)
        ],
        form: ["We couldn't create your account."]
    )

    var body: some View {
        formExamples
        dataExamples
        actionExamples
    }

    @ViewBuilder private var formExamples: some View {
        #if os(iOS) || os(macOS) || os(visionOS)
        if matches("Input group") {
            PlaygroundSection("Input group", description: "A field joined with text, icon and button addons.") {
                LumenInputGroup("Website", text: $website, placeholder: "your-site", leadingText: "https://",
                                trailingText: ".com")
                LumenInputGroup("Search projects", text: $search, placeholder: "Search projects", leading: {
                    LumenIcon(name: .search, size: .sm)
                })
                LumenInputGroup("API key", text: .constant("lum_live_4f9a2c"), readOnly: true, trailing: {
                    LumenIconButton(name: .copy, label: "Copy API key", size: .sm) {}
                })
                LumenInputGroup("Amount", text: .constant("12.50"), leadingText: "$", trailingText: "USD", invalid: true)
            }
        }
        #endif
        if matches("Character count") {
            PlaygroundSection("Character count", description: "Remaining characters with near and over states.") {
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    LumenTextField("Short bio", text: $bio)
                    LumenCharacterCount(text: bio, max: 80)
                }
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    LumenTextField("Display name", text: .constant("Ana"))
                    LumenCharacterCount(text: "Ana", max: 40)
                }
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    LumenTextField("Status", text: .constant("Shipping the native workflow set today"))
                    LumenCharacterCount(text: "Shipping the native workflow set today", max: 30)
                }
            }
        }
        if matches("Error summary") {
            PlaygroundSection("Error summary", description: "Form errors that move focus to their fields.") {
                LumenErrorSummary(errors: formErrors, focusOnAppear: false) { error in
                    selectedError = error.name
                }
                LumenText(.verbatim("Selected field: \(selectedError)"), variant: .caption, tone: .muted)
            }
        }
        #if os(iOS) || os(macOS) || os(visionOS)
        if matches("Filter bar") {
            PlaygroundSection("Filter bar", description: "Collapsible controls with removable active filters.") {
                LumenFilterBar(filters: filters, resultLabel: "24 projects", onRemoveFilter: { id in
                    filters.removeAll { $0.id == id }
                }, onReset: {
                    filters.removeAll()
                }) {
                    LumenTextField("Search projects", text: $filterQuery)
                    LumenSegmentedControl("Scope", selection: $filterScope, options: [
                        .init("All", value: "all"), .init("Mine", value: "mine")
                    ], showsLabel: false)
                }
            }
        }
        #endif
    }

    @ViewBuilder private var dataExamples: some View {
        if matches("Attachment") {
            PlaygroundSection("Attachment", description: "File rows with metadata, actions and upload progress.") {
                LumenAttachment("Quarterly report.pdf", meta: "PDF · 2.4 MB", action: {}) {
                    LumenIconButton(name: .download, label: "Download Quarterly report.pdf", size: .sm) {}
                }
                LumenAttachment("Launch photo.heic", meta: "Uploading · 64%", icon: .image, busy: true) {
                    LumenIconButton(name: .x, label: "Cancel upload", size: .sm) {}
                }
                LumenAttachment("Notes.txt", meta: "Text · 4 KB", icon: .fileText)
            }
        }
        if matches("Attachment list") {
            PlaygroundSection("Attachment list", description: "Attachments in one frame with hairline dividers.") {
                LumenAttachmentList("Project files") {
                    LumenAttachment("Brand guidelines.pdf", meta: "PDF · 8.1 MB", action: {}) {
                        LumenIconButton(name: .download, label: "Download Brand guidelines.pdf", size: .sm) {}
                    }
                    LumenAttachment("Hero image.png", meta: "Uploading · 32%", icon: .image, busy: true)
                    LumenAttachment("Release notes.md", meta: "Markdown · 12 KB", icon: .fileText, action: {})
                }
            }
        }
        if matches("Stat group") {
            PlaygroundSection("Stat group", description: "Responsive stats, framed or divided by hairlines.") {
                LumenStatGroup("Release health") {
                    LumenStat("Revenue", value: "$48.2k", detail: "This month")
                    LumenStat("Active seats", value: "1,284", tone: .success,
                              trend: .init("+12%", direction: .up, tone: .success))
                }
                LumenStatGroup("Workspace usage", dividers: true) {
                    LumenStat("Projects", value: "42")
                    LumenStat("Members", value: "18")
                    LumenStat("Storage", value: "64%")
                    LumenStat("Builds", value: "312")
                }
            }
        }
        if matches("Steps") {
            PlaygroundSection("Steps", description: "Numbered guidance as a list or joined by a rail.") {
                LumenSteps([
                    LumenStep(title: "Add the package", body: "Add LumenUI with Swift Package Manager."),
                    LumenStep(title: "Apply a theme", body: "Wrap your root view with a Lumen theme.")
                ])
                LumenSteps([
                    LumenStep(title: "Create a project", body: "Name the project and choose a template."),
                    LumenStep(title: "Invite your team", body: "Send invitations by email."),
                    LumenStep(title: "Ship it")
                ], start: 3, layout: .rail)
            }
        }
        if matches("Floating badge") {
            PlaygroundSection("Floating badge", description: "A count pill on an icon button or avatar.") {
                HStack(spacing: LumenSpacing.xl) {
                    LumenFloatingBadge(count: 12) {
                        LumenIconButton(name: .mail, label: "Inbox, 12 unread", intent: .outline) {}
                    }
                    LumenFloatingBadge(count: 3, label: "3 notifications") {
                        LumenAvatar(fallback: "AT", label: "Ana Torres")
                    }
                    LumenFloatingBadge(count: 120) {
                        LumenIconButton(name: .bell, label: "Alerts, more than 99", intent: .outline) {}
                    }
                }
                .padding(.top, LumenSpacing.md)
            }
        }
    }

    @ViewBuilder private var actionExamples: some View {
        #if os(iOS) || os(macOS) || os(visionOS)
        if matches("Selection bar") {
            PlaygroundSection("Selection bar", description: "Bulk actions with a pluralized, announced count.") {
                HStack(spacing: LumenSpacing.sm) {
                    LumenButton("Select one more", intent: .secondary, size: .sm) { selection += 1 }
                    LumenButton("Select none", intent: .outline, size: .sm) { selection = 0 }
                }
                LumenSelectionBar(count: selection, onClear: { selection = 0 }) {
                    LumenButton("Archive", intent: .secondary, size: .sm) {}
                    LumenButton("Delete", intent: .quiet, tone: .danger, size: .sm) {}
                }
            }
        }
        if matches("Speed dial") {
            PlaygroundSection("Speed dial", description: "A floating action button that opens labelled actions.") {
                LumenSpeedDial("Create", actions: [
                    LumenSpeedDialAction("New project", value: "project", icon: .folder),
                    LumenSpeedDialAction("Upload file", value: "upload", icon: .upload),
                    LumenSpeedDialAction("Invite member", value: "invite", icon: .userPlus)
                ], isExpanded: $speedDialOpen) { value in
                    lastAction = value
                }
                .frame(maxWidth: .infinity, minHeight: 236, alignment: .bottomTrailing)
                LumenText(.verbatim("Last action: \(lastAction)"), variant: .caption, tone: .muted)
            }
        }
        #endif
    }
}
