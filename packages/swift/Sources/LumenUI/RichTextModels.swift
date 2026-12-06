import Foundation

public enum LumenRichTextFormat: String, CaseIterable, Equatable, Sendable {
    case bold, italic, underline
}
public struct LumenRichTextSpan: Equatable, Sendable {
    public var start: Int
    public var end: Int
    public var format: LumenRichTextFormat
    public init(start: Int, end: Int, format: LumenRichTextFormat) {
        self.start = start; self.end = end; self.format = format
    }
}
public struct LumenRichTextDocument: Equatable, Sendable {
    public var text: String
    public var spans: [LumenRichTextSpan]
    public init(text: String = "", spans: [LumenRichTextSpan] = []) { self.text = text; self.spans = spans }
    public func toggling(_ format: LumenRichTextFormat, selection: NSRange) -> Self {
        let length = text.utf16.count
        let start = min(length, max(0, selection.location))
        let end = min(length, start + min(length - start, max(0, selection.length)))
        guard start < end else { return self }
        let runs = formattingRuns()
        let active = runs.allSatisfy { $0.end <= start || $0.start >= end || $0.contains(format) }
        var marks: [LumenRichTextSpan] = []
        func append(_ from: Int, _ to: Int, marked: Bool) {
            guard marked, from < to else { return }
            if let last = marks.last, last.end == from {
                marks[marks.count - 1].end = to
            } else {
                marks.append(.init(start: from, end: to, format: format))
            }
        }
        for run in runs {
            append(run.start, min(run.end, start), marked: run.contains(format))
            append(max(run.start, start), min(run.end, end), marked: !active)
            append(max(run.start, end), run.end, marked: run.contains(format))
        }
        return .init(text: text, spans: spans.filter { $0.format != format && validRichTextSpan($0, length: length) } + marks)
    }
    public func replacing(_ value: String) -> Self {
        let old = Array(text.utf16), new = Array(value.utf16)
        var start = 0
        while start < old.count && start < new.count && old[start] == new[start] { start += 1 }
        var oldEnd = old.count, newEnd = new.count
        while oldEnd > start && newEnd > start && old[oldEnd - 1] == new[newEnd - 1] { oldEnd -= 1; newEnd -= 1 }
        let delta = newEnd - oldEnd
        return .init(text: value, spans: spans.compactMap { span in
            guard validRichTextSpan(span, length: old.count) else { return nil }
            let from = span.start < start ? span.start : span.start >= oldEnd ? span.start + delta : start
            let to = span.end <= start ? span.end : span.end >= oldEnd ? span.end + delta : newEnd
            return to > from ? .init(start: from, end: to, format: span.format) : nil
        })
    }
}

/// A maximal UTF-16 range with one combination of the three supported inline formats.
/// Runs include unformatted text, so selection coverage can be decided without walking each code unit.
struct LumenRichTextRun: Equatable {
    let start: Int
    var end: Int
    let bold: Bool
    let italic: Bool
    let underline: Bool

    func contains(_ format: LumenRichTextFormat) -> Bool {
        switch format {
        case .bold: bold
        case .italic: italic
        case .underline: underline
        }
    }
}

private struct LumenRichTextBoundary {
    let offset: Int
    let format: LumenRichTextFormat
    let change: Int
}

private func validRichTextSpan(_ span: LumenRichTextSpan, length: Int) -> Bool {
    span.start >= 0 && span.end > span.start && span.end <= length
}

extension LumenRichTextDocument {
    /// Sort span boundaries once instead of scanning all spans for every UTF-16 code unit.
    /// Overlapping duplicates keep reference counts, so ending one mark cannot clear another.
    func formattingRuns() -> [LumenRichTextRun] {
        let length = text.utf16.count
        guard length > 0 else { return [] }
        let boundaries = spans.filter { validRichTextSpan($0, length: length) }.flatMap { span in
            [LumenRichTextBoundary(offset: span.start, format: span.format, change: 1),
             LumenRichTextBoundary(offset: span.end, format: span.format, change: -1)]
        }.sorted { $0.offset < $1.offset }
        var runs: [LumenRichTextRun] = []
        var bold = 0, italic = 0, underline = 0
        var offset = 0, index = 0
        func appendRun(endingAt end: Int) {
            guard offset < end else { return }
            if let last = runs.last, last.end == offset, last.bold == (bold > 0),
               last.italic == (italic > 0), last.underline == (underline > 0) {
                runs[runs.count - 1].end = end
            } else {
                runs.append(.init(start: offset, end: end, bold: bold > 0, italic: italic > 0, underline: underline > 0))
            }
        }
        while index < boundaries.count {
            let boundary = boundaries[index].offset
            appendRun(endingAt: boundary)
            while index < boundaries.count, boundaries[index].offset == boundary {
                let event = boundaries[index]
                switch event.format {
                case .bold: bold += event.change
                case .italic: italic += event.change
                case .underline: underline += event.change
                }
                index += 1
            }
            offset = boundary
        }
        appendRun(endingAt: length)
        return runs
    }

    func hasFormat(_ format: LumenRichTextFormat, selection: NSRange) -> Bool {
        let length = text.utf16.count
        guard selection.location >= 0, selection.length > 0, selection.location <= length,
              selection.length <= length - selection.location else { return false }
        let end = selection.location + selection.length
        return formattingRuns().allSatisfy {
            $0.end <= selection.location || $0.start >= end || $0.contains(format)
        }
    }
}
