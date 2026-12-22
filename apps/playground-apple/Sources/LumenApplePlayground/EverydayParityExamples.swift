import LumenIcons
import LumenUI
import SwiftUI

struct EverydayParityExamples: View {
    @Environment(\.lumenTheme) private var theme
    let matches: (String) -> Bool
    @State private var expanded: Set<String> = ["shipping"]
    @State private var pressed = true
    @State private var toggles: Set<String> = ["bold"]
    @State private var channels: Set<String> = ["email"]
    @State private var selectedCard = true
    @State private var plan = "team"
    @State private var workspaceCode = ""
    @State private var reviewingPlan = false
    @State private var invalid = false
    @State private var presented = true
    @State private var tags: [LumenTagItem] = [
        .init(id: "swift", label: "SwiftUI"), .init(id: "design", label: "Design systems"),
        .init(id: "native", label: "Native", removable: false), .init(id: "locked", label: "Archived", isDisabled: true)
    ]

    private let accordionItems: [LumenAccordionItem] = [
        .init(id: "shipping", title: "Where can I use Lumen?"),
        .init(id: "themes", title: "Can I customize the theme?"),
        .init(id: "archive", title: "Archived guidance", isDisabled: true)
    ]

    var body: some View {
        if matches("Accordion") {
            PlaygroundSection("Accordion", description: "Controlled disclosure with single and multiple expansion.") {
                LumenAccordion(items: accordionItems, expanded: $expanded) { item in
                    LumenText(.verbatim(item.id == "shipping"
                        ? "Use the same component vocabulary across web, iPhone, iPad, Mac and Android."
                        : "Choose a theme and adjust its semantic tokens for your product."))
                }
                LumenAccordion(items: accordionItems, defaultExpanded: ["themes"], mode: .single, variant: .flush, icon: .plus) { _ in
                    LumenText("Opening a section closes the previous one.")
                }
            }
        }
        if matches("Popover") {
            PlaygroundSection("Popover", description: "Interactive native panel anchored to its trigger.") {
                LumenButton("Sharing options", intent: .secondary) { presented.toggle() }
                    .lumenPopover(isPresented: $presented) {
                        VStack(alignment: .leading, spacing: LumenSpacing.md) {
                            LumenText("Workspace sharing", variant: .label)
                            LumenText("Choose who receives release updates.", tone: .soft)
                            LumenCheckbox("Email updates", isChecked: $selectedCard)
                            LumenButton("Done", intent: .secondary) { presented = false }
                        }
                    }
            }
        }
        if matches("Toggle button") {
            PlaygroundSection("Toggle button", description: "A named action with a controlled pressed state.") {
                HStack {
                    LumenToggleButton("Bold", isPressed: $pressed)
                    LumenToggleButton("Italic", isPressed: .constant(false), icon: .italic, iconOnly: true)
                    LumenToggleButton("Unavailable", isPressed: .constant(false), disabled: true)
                }
            }
        }
        if matches("Toggle group") {
            PlaygroundSection("Toggle group", description: "Independent selections in a wrapping group.") {
                LumenToggleGroup("Text formatting", selection: $toggles, items: [
                    .init(id: "bold", label: "Bold"),
                    .init(id: "italic", label: "Italic", icon: .italic),
                    .init(id: "underline", label: "Underline", icon: .underline),
                    .init(id: "locked", label: "Locked", isDisabled: true)
                ])
                LumenText(.verbatim("Selected: \(toggles.sorted().joined(separator: ", "))"), variant: .caption, tone: .muted)
            }
        }
        if matches("Checkbox group") {
            PlaygroundSection("Checkbox group", description: "Named multiple selection with validation and disabled options.") {
                LumenCheckboxGroup("Release channels", selection: $channels, options: [
                    .init("Email", value: "email", description: "A concise release summary."),
                    .init("Community", value: "community", description: "Discussion and examples."),
                    .init("Archived channel", value: "archived", isDisabled: true)
                ], description: "Choose how you hear about changes.",
                    errorMessage: invalid ? "Choose at least one channel." : nil, required: true)
                LumenCheckbox("Show validation", isChecked: $invalid)
            }
        }
        if matches("Checkbox card") {
            PlaygroundSection("Checkbox card", description: "One accessible selection target with supporting detail.") {
                LumenCheckboxCard("Release notifications", isOn: $selectedCard,
                    description: "Send the team a summary when a release is ready.", icon: .bell) {
                    LumenText("Delivered by email", variant: .caption, tone: .muted)
                }
                LumenCheckboxCard("Private preview", isOn: .constant(false), description: "Available to the review team.", variant: .soft)
                LumenCheckboxCard("Archived option", isOn: .constant(false), disabled: true)
            }
        }
        if matches("Radio card") {
            PlaygroundSection("Radio card", description: "One selected plan with native selected-state semantics.") {
                LumenRadioCardGroup("Workspace plan", selection: $plan, options: [
                    .init(id: "personal", label: "Personal", description: "A focused space for one creator.", icon: .user),
                    .init(id: "team", label: "Team", description: "Shared work and review for your team.", icon: .users),
                    .init(id: "enterprise", label: "Enterprise", description: "Contact the workspace owner.", isDisabled: true)
                ])
                LumenButton("Review plan", intent: .secondary) { reviewingPlan = true }
                    .sheet(isPresented: $reviewingPlan) {
                        PlanReview(plan: plan)
                            .presentationDetents([.medium, .large])
                    }
                LumenInlineEdit(.localizedKey("Workspace code"), value: $workspaceCode,
                                editLabel: .localizedKey("Edit workspace code")) { code in
                    code.count < 3 ? .localizedKey("Enter at least three characters") : nil
                }
            }
        }
        if matches("Tag group") {
            PlaygroundSection("Tag group", description: "Host-owned removable tags with focus recovery.") {
                LumenTagGroup("Project topics", tags: tags, onRemove: { id in
                    tags.removeAll { $0.id == id }
                })
                LumenText("Native is fixed; Archived cannot be removed.", variant: .caption, tone: .muted)
            }
        }
        if matches("Descriptions") {
            PlaygroundSection("Descriptions", description: "Term and detail pairs in a responsive framed grid.") {
                LumenDescriptions(items: [
                    .init("Project", value: "Lumen UI"), .init("Owner", value: "Design systems"),
                    .init("Release", value: PlaygroundCatalog.lumenVersion), .init("Status", value: "Released")
                ], columns: 2, label: "Project details")
            }
        }
        if matches("Status dot") {
            PlaygroundSection("Status dot", description: "Semantic status, decorative by default and motion-aware.") {
                HStack(spacing: LumenSpacing.lg) {
                    LumenStatusDot(tone: .success, pulse: true, label: "Available")
                    LumenText("Available")
                }
                HStack(spacing: LumenSpacing.xl) {
                    LumenStatusDot(tone: .neutral, label: "Neutral")
                    LumenStatusDot(tone: .brand, label: "Brand")
                    LumenStatusDot(tone: .warning, label: "Warning")
                    LumenStatusDot(tone: .danger, label: "Danger")
                    LumenStatusDot(label: "Inherited foreground").foregroundStyle(theme.colors.accent)
                }.padding(.vertical, LumenSpacing.md)
            }
        }
    }
}

/// A local draft. Each row, disclosure, and accessory keeps its own activation and focus.
private struct PlanReview: View {
    @Environment(\.dismiss) private var dismiss
    let plan: String
    @State private var interval = "month"
    @State private var seats = 0
    @State private var remind = false
    @State private var previewing = false

    private let intervals = [
        LumenSelectionOption("Monthly", value: "month"),
        LumenSelectionOption("Yearly", value: "year")
    ]

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                LumenSectionHeader(plan == "team" ? "Team plan" : "Personal plan")
                LumenCard(padding: .none) {
                    VStack(spacing: 0) {
                        ForEach(intervals) { option in
                            if option.id != intervals.first?.id { LumenDivider() }
                            LumenListRow(isSelected: interval == option.id, action: { interval = option.id }) {
                                LumenIcon(systemName: interval == option.id ? "checkmark.circle.fill" : "circle")
                            } content: {
                                LumenText(.verbatim(option.title)).frame(minHeight: 44)
                            }
                        }
                    }
                }
                seatControls
                LumenDisclosure("Schedule") {
                    LumenCheckbox("Remind before renewal", isChecked: $remind)
                }
            }
            .padding(LumenSpacing.lg)
            .disabled(previewing)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            LumenSurface(padding: .md, radius: .none) {
                if previewing {
                    LumenToast("Plan preview", description: preview, onDismiss: { previewing = false }) {
                        LumenButtonGroup {
                            LumenButton("Edit", intent: .secondary) { previewing = false }
                                .keyboardShortcut(.cancelAction)
                            LumenButton("Done") { dismiss() }
                                .keyboardShortcut(.defaultAction)
                        }
                    }
                } else {
                    LumenButtonGroup {
                        LumenButton("Cancel", intent: .quiet, role: .cancel) { dismiss() }
                            .keyboardShortcut(.cancelAction)
                        LumenButton("Preview") { previewing = true }
                            .keyboardShortcut(.defaultAction)
                    }
                    .frame(maxWidth: .infinity)
                }
            }
        }
    }

    private var preview: LocalizedStringKey {
        interval == "month" ? "Monthly · Extra seats \(seats)" : "Yearly · Extra seats \(seats)"
    }

    private var seatControls: some View {
        ZStack(alignment: .trailing) {
            LumenCard(padding: .md, action: { seats += 1 }) {
                LumenText("Add a seat (\(seats)/2)")
                    .padding(.trailing, 44 + LumenSpacing.md)
                    .frame(minHeight: 44)
            }
            .accessibilityLabel(Text("Add a seat"))
            .accessibilityValue(Text("\(seats) of 2"))
            .disabled(seats >= 2)
            LumenIconButton(systemName: "minus", label: "Remove a seat", disabled: seats == 0) {
                seats -= 1
            }
            .padding(.trailing, LumenSpacing.md)
        }
    }
}
