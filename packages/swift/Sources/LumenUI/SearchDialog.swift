#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// Only the active request may publish results. A retry with the same query gets its own identity.
struct LumenSearchRequest: Equatable, Sendable {
    enum Outcome: Equatable, Sendable {
        case results([LumenCommandItem])
        case failure
    }

    let query: String
    let attempt: Int

    init(query: String, attempt: Int) {
        self.query = query.trimmingCharacters(in: .whitespacesAndNewlines)
        self.attempt = attempt
    }

    func load(using search: @Sendable (String) async throws -> [LumenCommandItem]) async -> Outcome? {
        guard !query.isEmpty, !Task.isCancelled else { return nil }
        do {
            let items = try await search(query)
            guard !Task.isCancelled else { return nil }
            let group = LumenCommandGroup(id: "results", label: "", items: items)
            return isLumenCommandGroupsValid([group]) ? .results(items) : .failure
        } catch {
            return Task.isCancelled ? nil : .failure
        }
    }
}

/// Present inside a sheet. The application owns the query, provider and destination.
public struct LumenSearchDialog: View {
    @Environment(\.dismiss) private var dismiss
    @Binding private var query: String
    @State private var attempt = 0
    @State private var response: (request: LumenSearchRequest, outcome: LumenSearchRequest.Outcome)?

    private let title: LumenTextContent
    private let prompt: LumenTextContent
    private let closeLabel: LumenTextContent
    private let emptyLabel: LumenTextContent
    private let failureLabel: LumenTextContent
    private let retryLabel: LumenTextContent
    private let loadingLabel: LumenTextContent
    private let search: @Sendable (String) async throws -> [LumenCommandItem]
    private let onSelect: (LumenCommandItem) -> Void

    public init(
        _ title: LumenTextContent,
        query: Binding<String>,
        prompt: LumenTextContent = .localizedKey("Search"),
        closeLabel: LumenTextContent = .localizedKey("Close"),
        emptyLabel: LumenTextContent = .localizedKey("No results"),
        failureLabel: LumenTextContent = .localizedKey("Search failed"),
        retryLabel: LumenTextContent = .localizedKey("Retry"),
        loadingLabel: LumenTextContent = .localizedKey("Loading"),
        search: @escaping @Sendable (String) async throws -> [LumenCommandItem],
        onSelect: @escaping (LumenCommandItem) -> Void
    ) {
        self.title = title
        _query = query
        self.prompt = prompt
        self.closeLabel = closeLabel
        self.emptyLabel = emptyLabel
        self.failureLabel = failureLabel
        self.retryLabel = retryLabel
        self.loadingLabel = loadingLabel
        self.search = search
        self.onSelect = onSelect
    }

    public var body: some View {
        let request = LumenSearchRequest(query: query, attempt: attempt)
        NavigationStack {
            List {
                if request.query.isEmpty {
                    LumenText(prompt, tone: .muted)
                } else if let response, response.request == request {
                    results(response.outcome)
                } else {
                    LumenSpinner(loadingLabel)
                }
            }
            .navigationTitle(title.text)
            .searchable(text: $query, prompt: prompt.text)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .cancel, action: { dismiss() }) { closeLabel.text }
                }
            }
        }
        .task(id: request) {
            response = nil
            guard let outcome = await request.load(using: search), !Task.isCancelled else { return }
            response = (request, outcome)
        }
    }

    @ViewBuilder private func results(_ outcome: LumenSearchRequest.Outcome) -> some View {
        switch outcome {
        case .failure:
            LumenText(failureLabel, tone: .danger)
            LumenButton(retryLabel, intent: .secondary) { attempt &+= 1 }
        case .results(let items):
            if items.isEmpty { LumenText(emptyLabel, tone: .muted) }
            ForEach(items) { item in
                Button {
                    dismiss()
                    onSelect(item)
                } label: {
                    VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                        LumenText(.verbatim(item.label.isEmpty ? item.id : item.label), variant: .label)
                        if let detail = item.detail { LumenText(.verbatim(detail), variant: .caption, tone: .muted) }
                    }
                    .frame(maxWidth: .infinity, minHeight: LumenQuietControlMetrics.hitTarget, alignment: .leading)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .disabled(item.disabled)
            }
        }
    }
}
#endif
