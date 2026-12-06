import Foundation
import XCTest
@testable import LumenUI

final class RichTextTests: XCTestCase {
    func testToggleSelectedFormatPreservesOtherMarks() {
        let original = LumenRichTextDocument(text: "hello", spans: [.init(start: 0, end: 5, format: .italic)])
        let bold = original.toggling(.bold, selection: NSRange(location: 1, length: 3))
        XCTAssertEqual(bold.spans.count, 2)
        let split = bold.toggling(.bold, selection: NSRange(location: 2, length: 1))
        XCTAssertEqual(split.spans.filter { $0.format == .bold }, [
            .init(start: 1, end: 2, format: .bold), .init(start: 3, end: 4, format: .bold)
        ])
        XCTAssertEqual(original.spans.count, 1)
    }
    func testReplacementRejectsMalformedSpanOffsets() {
        let original = LumenRichTextDocument(text: "a", spans: [
            .init(start: Int.max, end: Int.max, format: .bold),
            .init(start: Int.min, end: 1, format: .italic),
            .init(start: 0, end: Int.max, format: .underline),
            .init(start: 1, end: 0, format: .bold),
            .init(start: 0, end: 1, format: .italic)
        ])
        XCTAssertEqual(original.replacing("ab").spans, [.init(start: 0, end: 1, format: .italic)])
        XCTAssertEqual(original.replacing("").spans, [])
        XCTAssertEqual(original.spans.count, 5)
    }

    func testEmojiReplacementAndEmptySelection() {
        let original = LumenRichTextDocument(text: "ab😀cd", spans: [.init(start: 2, end: 4, format: .bold)])
        XCTAssertEqual(original.replacing("abcd").spans, [])
        XCTAssertEqual(original.replacing("xab😀cd").spans, [.init(start: 3, end: 5, format: .bold)])
        XCTAssertEqual(original.toggling(.italic, selection: NSRange(location: 0, length: 0)), original)
    }

    func testFormattingRunsCombineOverlappingAndAdjacentMarks() {
        let document = LumenRichTextDocument(text: "0123456789", spans: [
            .init(start: 0, end: 4, format: .bold),
            .init(start: 2, end: 6, format: .bold),
            .init(start: 6, end: 8, format: .bold),
            .init(start: 3, end: 7, format: .italic),
            .init(start: 5, end: 9, format: .underline)
        ])
        XCTAssertEqual(document.formattingRuns(), [
            .init(start: 0, end: 3, bold: true, italic: false, underline: false),
            .init(start: 3, end: 5, bold: true, italic: true, underline: false),
            .init(start: 5, end: 7, bold: true, italic: true, underline: true),
            .init(start: 7, end: 8, bold: true, italic: false, underline: true),
            .init(start: 8, end: 9, bold: false, italic: false, underline: true),
            .init(start: 9, end: 10, bold: false, italic: false, underline: false)
        ])
        XCTAssertTrue(document.hasFormat(.bold, selection: NSRange(location: 0, length: 8)))
        XCTAssertFalse(document.hasFormat(.bold, selection: NSRange(location: 0, length: 9)))
        XCTAssertTrue(document.hasFormat(.italic, selection: NSRange(location: 3, length: 4)))
        XCTAssertFalse(document.hasFormat(.italic, selection: NSRange(location: 3, length: 0)))
        XCTAssertFalse(document.hasFormat(.bold, selection: NSRange(location: Int.max, length: Int.max)))
    }

    func testMalformedSpansCannotInfluenceRenderingOrToggleCoverage() {
        let document = LumenRichTextDocument(text: "abc", spans: [
            .init(start: Int.min, end: 3, format: .bold),
            .init(start: 0, end: Int.max, format: .bold),
            .init(start: 2, end: 1, format: .italic),
            .init(start: 2, end: 2, format: .italic),
            .init(start: 3, end: 4, format: .underline)
        ])
        XCTAssertEqual(document.formattingRuns(), [
            .init(start: 0, end: 3, bold: false, italic: false, underline: false)
        ])
        XCTAssertFalse(document.hasFormat(.bold, selection: NSRange(location: 0, length: 3)))
        XCTAssertEqual(document.toggling(.bold, selection: NSRange(location: 0, length: 3)).spans,
                       [.init(start: 0, end: 3, format: .bold)])
        XCTAssertEqual(LumenRichTextDocument().formattingRuns(), [])
    }

    func testTogglingBridgesGapsAndPreservesUnselectedFormats() {
        let document = LumenRichTextDocument(text: "0123456789", spans: [
            .init(start: 0, end: 2, format: .bold),
            .init(start: 7, end: 10, format: .bold),
            .init(start: 2, end: 9, format: .italic)
        ])
        let filled = document.toggling(.bold, selection: NSRange(location: 1, length: 8))
        XCTAssertEqual(filled.spans, [
            .init(start: 2, end: 9, format: .italic),
            .init(start: 0, end: 10, format: .bold)
        ])
        XCTAssertEqual(filled.toggling(.bold, selection: NSRange(location: 1, length: 8)).spans, [
            .init(start: 2, end: 9, format: .italic),
            .init(start: 0, end: 1, format: .bold),
            .init(start: 9, end: 10, format: .bold)
        ])
        XCTAssertFalse(document.hasFormat(.bold, selection: NSRange(location: 1, length: 8)))
    }

    func testLongDocumentsWithRepeatedSpansKeepCompactEquivalentFormatting() {
        let length = 250_000
        var spans = Array(repeating: LumenRichTextSpan(start: 0, end: length, format: .bold), count: 1_000)
        spans.append(.init(start: 1, end: length - 1, format: .italic))
        let document = LumenRichTextDocument(text: String(repeating: "x", count: length), spans: spans)
        XCTAssertEqual(document.formattingRuns(), [
            .init(start: 0, end: 1, bold: true, italic: false, underline: false),
            .init(start: 1, end: length - 1, bold: true, italic: true, underline: false),
            .init(start: length - 1, end: length, bold: true, italic: false, underline: false)
        ])
        XCTAssertTrue(document.hasFormat(.bold, selection: NSRange(location: 0, length: length)))
        XCTAssertEqual(document.toggling(.bold, selection: NSRange(location: 0, length: length)).spans,
                       [.init(start: 1, end: length - 1, format: .italic)])
        XCTAssertEqual(document.spans.count, 1_001)
    }
}
