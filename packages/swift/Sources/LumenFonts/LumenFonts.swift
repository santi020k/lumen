import CoreText
import Foundation
import LumenUI
import os

/// The OFL theme faces Lumen presets name: Inter, Geist, Manrope, Montserrat and Bricolage
/// Grotesque. LumenUI draws text in the system font until these are registered.
public enum LumenFonts {
    private static let registered = OSAllocatedUnfairLock<Set<String>?>(initialState: nil)

    /// Register the bundled faces with Core Text for this process and let Lumen themes use them.
    ///
    /// Call it once at launch, before the first theme is built: a theme resolves its fonts when it
    /// is created. Later calls return the same families without registering again.
    /// - Returns: The families themes can now use.
    @discardableResult
    public static func register() -> Set<String> {
        registered.withLock { families in
            if let families { return families }
            var enabled = Set<String>()
            for url in fontURLs() {
                var error: Unmanaged<CFError>?
                // A face that is already registered, by an earlier process-wide call or by the app,
                // reports an error here but still resolves when its family is enabled below.
                if !CTFontManagerRegisterFontsForURL(url as CFURL, .process, &error) {
                    _ = error?.takeRetainedValue()
                }
                for family in familyNames(at: url) where LumenFontRegistry.enable(family: family) {
                    enabled.insert(family)
                }
            }
            families = enabled
            return enabled
        }
    }

    /// The bundled TrueType files. SwiftPM may keep or flatten the `Fonts` folder when it processes
    /// resources, so both places are searched.
    static func fontURLs() -> [URL] {
        let urls = (Bundle.module.urls(forResourcesWithExtension: "ttf", subdirectory: nil) ?? [])
            + (Bundle.module.urls(forResourcesWithExtension: "ttf", subdirectory: "Fonts") ?? [])
        var seen = Set<String>()
        return urls.filter { seen.insert($0.lastPathComponent).inserted }
            .sorted { $0.lastPathComponent < $1.lastPathComponent }
    }

    /// The family names a font file declares, read from the file rather than its name.
    static func familyNames(at url: URL) -> Set<String> {
        guard let descriptors = CTFontManagerCreateFontDescriptorsFromURL(url as CFURL) as? [CTFontDescriptor] else {
            return []
        }
        return Set(descriptors.compactMap {
            CTFontDescriptorCopyAttribute($0, kCTFontFamilyNameAttribute) as? String
        })
    }
}
