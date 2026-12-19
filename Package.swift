// swift-tools-version: 6.0
import PackageDescription

// LumenUI and LumenWidgetUI carry no resources. Icons, phone fields and theme fonts are separate
// products, so an app bundles only the resources it links.
let package = Package(
    name: "LumenUI",
    platforms: [
        .iOS(.v16),
        .macOS(.v13),
        .tvOS(.v16),
        .visionOS(.v1),
        .watchOS(.v9)
    ],
    products: [
        .library(name: "LumenUI", targets: ["LumenUI"]),
        .library(name: "LumenIcons", targets: ["LumenIcons"]),
        .library(name: "LumenPhone", targets: ["LumenPhone"]),
        .library(name: "LumenFonts", targets: ["LumenFonts"]),
        .library(name: "LumenWidgetUI", targets: ["LumenWidgetUI"])
    ],
    targets: [
        .target(
            name: "LumenTokens",
            path: "packages/swift/Sources/LumenTokens"
        ),
        .target(
            name: "LumenUI",
            dependencies: ["LumenTokens"],
            path: "packages/swift/Sources/LumenUI"
        ),
        .target(
            name: "LumenIcons",
            dependencies: ["LumenUI"],
            path: "packages/swift/Sources/LumenIcons",
            resources: [
                .process("Resources")
            ]
        ),
        .target(
            name: "LumenPhone",
            dependencies: ["LumenUI"],
            path: "packages/swift/Sources/LumenPhone",
            resources: [
                .process("Resources")
            ]
        ),
        .target(
            name: "LumenFonts",
            dependencies: ["LumenUI"],
            path: "packages/swift/Sources/LumenFonts",
            resources: [
                .process("Resources")
            ]
        ),
        .target(
            name: "LumenWidgetUI",
            dependencies: ["LumenTokens"],
            path: "packages/swift-widget/Sources/LumenWidgetUI"
        ),
        .testTarget(
            name: "LumenUITests",
            dependencies: ["LumenUI"],
            path: "packages/swift/Tests/LumenUITests"
        ),
        .testTarget(
            name: "LumenIconsTests",
            dependencies: ["LumenIcons", "LumenUI"],
            path: "packages/swift/Tests/LumenIconsTests"
        ),
        .testTarget(
            name: "LumenPhoneTests",
            dependencies: ["LumenPhone", "LumenUI"],
            path: "packages/swift/Tests/LumenPhoneTests"
        ),
        .testTarget(
            name: "LumenFontsTests",
            dependencies: ["LumenFonts", "LumenUI"],
            path: "packages/swift/Tests/LumenFontsTests"
        ),
        .testTarget(
            name: "LumenWidgetUITests",
            dependencies: ["LumenWidgetUI"],
            path: "packages/swift-widget/Tests/LumenWidgetUITests"
        )
    ]
)
