import LumenUI
import SwiftUI

// LumenIcons holds the shared icon catalog: the `LumenIconName` cases and their template images.
// LumenUI ships no images and draws its own chrome with SF Symbols, so an app links this product
// only when it shows catalog icons.

extension LumenIconName {
    /// The template image in this package's asset catalog.
    var source: LumenIconSource { .asset(assetName, bundle: .module) }
}

public extension Image {
    /// A catalog icon as a template image, for native containers such as `Label` and `Menu`.
    init(lumenIcon name: LumenIconName) {
        self.init(name.assetName, bundle: .module)
    }
}

public extension LumenIcon {
    /// A catalog icon. It is decorative unless `label` names it.
    init(
        name: LumenIconName,
        size: LumenIconSize = .md,
        color: Color? = nil,
        label: LocalizedStringKey? = nil
    ) {
        self.init(name.source, size: size, color: color, label: label)
    }

    init(
        name: LumenIconName,
        size: LumenIconSize = .md,
        tone: LumenMetricTone,
        label: LocalizedStringKey? = nil
    ) {
        self.init(name.source, size: size, tone: tone, label: label)
    }
}

public extension LumenIconButton {
    init(
        name: LumenIconName,
        label: LocalizedStringKey,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        role: ButtonRole? = nil,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(name.source, label: .localized(label), intent: intent, tone: tone, size: size, role: role,
                  loading: loading, loadingAccessibilityValue: loadingAccessibilityValue, disabled: disabled,
                  action: action)
    }

    init(
        name: LumenIconName,
        label: LumenTextContent,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        role: ButtonRole? = nil,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(name.source, label: label, intent: intent, tone: tone, size: size, role: role,
                  loading: loading, loadingAccessibilityValue: loadingAccessibilityValue, disabled: disabled,
                  action: action)
    }
}

public extension LumenNavigationItem {
    /// A destination with icons from the shared Lumen catalog. `selectedIcon` replaces `icon`
    /// while the item is selected.
    init(
        _ label: LocalizedStringKey,
        value: Value,
        icon: LumenIconName,
        selectedIcon: LumenIconName? = nil,
        badge: LumenNavigationBadge? = nil,
        disabled: Bool = false
    ) {
        self.init(label, value: value, source: icon.source, selectedSource: selectedIcon?.source, badge: badge,
                  disabled: disabled)
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
public extension LumenTooltipTopic {
    /// A help section with a decorative icon from the shared Lumen catalog.
    init(title: String? = nil, text: String, icon: LumenIconName) {
        self.init(title: title, text: text, source: icon.source)
    }
}

public extension LumenTooltip {
    /// An icon-only help button with a catalog icon. The label is its accessible name. Activating the
    /// button opens the help.
    init(_ label: String, icon: LumenIconName, text: String, isPresented: Binding<Bool>,
         disabled: Bool = false, dismissLabel: String = "Dismiss help") {
        self.init(label, source: icon.source, topics: [.init(text: text)], isPresented: isPresented,
                  disabled: disabled, dismissLabel: dismissLabel)
    }

    /// Show one or more sections from a catalog icon button. Blank explanations are omitted.
    init(_ label: String, icon: LumenIconName, topics: [LumenTooltipTopic], isPresented: Binding<Bool>,
         disabled: Bool = false, dismissLabel: String = "Dismiss help") {
        self.init(label, source: icon.source, topics: topics, isPresented: isPresented, disabled: disabled,
                  dismissLabel: dismissLabel)
    }
}
#endif
