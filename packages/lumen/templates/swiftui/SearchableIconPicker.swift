import LumenUI
import SwiftUI

/// A single-selection popover with a searchable name and a caller-supplied leading icon.
@available(macOS 14, *)
struct SearchableIconPicker<Option: Identifiable, Icon: View>: View {
  let label: String
  let prompt: String
  let placeholder: String
  @Binding var selection: Option.ID
  let options: [Option]
  let name: (Option) -> String
  var detail: (Option) -> String? = { _ in nil }
  @ViewBuilder let icon: (Option) -> Icon

  @Environment(\.lumenTheme) private var theme
  @State private var presented = false
  @State private var query = ""
  @State private var activeRow: Option.ID?
  @FocusState private var searchFocused: Bool
  @FocusState private var focusedRow: Option.ID?

  private func choose(_ option: Option) {
    selection = option.id
    presented = false
  }

  /// Moves the highlighted match while focus stays in the search field. Result buttons take focus
  /// only when macOS Keyboard navigation is on, so the arrow keys can't rely on moving focus.
  private func moveActiveRow(_ step: Int, in matches: [Option]) -> KeyPress.Result {
    guard !matches.isEmpty else { return .ignored }
    guard let index = matches.firstIndex(where: { $0.id == activeRow }) else {
      guard step > 0 else { return .ignored }
      highlight(matches[0])
      return .handled
    }
    // Up from the first match keeps it, so Return chooses the match VoiceOver announced last.
    highlight(matches[min(max(index + step, 0), matches.count - 1)])
    return .handled
  }

  /// Focus stays in the search field, so VoiceOver hears the match that Return now chooses.
  private func highlight(_ option: Option) {
    activeRow = option.id
    AccessibilityNotification.Announcement(name(option)).post()
  }

  var body: some View {
    let selected = options.first { $0.id == selection }
    Button {
      query = ""
      presented = true
    } label: {
      HStack(spacing: LumenSpacing.sm) {
        if let selected { icon(selected).accessibilityHidden(true) }
        Text(selected.map(name) ?? placeholder).lineLimit(1)
        Spacer(minLength: 0)
        Image(systemName: "chevron.up.chevron.down")
          .font(.caption2.weight(.semibold))
          .accessibilityHidden(true)
      }
    }
    .buttonStyle(LumenButtonStyle(intent: .secondary, size: .sm))
    .disabled(options.isEmpty)
    .accessibilityLabel(label)
    .accessibilityValue(selected.map(name) ?? placeholder)
    .popover(isPresented: $presented) { panel }
  }

  private var panel: some View {
    let term = query.trimmingCharacters(in: .whitespacesAndNewlines)
    let matches =
      term.isEmpty ? options : options.filter { name($0).localizedStandardContains(term) }
    return VStack(alignment: .leading, spacing: LumenSpacing.sm) {
      TextField(prompt, text: $query)
        .accessibilityLabel(prompt)
        .textFieldStyle(.roundedBorder)
        .focused($searchFocused)
        .onSubmit {
          if let option = matches.first(where: { $0.id == activeRow }) {
            choose(option)
          } else if let option = matches.first {
            // No match was highlighted or announced, so say which one Return chose.
            AccessibilityNotification.Announcement(name(option)).post()
            choose(option)
          }
        }
        .onKeyPress(.downArrow) { moveActiveRow(1, in: matches) }
        .onKeyPress(.upArrow) { moveActiveRow(-1, in: matches) }
        .onChange(of: query) { activeRow = nil }
      if matches.isEmpty {
        Text("No matches").foregroundStyle(.secondary)
      } else {
        ScrollViewReader { proxy in
          ScrollView {
            VStack(spacing: LumenSpacing.xs) {
              ForEach(matches) { option in
                Button {
                  choose(option)
                } label: {
                  HStack {
                    icon(option).accessibilityHidden(true)
                    VStack(alignment: .leading, spacing: 2) {
                      Text(name(option)).lineLimit(1)
                      if let detail = detail(option) {
                        Text(detail).font(.caption).foregroundStyle(.secondary)
                      }
                    }
                    Spacer()
                    if option.id == selection {
                      Image(systemName: "checkmark").accessibilityHidden(true)
                    }
                  }
                  .contentShape(Rectangle())
                }
                .buttonStyle(LumenButtonStyle(intent: .quiet, size: .sm))
                .background(
                  RoundedRectangle(cornerRadius: LumenRadius.sm)
                    .fill(option.id == activeRow ? theme.colors.brandSoft : .clear)
                )
                .accessibilityAddTraits(option.id == selection ? .isSelected : [])
                .focused($focusedRow, equals: option.id)
                .onKeyPress(.return) {
                  choose(option)
                  return .handled
                }
                .onMoveCommand { direction in
                  guard
                    let index = matches.firstIndex(where: { $0.id == option.id }
                    )
                  else { return }
                  switch direction {
                  case .up where index == 0: searchFocused = true
                  case .up: focusedRow = matches[index - 1].id
                  case .down where index + 1 < matches.count:
                    focusedRow = matches[index + 1].id
                  default: break
                  }
                }
              }
            }
          }
          .onChange(of: focusedRow) { _, id in
            // A row focused with Tab or the arrow keys carries the highlight, so only one row shows it.
            if let id { activeRow = id }
          }
          .onChange(of: activeRow) { _, id in
            if let id { proxy.scrollTo(id) }
          }
          .onChange(of: query) {
            if let first = matches.first { proxy.scrollTo(first.id, anchor: .top) }
          }
        }
        .frame(maxHeight: 270)
        .fixedSize(horizontal: false, vertical: true)
      }
    }
    .padding(LumenSpacing.md)
    .frame(width: 300)
    .onAppear { searchFocused = true }
    .onExitCommand { presented = false }
  }
}
