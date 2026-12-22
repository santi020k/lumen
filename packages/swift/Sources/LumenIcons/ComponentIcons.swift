import LumenUI
import SwiftUI

// Catalog `icon:` initializers for LumenUI components. Each one matches a LumenUI initializer
// that takes an SF Symbol `systemName:` instead.

public extension LumenEmptyState {
    init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(.localized(title), source: icon.source, description: description.map(LumenTextContent.localized),
                  layout: layout, illustration: nil, actions: actions)
    }

    init(
        _ title: LumenTextContent,
        icon: LumenIconName,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(title, source: icon.source, description: description,
                  layout: layout, illustration: nil, actions: actions)
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
public extension LumenEmptyState {
    init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(.localized(title), source: icon.source, description: description.map(LumenTextContent.localized),
                  layout: layout,
                  illustration: illustration.map { AnyView(LumenIllustration(variant: $0, size: .sm)) },
                  actions: actions)
    }

    init(
        _ title: LumenTextContent,
        icon: LumenIconName,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(title, source: icon.source, description: description,
                  layout: layout,
                  illustration: illustration.map { AnyView(LumenIllustration(variant: $0, size: .sm)) },
                  actions: actions)
    }
}
#endif

public extension LumenEmptyState where Actions == EmptyView {
    init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default
    ) {
        self.init(title, icon: icon, description: description, layout: layout) {
            EmptyView()
        }
    }

    init(
        _ title: LumenTextContent,
        icon: LumenIconName,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default
    ) {
        self.init(title, icon: icon, description: description, layout: layout) {
            EmptyView()
        }
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
public extension LumenEmptyState where Actions == EmptyView {
    init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?
    ) {
        self.init(title, icon: icon, description: description, layout: layout, illustration: illustration) {
            EmptyView()
        }
    }

    init(
        _ title: LumenTextContent,
        icon: LumenIconName,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?
    ) {
        self.init(title, icon: icon, description: description, layout: layout, illustration: illustration) {
            EmptyView()
        }
    }
}
#endif

public extension LumenBanner {
    /// A banner led by an icon from the shared Lumen catalog instead of its tone's default icon.
    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        icon: LumenIconName,
        variant: LumenBannerVariant = .default,
        onDismiss: (() -> Void)? = nil,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(title, description: description, source: icon.source, variant: variant, onDismiss: onDismiss,
                  actions: actions)
    }
}

public extension LumenBanner where Actions == EmptyView {
    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        icon: LumenIconName,
        variant: LumenBannerVariant = .default,
        onDismiss: (() -> Void)? = nil
    ) {
        self.init(title, description: description, icon: icon, variant: variant, onDismiss: onDismiss) {
            EmptyView()
        }
    }
}

public extension LumenStat {
    /// A stat whose icon tile shows an icon from the shared Lumen catalog.
    init(
        _ label: LocalizedStringKey,
        value: String,
        detail: LocalizedStringKey? = nil,
        density: LumenStatDensity = .default,
        icon: LumenIconName,
        tone: LumenMetricTone = .neutral,
        trend: LumenStatTrend? = nil
    ) {
        self.init(label, value: value, detail: detail, density: density, source: icon.source, tone: tone,
                  trend: trend)
    }
}

public extension LumenGauge {
    /// A gauge with an icon from the shared Lumen catalog above its value.
    init(
        _ label: LocalizedStringKey,
        value: Double,
        max: Double = 100,
        valueLabel: String,
        icon: LumenIconName,
        tone: LumenMetricTone = .brand,
        segments: Int? = nil
    ) {
        self.init(label, value: value, max: max, valueLabel: valueLabel, source: icon.source, tone: tone, segments: segments)
    }
}

public extension LumenStatusBar {
    init(
        _ message: LumenTextContent,
        tone: LumenMetricTone = .neutral,
        icon: LumenIconName,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(message, tone: tone, source: icon.source, trailing: trailing)
    }

    /// A status bar led by an icon from the shared Lumen catalog instead of its tone's default icon.
    init(
        _ message: LocalizedStringKey,
        tone: LumenMetricTone = .neutral,
        icon: LumenIconName,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(message, tone: tone, source: icon.source, trailing: trailing)
    }
}

public extension LumenStatusBar where Trailing == EmptyView {
    init(_ message: LumenTextContent, tone: LumenMetricTone = .neutral, icon: LumenIconName) {
        self.init(message, tone: tone, icon: icon) { EmptyView() }
    }

    init(
        _ message: LocalizedStringKey,
        tone: LumenMetricTone = .neutral,
        icon: LumenIconName
    ) {
        self.init(message, tone: tone, icon: icon) {
            EmptyView()
        }
    }
}

#if os(iOS) || os(macOS) || os(visionOS) || os(watchOS)
public extension LumenSettingsRow {
    /// A settings row led by a decorative icon from the shared Lumen catalog.
    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        icon: LumenIconName,
        action: (() -> Void)? = nil,
        @ViewBuilder control: () -> Control
    ) {
        self.init(title, description: description, source: icon.source, action: action, control: control)
    }
}
#endif

#if os(iOS) || os(macOS) || os(visionOS)
public extension LumenExternalLinkRow {
    /// A link row led by an icon from the shared Lumen catalog.
    init(_ title: String, destination: URL, icon: LumenIconName) {
        self.init(title, destination: destination, source: icon.source)
    }
}
#endif

#if os(iOS) || os(macOS) || os(visionOS) || os(watchOS)
public extension LumenSettingsRow where Control == EmptyView {
    /// A navigation row led by a decorative icon from the shared Lumen catalog.
    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        icon: LumenIconName,
        action: @escaping () -> Void
    ) {
        self.init(title, description: description, icon: icon, action: action) { EmptyView() }
    }
}
#endif

public extension LumenMenuItem {
    /// A menu action with an icon from the shared Lumen catalog.
    init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        role: ButtonRole? = nil,
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(title, source: icon.source, role: role, disabled: disabled, action: action)
    }
}

public extension LumenAttachment where Leading == EmptyView {
    /// An attachment whose leading tile shows a catalog icon.
    init(
        _ name: String,
        meta: String? = nil,
        icon: LumenIconName,
        busy: Bool = false,
        busyLabel: String = "Uploading",
        action: (() -> Void)? = nil,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(name, meta: meta, icon: icon.source, busy: busy, busyLabel: busyLabel, action: action,
                  leading: EmptyView(), trailing: trailing())
    }
}

public extension LumenAttachment where Leading == EmptyView, Trailing == EmptyView {
    /// An attachment with a catalog icon tile and no trailing actions.
    init(
        _ name: String,
        meta: String? = nil,
        icon: LumenIconName,
        busy: Bool = false,
        busyLabel: String = "Uploading",
        action: (() -> Void)? = nil
    ) {
        self.init(name, meta: meta, icon: icon.source, busy: busy, busyLabel: busyLabel, action: action,
                  leading: EmptyView(), trailing: EmptyView())
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
public extension LumenSelectionCardOption {
    /// An option with a decorative icon from the shared Lumen catalog.
    init(id: String, label: String, description: String? = nil, icon: LumenIconName, isDisabled: Bool = false) {
        self.init(id: id, label: label, description: description, source: icon.source, isDisabled: isDisabled)
    }
}

public extension LumenToggleButton {
    /// A toggle button with an icon from the shared Lumen catalog.
    init(_ label: String, isPressed: Binding<Bool>, icon: LumenIconName, iconOnly: Bool = false,
         disabled: Bool = false) {
        self.init(label, isPressed: isPressed, source: icon.source, iconOnly: iconOnly, disabled: disabled)
    }
}

public extension LumenCheckboxCard {
    /// A checkbox card with a decorative icon from the shared Lumen catalog.
    init(_ label: String, isOn: Binding<Bool>, description: String? = nil, icon: LumenIconName,
         variant: LumenSelectionCardVariant = .outline, invalid: Bool = false, disabled: Bool = false,
         @ViewBuilder addon: () -> Addon) {
        self.init(label, isOn: isOn, description: description, source: icon.source, variant: variant,
                  invalid: invalid, disabled: disabled, addon: addon)
    }
}

public extension LumenCheckboxCard where Addon == EmptyView {
    init(_ label: String, isOn: Binding<Bool>, description: String? = nil, icon: LumenIconName,
         variant: LumenSelectionCardVariant = .outline, invalid: Bool = false, disabled: Bool = false) {
        self.init(label, isOn: isOn, description: description, icon: icon, variant: variant,
                  invalid: invalid, disabled: disabled) { EmptyView() }
    }
}
#endif

#if os(iOS) || os(macOS) || os(visionOS)
public extension LumenSpeedDialAction {
    /// A speed dial action led by an icon from the shared Lumen catalog.
    init(_ label: String, value: String? = nil, icon: LumenIconName) {
        self.init(label, value: value, source: icon.source)
    }
}
#endif

#if os(watchOS)
public extension LumenWatchStatus {
    /// A status led by a decorative icon from the shared Lumen catalog.
    init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        tone: LumenWatchTone = .neutral
    ) {
        self.init(title, source: icon.source, tone: tone)
    }
}
#endif
