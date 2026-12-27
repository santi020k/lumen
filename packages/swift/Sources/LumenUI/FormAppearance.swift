import SwiftUI

// How the form fields inside a container look: the frame each one draws and where its label sits.
// Both values travel through the environment, so the nearest container wins.

/// How form fields draw their frame.
///
/// `quiet` shows its frame on focus and error only, so use it to edit content that is already there
/// and not for a new form. `soft` also hides its frame at rest but keeps a tint, so it suits new
/// forms; `inset` keeps the frame and sinks the field into the surface.
public enum LumenFieldVariant: String, CaseIterable, Sendable {
    /// The default box.
    case outline
    /// A tinted field with a full-strength bottom line.
    case filled
    /// Only the bottom line, with square corners and no horizontal padding.
    case underline
    /// No frame at rest. Pointer platforms tint the field on hover; touch platforms keep the tint.
    case quiet
    /// A brand-tinted field with rounder corners and no frame until focus or an error. Increased
    /// contrast gives it its frame back.
    case soft
    /// A framed field set into the surface by a subtle inner shadow.
    case inset

    /// Whether a pointer over the field changes how it is drawn.
    var tracksHover: Bool { self == .quiet || self == .soft }
}

/// Where a field's visible label sits. Accessible names don't change with the placement.
public enum LumenLabelPlacement: String, CaseIterable, Sendable {
    /// Above the control.
    case top
    /// At the top inside the control's frame. It never floats and never replaces the placeholder.
    case inside
    /// In a leading column beside the control. Containers narrower than 400 points and
    /// accessibility text sizes put it above the control.
    case start
}

/// The share of a `LumenFieldSet` row that a field takes.
public enum LumenFieldSpan: String, CaseIterable, Sendable {
    case full
    case half
    case third

    /// Sixths of a row.
    var units: Int {
        switch self {
        case .full: 6
        case .half: 3
        case .third: 2
        }
    }
}

private struct LumenFieldVariantKey: EnvironmentKey {
    static let defaultValue = LumenFieldVariant.outline
}

private struct LumenLabelPlacementKey: EnvironmentKey {
    static let defaultValue = LumenLabelPlacement.top
}

public extension EnvironmentValues {
    /// The look of the surrounding form's fields.
    var lumenFieldVariant: LumenFieldVariant {
        get { self[LumenFieldVariantKey.self] }
        set { self[LumenFieldVariantKey.self] = newValue }
    }

    /// The label position of the surrounding form's fields.
    var lumenLabelPlacement: LumenLabelPlacement {
        get { self[LumenLabelPlacementKey.self] }
        set { self[LumenLabelPlacementKey.self] = newValue }
    }
}

struct LumenFieldSpanKey: LayoutValueKey {
    static let defaultValue = LumenFieldSpan.full
}

public extension View {
    /// Sets the look of every Lumen field in this view hierarchy. A nested `outline` returns to the
    /// default box.
    func lumenFieldVariant(_ variant: LumenFieldVariant) -> some View {
        environment(\.lumenFieldVariant, variant)
    }

    /// Sets the label position of every labelled Lumen field in this view hierarchy.
    func lumenLabelPlacement(_ placement: LumenLabelPlacement) -> some View {
        environment(\.lumenLabelPlacement, placement)
    }

    /// Sets how much of a `LumenFieldSet` row this field takes. It has no effect elsewhere.
    func lumenFieldSpan(_ span: LumenFieldSpan) -> some View {
        layoutValue(key: LumenFieldSpanKey.self, value: span)
    }
}

// MARK: - Field scopes

/// Where a view sits inside a `LumenFieldSet`, whose cells draw the frame, focus ring and error ring
/// for the fields they hold.
enum LumenFieldSetScope: Equatable, Sendable {
    /// A direct child of the set, which draws the cell.
    case cell
    /// Content of a cell, which draws no frame of its own.
    case content
}

/// A field's visible label, with the mark of a required field.
struct LumenFieldLabel {
    let content: LumenTextContent
    var required = false

    /// The label as one spoken name, for the group that replaces the drawn label.
    var accessibilityText: Text {
        required ? content.text + Text(verbatim: ", ") + Text("Required") : content.text
    }
}

private struct LumenFieldSetScopeKey: EnvironmentKey {
    static let defaultValue: LumenFieldSetScope? = nil
}

private struct LumenInsideFieldLabelKey: EnvironmentKey {
    // Computed, because localized text content isn't Sendable.
    static var defaultValue: LumenFieldLabel? { nil }
}

/// The `LumenChoiceList` around a selection card, whose rows drop their own frame.
struct LumenChoiceListScope: Equatable, Sendable {
    /// Whether the list names its choices, so a radio card group inside it hides its own label.
    let hasLegend: Bool
}

private struct LumenChoiceListScopeKey: EnvironmentKey {
    static let defaultValue: LumenChoiceListScope? = nil
}

extension EnvironmentValues {
    /// The enclosing choice list, or nil outside one.
    var lumenChoiceListScope: LumenChoiceListScope? {
        get { self[LumenChoiceListScopeKey.self] }
        set { self[LumenChoiceListScopeKey.self] = newValue }
    }

    /// The enclosing field set, or nil outside one.
    var lumenFieldSetScope: LumenFieldSetScope? {
        get { self[LumenFieldSetScopeKey.self] }
        set { self[LumenFieldSetScopeKey.self] = newValue }
    }

    /// The label that the next framed control draws inside its frame, or nil.
    var lumenInsideFieldLabel: LumenFieldLabel? {
        get { self[LumenInsideFieldLabelKey.self] }
        set { self[LumenInsideFieldLabelKey.self] = newValue }
    }
}

extension View {
    /// Leaves the field or list that opened presented content, so controls inside that content draw
    /// their own frame and label.
    func lumenOutsideField() -> some View {
        environment(\.lumenFieldSetScope, nil)
            .environment(\.lumenInsideFieldLabel, nil)
            .environment(\.lumenChoiceListScope, nil)
    }
}
