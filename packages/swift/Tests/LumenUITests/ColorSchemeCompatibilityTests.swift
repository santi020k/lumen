import LumenUI
import Testing

// Swift's API digester reports the old synthesized members as removed. Exercise the
// public RawRepresentable defaults from a consumer without @testable access.
@Test func colorSchemeHashingSurvivesRawValueRoundTrips() throws {
    func digest(_ scheme: LumenColorScheme) -> Int {
        var hasher = Hasher()
        scheme.hash(into: &hasher)
        return hasher.finalize()
    }

    let schemes: Set<LumenColorScheme> = [.system, .light, .dark]
    for scheme in schemes {
        let restored = try #require(LumenColorScheme(rawValue: scheme.rawValue))
        #expect(schemes.contains(restored))
        #expect(restored.hashValue == scheme.hashValue)
        #expect(digest(restored) == digest(scheme))
    }
}
