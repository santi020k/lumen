import SwiftUI

// Optional looks for the everyday native controls. Omitting appearance keeps the standard
// control style. Enabled empty checkboxes use the stronger outline in every style.
// The case names match Compose's `Lumen*Appearance` enums and React Native's string unions.

/// How a `LumenCheckbox` draws its mark. Enabled empty boxes use a muted-ink edge.
public enum LumenCheckboxAppearance: String, CaseIterable, Sendable {
    /// A brand-solid box with an on-brand check.
    case solid
    /// A brand-soft box with a brand edge and check.
    case tinted
    /// A surface box with a brand-solid edge and check.
    case outlined
    /// The solid mark at a smaller size with a tighter label gap, for dense lists.
    case compact
}

/// The outline of a `LumenCheckbox` mark, set with `LumenCheckbox.markShape(_:)`. It combines with
/// every appearance and layout. The mark keeps its size, so rows still line up.
public enum LumenCheckboxMarkShape: String, CaseIterable, Sendable {
    /// The standard box with a small corner radius.
    case square
    /// A softer box with rounder corners.
    case rounded
    /// A round mark, for checklists that read as steps.
    case circular
}

/// How a `LumenCheckbox` lays out its mark, label and description, set with
/// `LumenCheckbox.layout(_:)`. Every layout keeps the 44-point target.
public enum LumenCheckboxLayout: String, CaseIterable, Sendable {
    /// The mark before the label, with no frame.
    case inline
    /// A framed, selectable card; the checked card takes a brand tint and edge.
    case card
    /// A full-width descriptive row: label and description first, the mark at the trailing edge,
    /// and a hairline under the row.
    case row
}

/// How a `LumenRadioGroup` arranges its options, set with `LumenRadioGroup.layout(_:)`. It combines
/// with every appearance. Options with an icon show it in each layout.
public enum LumenRadioGroupLayout: String, CaseIterable, Sendable {
    /// One option per line.
    case vertical
    /// Options side by side; they stack when the row doesn't fit or text is at an accessibility size.
    case horizontal
    /// Framed tiles in an adaptive grid, with the icon above the title and the mark in the corner.
    case tiles
}

/// What each `LumenTabs` tab shows, set with `LumenTabs.tabLabels(_:)`. Tabs without an icon show
/// their title in every style. The title always stays the tab's accessible name.
public enum LumenTabsLabelStyle: String, CaseIterable, Sendable {
    /// The title only.
    case title
    /// The icon only, in a square tab that keeps a 44-point target.
    case icon
    /// The icon before the title.
    case iconAndTitle
}

/// How a `LumenRadioGroup` draws its options.
public enum LumenRadioGroupAppearance: String, CaseIterable, Sendable {
    /// A brand-solid ring around an on-brand dot.
    case ring
    /// A filled brand-solid mark with an on-brand check.
    case solid
    /// The ring mark after the label, at the trailing edge.
    case trailing
    /// Each option is a framed row; the selected row takes a brand tint.
    case row
}

/// How a `LumenTabs` tab list looks.
public enum LumenTabsAppearance: String, CaseIterable, Sendable {
    /// A muted track with the selected tab raised on it.
    case track
    /// No track; a brand line under the selected tab over a hairline.
    case underline
    /// No track; the selected tab is a brand-soft capsule.
    case pill
}

/// How a `LumenSegmentedControl` sizes its options.
public enum LumenSegmentedControlAppearance: String, CaseIterable, Sendable {
    /// Shorter options with tighter padding. Hit targets keep their size.
    case compact
    /// Options share the full offered width equally.
    case fill
    /// Square options for icon labels. Give each option a title: it is the accessible name.
    case icons
}

/// How a `LumenToggle` draws its switch.
public enum LumenToggleAppearance: String, CaseIterable, Sendable {
    /// The full-size switch.
    case standard
    /// A smaller track and knob. The row keeps its 44-point target.
    case compact
    /// The full-size switch with a check or cross in the knob, so state doesn't rely on color.
    case icon
}

/// How a `LumenToggleGroup` lays out its items.
public enum LumenToggleGroupAppearance: String, CaseIterable, Sendable {
    /// Items joined in one framed bar.
    case connected
    /// Separate framed items with a gap.
    case separated
    /// Separate capsule items with a gap.
    case pill
}

/// How a `LumenSlider` presents its value.
public enum LumenSliderAppearance: String, CaseIterable, Sendable {
    /// A plain track. A step still snaps the value but draws no ticks.
    case continuous
    /// Ticks at each step, as the default track draws them: only with a step of 10 or fewer intervals.
    case stepped
    /// The stepped track plus the bound values under it.
    case labeled
}

/// The symbols a `LumenRating` draws.
public enum LumenRatingAppearance: String, CaseIterable, Sendable {
    /// Stars.
    case stars
    /// Hearts.
    case hearts
    /// Numbered chips.
    case numbers
}

/// How a `LumenTextField` draws its frame. It sets the field's `LumenFieldVariant`.
public enum LumenTextFieldAppearance: String, CaseIterable, Sendable {
    /// The default box (`LumenFieldVariant.outline`).
    case outlined
    /// A tinted field with a bottom line (`LumenFieldVariant.filled`).
    case filled
    /// Only the bottom line (`LumenFieldVariant.underline`).
    case minimal

    /// The field variant this appearance draws.
    public var fieldVariant: LumenFieldVariant {
        switch self {
        case .outlined: .outline
        case .filled: .filled
        case .minimal: .underline
        }
    }
}
