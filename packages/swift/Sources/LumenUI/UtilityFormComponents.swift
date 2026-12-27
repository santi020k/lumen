import SwiftUI

// SecretValue and ListBox ported from the web. Their pure logic lives in UtilityModels.swift.

// MARK: - Secret value

/// A read-only masked value with Show and Hide, optional loading, automatic hiding and copy.
///
/// Supply the value directly, or `loadValue` to fetch it on reveal. A load that fails, including one
/// that throws a cancellation or timeout of its own, shows an error row with a retry action and calls
/// `onLoadError`; the error and the value are never logged. Loads the component itself supersedes
/// (hiding, revealing again, disappearing or a new `label`) are dropped silently. Hiding drops a
/// loaded value unless `cacheOnHide` is on, and leaving the view always drops it.
///
/// With `hidesWhenInactive` a revealed value hides as the app leaves the foreground, so it never
/// shows in the app switcher. A load in progress keeps running, since it may be a Face ID or
/// credential prompt that makes the scene inactive, and a value that arrives while inactive is
/// revealed once the scene is active again.
///
/// `label` is the source's identity: a new label resets the state and drops any cached value. When
/// the host switches sources under the same label, give the view a new `.id(_:)`. The revealed text
/// can't be selected, so copying goes only through the copy action. Copy (iOS, iPadOS, macOS and
/// visionOS) marks the pasteboard item local-only or concealed.
public struct LumenSecretValue: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.scenePhase) private var scenePhase
    @ScaledMetric(relativeTo: .subheadline) private var valueSize: CGFloat = 14
    @State private var model = LumenSecretValueModel()
    @FocusState private var focus: LumenSecretValueControl?
    @AccessibilityFocusState private var accessibilityFocus: LumenSecretValueControl?

    private let label: String
    private let value: String?
    private let loadValue: (@MainActor () async throws -> String)?
    private let autoHideAfter: TimeInterval?
    private let cacheOnHide: Bool
    private let copy: Bool
    private let labels: LumenSecretValueLabels
    private let mask: String?
    private let maskLength: Int
    private let hidesWhenInactive: Bool
    private let onLoadError: ((any Error) -> Void)?
    private let onStateChange: ((LumenSecretValueState) -> Void)?

    /// A value the host already has.
    ///
    /// - Parameters:
    ///   - autoHideAfter: Seconds before a revealed value hides itself; `nil`, zero, negative and
    ///     non-finite values never hide.
    ///   - mask: A nonblank mask replaces `•` repeated `maskLength` times (at most 64).
    public init(_ label: String, value: String, autoHideAfter: TimeInterval? = nil, copy: Bool = true,
                labels: LumenSecretValueLabels = LumenSecretValueLabels(), mask: String? = nil, maskLength: Int = 8,
                hidesWhenInactive: Bool = true, onStateChange: ((LumenSecretValueState) -> Void)? = nil) {
        self.label = label
        self.value = value
        self.loadValue = nil
        self.autoHideAfter = autoHideAfter
        self.cacheOnHide = false
        self.copy = copy
        self.labels = labels
        self.mask = mask
        self.maskLength = maskLength
        self.hidesWhenInactive = hidesWhenInactive
        self.onLoadError = nil
        self.onStateChange = onStateChange
    }

    /// A value loaded on reveal. A load that finishes after the value was hidden or requested again
    /// is dropped.
    ///
    /// - Parameter cacheOnHide: Keeps a loaded value after hiding, so the next reveal shows it
    ///   without loading again.
    public init(_ label: String, loadValue: @escaping @MainActor () async throws -> String,
                autoHideAfter: TimeInterval? = nil, cacheOnHide: Bool = false, copy: Bool = true,
                labels: LumenSecretValueLabels = LumenSecretValueLabels(), mask: String? = nil, maskLength: Int = 8,
                hidesWhenInactive: Bool = true, onLoadError: ((any Error) -> Void)? = nil,
                onStateChange: ((LumenSecretValueState) -> Void)? = nil) {
        self.label = label
        self.value = nil
        self.loadValue = loadValue
        self.autoHideAfter = autoHideAfter
        self.cacheOnHide = cacheOnHide
        self.copy = copy
        self.labels = labels
        self.mask = mask
        self.maskLength = maskLength
        self.hidesWhenInactive = hidesWhenInactive
        self.onLoadError = onLoadError
        self.onStateChange = onStateChange
    }

    public var body: some View {
        let secret = model.state == .revealed ? (value ?? model.loaded) : nil
        let frame = RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous)
        VStack(alignment: .leading, spacing: LumenSecretValueMetrics.labelGap) {
            // The group carries the name, so the visible label isn't read twice.
            Text(verbatim: label)
                .lumenFont(size: 14, weight: .semibold, relativeTo: .subheadline)
                .foregroundStyle(theme.colors.ink)
                .accessibilityHidden(true)
            HStack(spacing: 0) {
                display(secret)
                actions(secret)
            }
            .background(frame.fill(theme.colors.surface))
            .overlay(frame.strokeBorder(theme.colors.line, lineWidth: theme.controlBorderWidth))
            if model.state == .error {
                errorRow
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .lumenBusy(model.state == .loading)
        .lumenOnValueChange(of: model.state) { onStateChange?($0) }
        .lumenOnValueChange(of: scenePhase, perform: sceneChanged)
        .lumenOnValueChange(of: label) { _ in drop() }
        .task(id: model.loadRequest) { await load() }
        .task(id: LumenSecretValueTimer(reveal: model.reveals, revealed: model.state == .revealed)) {
            await hideAfterDelay()
        }
        .task(id: model.copyFeedback) { await resetCopyFeedback() }
        .onAppear { model.appear(active: scenePhase == .active) }
        .onDisappear(perform: drop)
    }

    private func display(_ secret: String?) -> some View {
        let font = Font.system(size: valueSize, design: .monospaced).monospacedDigit()
        return Group {
            if let secret {
                Text(verbatim: secret)
                    .font(font)
                    .foregroundStyle(theme.colors.ink)
                    .lineSpacing(LumenSecretValueMetrics.lineSpacing)
                    .fixedSize(horizontal: false, vertical: true)
            } else {
                Text(verbatim: LumenSecretValueRules.mask(mask, length: maskLength))
                    .font(font)
                    .tracking(valueSize * LumenSecretValueMetrics.maskTracking)
                    .foregroundStyle(theme.colors.inkMuted)
                    .lineLimit(1)
            }
        }
        .padding(.vertical, LumenSpacing.sm)
        .padding(.horizontal, LumenSpacing.md)
        .frame(maxWidth: .infinity, minHeight: LumenSecretValueMetrics.displayHeight, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: secret ?? labels.hidden))
    }

    private func actions(_ secret: String?) -> some View {
        let expanded = model.state != .hidden
        return HStack(spacing: LumenSecretValueMetrics.actionGap) {
            Button(action: toggle) {
                if model.state == .loading {
                    LumenSecretValueSpinner()
                } else {
                    LumenGlyph(model.state == .revealed ? .eyeOff : .eye, size: LumenSecretValueMetrics.glyphSize)
                }
            }
            .buttonStyle(LumenSecretValueActionStyle(tint: nil))
            .focused($focus, equals: .toggle)
            .accessibilityFocused($accessibilityFocus, equals: .toggle)
            .accessibilityLabel(Text(verbatim: LumenSecretValueRules.toggleLabel(labels, label: label, expanded: expanded)))
            .accessibilityValue(expanded ? Text("Expanded") : Text("Collapsed"))
            .lumenPointerHelp(LumenSecretValueRules.toggleLabel(labels, label: label, expanded: expanded))
            #if os(iOS) || os(macOS) || os(visionOS)
            if copy, let secret {
                copyButton(secret)
            }
            #endif
        }
        .padding(.trailing, LumenSecretValueMetrics.actionInset)
    }

    #if os(iOS) || os(macOS) || os(visionOS)
    private func copyButton(_ secret: String) -> some View {
        let name = LumenSecretValueRules.copyLabel(labels, label: label)
        let glyph: LumenIconSource
        let tint: Color?
        let status: String
        switch model.copyFeedback.state {
        case .idle: glyph = .copy; tint = nil; status = ""
        case .copied: glyph = .check; tint = theme.statusText(theme.colors.success); status = labels.copied
        case .failed: glyph = .x; tint = theme.statusText(theme.colors.danger); status = labels.copyError
        }
        return Button {
            let copied = LumenPasteboard.write(secret, concealed: true)
            model.copied(copied)
            lumenAnnouncePolitely(copied ? labels.copied : labels.copyError)
        } label: {
            LumenGlyph(glyph, size: LumenSecretValueMetrics.glyphSize)
        }
        .buttonStyle(LumenSecretValueActionStyle(tint: tint))
        .focused($focus, equals: .copy)
        .accessibilityFocused($accessibilityFocus, equals: .copy)
        .accessibilityLabel(Text(verbatim: name))
        .accessibilityValue(Text(verbatim: status))
        .lumenPointerHelp(name)
    }
    #endif

    private var errorRow: some View {
        let message = Text(verbatim: labels.error)
            .lumenFont(size: 14, relativeTo: .subheadline)
            .foregroundStyle(theme.statusText(theme.colors.danger))
            .fixedSize(horizontal: false, vertical: true)
        let retry = LumenButton(.verbatim(labels.retry), intent: .outline, size: .sm, action: retryLoad)
        return ViewThatFits(in: .horizontal) {
            HStack(spacing: LumenSpacing.sm) { message; retry }
            VStack(alignment: .leading, spacing: LumenSpacing.sm) { message; retry }
        }
    }

    private func toggle() {
        if model.state == .hidden { reveal() } else { hide() }
    }

    private func reveal() {
        if model.reveal(hasValue: value != nil, canLoad: loadValue != nil) == .loading {
            lumenAnnouncePolitely(labels.loading)
        }
    }

    /// A manual hide is silent; the automatic one announces that the value is hidden.
    private func hide() {
        releaseCopyFocus()
        model.hide(cacheOnHide: cacheOnHide)
    }

    private func retryLoad() {
        focus = .toggle
        accessibilityFocus = .toggle
        reveal()
    }

    /// Forgets the value, any cached copy and any load in progress, as on disappearing or a new
    /// `label`.
    private func drop() {
        releaseCopyFocus()
        model.drop()
    }

    /// Focus on the copy action moves to the toggle as the copy action disappears.
    private func releaseCopyFocus() {
        if focus == .copy { focus = .toggle }
        if accessibilityFocus == .copy { accessibilityFocus = .toggle }
    }

    /// Hides a revealed or failed value as the scene goes inactive, leaving a load in progress to
    /// finish, and shows a value that arrived meanwhile once the scene is active again.
    private func sceneChanged(_ phase: ScenePhase) {
        let action = model.sceneChanged(active: phase == .active, hidesWhenInactive: hidesWhenInactive,
                                        cacheOnHide: cacheOnHide)
        if action == .hide { releaseCopyFocus() }
    }

    private func load() async {
        guard let request = model.loadRequest, let loadValue else { return }
        do {
            let next = try await loadValue()
            _ = model.finishLoad(next, request: request, taskCancelled: Task.isCancelled, cacheOnHide: cacheOnHide,
                                 hidesWhenInactive: hidesWhenInactive)
        } catch {
            // Only loads this view cancelled or superseded are dropped. A host's own cancellation or
            // timeout is a failure like any other. The error itself is never logged.
            guard model.failLoad(request: request, taskCancelled: Task.isCancelled) else { return }
            onLoadError?(error)
            lumenAnnounceAssertively(labels.error)
        }
    }

    /// Hides the value `autoHideAfter` seconds after this reveal and announces it.
    private func hideAfterDelay() async {
        guard model.state == .revealed, let seconds = LumenSecretValueRules.autoHide(autoHideAfter) else { return }
        let reveal = model.reveals
        try? await Task.sleep(nanoseconds: LumenTaskDelay.nanoseconds(seconds))
        guard !Task.isCancelled, model.autoHide(reveal: reveal, cacheOnHide: cacheOnHide) else { return }
        releaseCopyFocus()
        lumenAnnouncePolitely(labels.hidden)
    }

    /// Returns the copy action to Copy two seconds after the latest copy.
    private func resetCopyFeedback() async {
        let feedback = model.copyFeedback
        guard feedback.state != .idle else { return }
        try? await Task.sleep(nanoseconds: LumenTaskDelay.nanoseconds(LumenSecretValueRules.copyFeedbackDuration))
        guard !Task.isCancelled else { return }
        model.resetCopyFeedback(serial: feedback.serial)
    }
}

private enum LumenSecretValueControl: Hashable {
    case toggle
    case copy
}

/// Restarts the automatic hide on every reveal.
private struct LumenSecretValueTimer: Equatable {
    let reveal: Int
    let revealed: Bool
}

/// Web `.ui-secret-value` metrics.
enum LumenSecretValueMetrics {
    static let labelGap: CGFloat = 6
    /// `min-height: 2.5rem` for the display.
    static let displayHeight: CGFloat = 40
    /// `line-height: 1.4` on 14-point monospaced text.
    static let lineSpacing: CGFloat = 3
    /// `letter-spacing: 0.12em` on the mask.
    static let maskTracking: CGFloat = 0.12
    static let actionSize: CGFloat = 32
    static let actionGap: CGFloat = 2
    static let actionInset: CGFloat = 6
    static let glyphSize: CGFloat = 16

    /// With touch density an action's target reaches 44 points tall and stops halfway to the
    /// neighboring action. Pointer density keeps the visible 32-point action.
    static func hitInsets(density: LumenControlDensity) -> EdgeInsets {
        guard density == .regular else { return EdgeInsets() }
        let vertical = Swift.max((LumenQuietControlMetrics.hitTarget - actionSize) / 2, 0)
        let horizontal = actionGap / 2
        return EdgeInsets(top: vertical, leading: horizontal, bottom: vertical, trailing: horizontal)
    }
}

private struct LumenSecretValueSpinner: View {
    @Environment(\.lumenTheme) private var theme

    var body: some View {
        #if os(tvOS)
        ProgressView()
            .tint(theme.colors.inkMuted)
            .accessibilityHidden(true)
        #else
        ProgressView()
            .controlSize(.small)
            .tint(theme.colors.inkMuted)
            .frame(width: LumenSecretValueMetrics.glyphSize, height: LumenSecretValueMetrics.glyphSize)
            .accessibilityHidden(true)
        #endif
    }
}

/// The in-field actions: 32-point ghost icon buttons in ink muted that fill surface muted on hover
/// or press, with a 44-point touch target that stops halfway to the neighboring action.
private struct LumenSecretValueActionStyle: ButtonStyle {
    let tint: Color?

    func makeBody(configuration: Configuration) -> some View {
        LumenSecretValueActionBody(configuration: configuration, tint: tint)
    }
}

private struct LumenSecretValueActionBody: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let tint: Color?

    var body: some View {
        let highlighted = isEnabled && (hovering || configuration.isPressed)
        let shape = RoundedRectangle(cornerRadius: theme.buttonRadius, style: .continuous)
        configuration.label
            .foregroundStyle(tint ?? (highlighted ? theme.colors.ink : theme.colors.inkMuted))
            .frame(width: LumenSecretValueMetrics.actionSize, height: LumenSecretValueMetrics.actionSize)
            .background(shape.fill(highlighted ? theme.colors.surfaceMuted : .clear))
            .modifier(LumenHitOutset(insets: LumenSecretValueMetrics.hitInsets(density: density)))
            .opacity(isEnabled ? 1 : LumenControlMetrics.disabledOpacity)
            .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.fastDuration), value: highlighted)
            .lumenHover($hovering)
    }
}

// MARK: - List box

#if os(iOS) || os(macOS) || os(visionOS)
/// An always-visible inline option list with single or multiple selection.
///
/// Consecutive options with the same `section` group under one header, and repeated values keep
/// the first option. Single selection can't be cleared; multiple selection toggles. With a hardware
/// keyboard (iPadOS 17 and macOS 14 or later) the list is one focus stop: the arrow keys, Home and
/// End move the highlight, Space or Return selects it, and typing jumps to a matching label.
///
/// The list is as tall as its rows, Dynamic Type included, up to `maxHeight`; longer lists scroll
/// inside it.
public struct LumenListBox: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @Environment(\.colorSchemeContrast) private var contrast
    @State private var active: Int?
    @State private var query = ""
    @State private var lastKey = Date.distantPast
    /// The rows' measured height, nil until they are first laid out.
    @State private var contentHeight: CGFloat?
    @FocusState private var listFocused: Bool
    /// Set once `autoFocus` has started the highlight on a list that appeared interactive.
    @State private var autoFocused = false

    private let label: String
    private let selection: LumenListBoxSelection
    private let options: [LumenListBoxOption]
    private let showsLabel: Bool
    private let disabled: Bool
    private let loading: Bool
    private let required: Bool
    private let requiredLabel: String
    private let emptyMessage: String
    private let loadingMessage: String
    private let maxHeight: CGFloat
    private let autoFocus: Bool

    /// Single selection: pressing an option selects it.
    public init(_ label: String, selection: Binding<String?>, options: [LumenListBoxOption], showsLabel: Bool = true,
                disabled: Bool = false, loading: Bool = false, required: Bool = false,
                requiredLabel: String = "Required", emptyMessage: String = "No options available",
                loadingMessage: String = "Loading options", maxHeight: CGFloat = 288) {
        self.init(label, selection: .single(selection), options: options, showsLabel: showsLabel, disabled: disabled,
                  loading: loading, required: required, requiredLabel: requiredLabel, emptyMessage: emptyMessage,
                  loadingMessage: loadingMessage, maxHeight: maxHeight, autoFocus: false)
    }

    /// Single selection that can take focus on presentation. `autoFocus` applies only to a list that is
    /// interactive when it appears: a list that appears while loading or disabled leaves focus where it is.
    /// iOS 16 has no focus modifier for the list, so there `autoFocus` only starts the highlight.
    public init(_ label: String, selection: Binding<String?>, options: [LumenListBoxOption], showsLabel: Bool = true,
                disabled: Bool = false, loading: Bool = false, required: Bool = false,
                requiredLabel: String = "Required", emptyMessage: String = "No options available",
                loadingMessage: String = "Loading options", maxHeight: CGFloat = 288, autoFocus: Bool) {
        self.init(label, selection: .single(selection), options: options, showsLabel: showsLabel, disabled: disabled,
                  loading: loading, required: required, requiredLabel: requiredLabel, emptyMessage: emptyMessage,
                  loadingMessage: loadingMessage, maxHeight: maxHeight, autoFocus: autoFocus)
    }

    /// Multiple selection: pressing an option toggles it.
    public init(_ label: String, selection: Binding<Set<String>>, options: [LumenListBoxOption],
                showsLabel: Bool = true, disabled: Bool = false, loading: Bool = false, required: Bool = false,
                requiredLabel: String = "Required", emptyMessage: String = "No options available",
                loadingMessage: String = "Loading options", maxHeight: CGFloat = 288) {
        self.init(label, selection: .multiple(selection), options: options, showsLabel: showsLabel, disabled: disabled,
                  loading: loading, required: required, requiredLabel: requiredLabel, emptyMessage: emptyMessage,
                  loadingMessage: loadingMessage, maxHeight: maxHeight, autoFocus: false)
    }

    /// Multiple selection that can take focus on presentation. `autoFocus` applies only to a list that is
    /// interactive when it appears: a list that appears while loading or disabled leaves focus where it is.
    /// iOS 16 has no focus modifier for the list, so there `autoFocus` only starts the highlight.
    public init(_ label: String, selection: Binding<Set<String>>, options: [LumenListBoxOption],
                showsLabel: Bool = true, disabled: Bool = false, loading: Bool = false, required: Bool = false,
                requiredLabel: String = "Required", emptyMessage: String = "No options available",
                loadingMessage: String = "Loading options", maxHeight: CGFloat = 288, autoFocus: Bool) {
        self.init(label, selection: .multiple(selection), options: options, showsLabel: showsLabel, disabled: disabled,
                  loading: loading, required: required, requiredLabel: requiredLabel, emptyMessage: emptyMessage,
                  loadingMessage: loadingMessage, maxHeight: maxHeight, autoFocus: autoFocus)
    }

    private init(_ label: String, selection: LumenListBoxSelection, options: [LumenListBoxOption], showsLabel: Bool,
                 disabled: Bool, loading: Bool, required: Bool, requiredLabel: String, emptyMessage: String,
                 loadingMessage: String, maxHeight: CGFloat, autoFocus: Bool) {
        self.label = label
        self.selection = selection
        self.options = LumenListBoxRules.options(options)
        self.showsLabel = showsLabel
        self.disabled = disabled
        self.loading = loading
        self.required = required
        self.requiredLabel = requiredLabel
        self.emptyMessage = emptyMessage
        self.loadingMessage = loadingMessage
        self.maxHeight = maxHeight.isFinite && maxHeight > 0 ? maxHeight : LumenListBoxRules.defaultMaxHeight
        self.autoFocus = autoFocus
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenListBoxMetrics.labelGap) {
            if showsLabel {
                Text(verbatim: label)
                    .lumenFieldLabel()
                    .accessibilityHidden(true)
            }
            list
        }
        .disabled(disabled)
        .lumenOnValueChange(of: loading) { if $0 { lumenAnnouncePolitely(loadingMessage) } }
    }

    private var interactive: Bool { isEnabled && !disabled && !loading }

    private var list: some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
        let sections = LumenListBoxRules.sections(options)
        return ScrollViewReader { proxy in
            ScrollView {
                rows(sections)
                    .fixedSize(horizontal: false, vertical: true)
                    .background(GeometryReader { geometry in
                        Color.clear.preference(key: LumenListBoxHeightKey.self, value: geometry.size.height)
                    })
            }
            .frame(height: LumenListBoxRules.height(content: contentHeight, maxHeight: maxHeight))
            .scrollDisabled(!LumenListBoxRules.scrolls(content: contentHeight, maxHeight: maxHeight))
            .onPreferenceChange(LumenListBoxHeightKey.self) { contentHeight = $0 }
            .lumenOnValueChange(of: active) { index in
                guard let index else { return }
                proxy.scrollTo(LumenListBoxRowID(index: index))
            }
            .task {
                guard autoFocus, interactive,
                      let index = LumenListBoxRules.resolvedActive(options, active: nil, selection: selection.values)
                else { return }
                active = index
                autoFocused = true
                listFocused = true
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .clipShape(shape)
        .modifier(LumenSurfaceDepth(shape: shape, level: .sm, fill: theme.colors.surface,
                                    borderWidth: theme.appearance.borderWidth, edgeHeight: theme.surfaceRadius(.md)))
        .overlay {
            shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased),
                               lineWidth: theme.appearance.borderWidth)
                .allowsHitTesting(false)
        }
        .modifier(LumenListBoxKeyboard(focused: $listFocused, enabled: interactive && !options.isEmpty,
                                       radius: theme.surfaceRadius(.md), onKey: handle))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityHint(Text(verbatim: required ? requiredLabel : ""))
        .lumenBusy(loading)
    }

    private func rows(_ sections: [LumenListBoxSection]) -> some View {
        let selected = selection.values
        let showsHighlight = LumenListBoxRules.showsHighlight(focused: listFocused, autoFocused: autoFocused,
                                                              focusable: LumenListBoxKeyboard.focusable,
                                                              interactive: interactive)
        let highlighted = showsHighlight ? LumenListBoxRules.resolvedActive(options, active: active, selection: selected) : nil
        return VStack(alignment: .leading, spacing: 0) {
            if loading {
                LumenOptionStatusRow(text: loadingMessage, loading: true,
                                     horizontalPadding: LumenListBoxMetrics.horizontalPadding)
            } else if options.isEmpty {
                LumenOptionStatusRow(text: emptyMessage, horizontalPadding: LumenListBoxMetrics.horizontalPadding)
            } else {
                ForEach(sections.indices, id: \.self) { sectionIndex in
                    let section = sections[sectionIndex]
                    if let title = section.title {
                        LumenOptionSectionHeader(title: title, horizontalPadding: LumenListBoxMetrics.horizontalPadding)
                    }
                    ForEach(section.options.indices, id: \.self) { offset in
                        let index = section.start + offset
                        option(section.options[offset], index: index, selected: selected,
                               highlighted: highlighted == index)
                    }
                }
            }
        }
        .padding(LumenListBoxMetrics.inset)
    }

    private func option(_ option: LumenListBoxOption, index: Int, selected: Set<String>, highlighted: Bool) -> some View {
        let isSelected = selected.contains(option.value)
        let multiple = selection.multiple
        return Button {
            choose(index)
        } label: {
            VStack(alignment: .leading, spacing: 2) {
                Text(verbatim: option.label)
                if let description = option.description, !description.isEmpty {
                    Text(verbatim: description)
                        .lumenFont(size: 12, relativeTo: .caption)
                        .foregroundStyle(theme.colors.inkMuted)
                }
            }
        }
        .buttonStyle(LumenOptionButtonStyle(selected: isSelected, highlighted: highlighted,
                                            padding: LumenListBoxMetrics.optionPadding))
        .disabled(option.disabled)
        .modifier(LumenListBoxOptionFocus())
        .id(LumenListBoxRowID(index: index))
        .accessibilityValue(Text(multiple ? (isSelected ? "Checked" : "Not checked")
                                          : (isSelected ? "Selected" : "Not selected")))
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }

    private func choose(_ index: Int) {
        guard let value = LumenListBoxRules.choice(options, at: index, enabled: interactive) else { return }
        active = index
        selection.select(value)
    }

    private func handle(_ key: LumenListBoxKey) -> Bool {
        let current = LumenListBoxRules.resolvedActive(options, active: active, selection: selection.values)
        switch key {
        case .next: active = LumenListBoxRules.move(options, from: current, .next)
        case .previous: active = LumenListBoxRules.move(options, from: current, .previous)
        case .first: active = LumenListBoxRules.move(options, from: current, .first)
        case .last: active = LumenListBoxRules.move(options, from: current, .last)
        case .select:
            guard let current else { return false }
            choose(current)
        case let .character(typed):
            let now = Date()
            query = LumenListBoxRules.typeaheadQuery(query, lastKey: lastKey, now: now, typed: typed)
            lastKey = now
            guard let match = LumenListBoxRules.typeahead(options, query: query) else { return true }
            active = match
        }
        return true
    }
}

/// Selection as the host bound it: one optional value or a set.
private enum LumenListBoxSelection {
    case single(Binding<String?>)
    case multiple(Binding<Set<String>>)

    var multiple: Bool {
        if case .multiple = self { return true }
        return false
    }

    @MainActor var values: Set<String> {
        switch self {
        case let .single(binding): binding.wrappedValue.map { [$0] } ?? []
        case let .multiple(binding): binding.wrappedValue
        }
    }

    @MainActor func select(_ value: String) {
        switch self {
        case let .single(binding):
            if binding.wrappedValue != value { binding.wrappedValue = value }
        case let .multiple(binding):
            binding.wrappedValue = LumenListBoxRules.selecting(value, in: binding.wrappedValue, multiple: true)
        }
    }
}

private struct LumenListBoxRowID: Hashable {
    let index: Int
}

private struct LumenListBoxHeightKey: PreferenceKey {
    static let defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = Swift.max(value, nextValue()) }
}

/// Web `.ui-list-box` metrics.
enum LumenListBoxMetrics {
    static let labelGap: CGFloat = 6
    /// `padding: 0.25rem` around the rows.
    static let inset: CGFloat = LumenSpacing.xs
    /// `0.625rem` inline padding of options, headers and status rows.
    static let horizontalPadding: CGFloat = 10
    /// `padding: 0.5rem 0.625rem`.
    static let optionPadding = EdgeInsets(top: LumenSpacing.sm, leading: horizontalPadding, bottom: LumenSpacing.sm,
                                          trailing: horizontalPadding)
}

/// Options leave the keyboard focus order where the list itself takes focus.
private struct LumenListBoxOptionFocus: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 17, macOS 14, *) {
            content.focusable(false)
        } else {
            content
        }
    }
}

/// Makes the list one keyboard focus stop with a brand focus ring. It takes focus like a text field
/// (`interactions: .edit`), so the keys work without Full Keyboard Access or macOS keyboard
/// navigation. Key presses need iPadOS 17 or macOS 14; macOS 13 moves the highlight with the arrow
/// keys only.
private struct LumenListBoxKeyboard: ViewModifier {
    @Environment(\.lumenTheme) private var theme
    var focused: FocusState<Bool>.Binding
    let enabled: Bool
    let radius: CGFloat
    let onKey: (LumenListBoxKey) -> Bool

    /// Whether this platform can focus the list. iOS 16 has no focus modifier for it.
    static var focusable: Bool {
        if #available(iOS 17, macOS 14, *) { return true }
        #if os(macOS)
        return true
        #else
        return false
        #endif
    }

    @ViewBuilder
    func body(content: Content) -> some View {
        if #available(iOS 17, macOS 14, *) {
            content
                .focusable(enabled, interactions: .edit)
                .focused(focused)
                .focusEffectDisabled()
                .overlay { ring }
                .onKeyPress(phases: .down) { press in
                    guard focused.wrappedValue, enabled,
                          let key = LumenListBoxRules.key(press.key, characters: press.characters,
                                                          modifiers: press.modifiers) else { return .ignored }
                    return onKey(key) ? .handled : .ignored
                }
        } else {
            #if os(macOS)
            content
                .focusable(enabled)
                .focused(focused)
                .overlay { ring }
                .onMoveCommand { direction in
                    guard focused.wrappedValue else { return }
                    switch direction {
                    case .down: _ = onKey(.next)
                    case .up: _ = onKey(.previous)
                    default: break
                    }
                }
            #else
            content
            #endif
        }
    }

    @ViewBuilder
    private var ring: some View {
        if focused.wrappedValue && enabled {
            RoundedRectangle(cornerRadius: radius + 2, style: .continuous)
                .strokeBorder(theme.colors.brand, lineWidth: 2)
                .padding(-4)
                .allowsHitTesting(false)
        }
    }
}
#endif
