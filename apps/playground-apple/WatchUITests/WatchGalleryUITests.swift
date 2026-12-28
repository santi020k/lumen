// cspell:words BEGINSWITH
import XCTest

/// Launches the app once before the other watch UI tests.
///
/// On the watchOS 27 simulator, the first app launch in each test session waits minutes for the
/// system to settle after xcodebuild installs the app, and then times out; later launches in the
/// same session start normally. XCTest runs test classes in name order, so this class runs first.
/// Only a timeout during the first launch is expected. The second launch must succeed.
final class WatchAppLaunchTests: XCTestCase {
    @MainActor
    func testAppLaunchesAfterInstallation() {
        let app = XCUIApplication()
        let options = XCTExpectedFailure.Options()
        options.isStrict = false
        options.issueMatcher = { issue in
            issue.compactDescription.contains("Failed to launch")
                && issue.compactDescription.contains("Timed out while launching application via Xcode.")
        }
        XCTExpectFailure("The first launch after installation can time out on the watchOS simulator.", options: options) {
            app.launch()
        }
        app.launch()
        XCTAssertEqual(app.state, .runningForeground)
        app.terminate()
    }
}

final class WatchGalleryUITests: XCTestCase {
    @MainActor
    func testCatalogOpensAnActionThatCountsTapsAndHonorsLoadingAndDisabledState() {
        let app = XCUIApplication()
        app.launch()
        open("Action", in: app)
        let action = app.buttons["watch-action-example"]
        reveal(action, in: app)
        action.tap()
        action.tap()
        XCTAssertTrue(app.staticTexts["Activated 2 times"].exists)

        let loading = app.switches["Loading"]
        reveal(loading, in: app)
        loading.tap()
        XCTAssertFalse(action.isEnabled)
        XCTAssertEqual(action.value as? String, "Loading")
        loading.tap()
        XCTAssertTrue(action.isEnabled)

        let disabled = app.switches["Disabled"]
        reveal(disabled, in: app)
        disabled.tap()
        XCTAssertFalse(action.isEnabled)
        XCTAssertTrue(app.staticTexts["Activated 2 times"].exists)
    }

    @MainActor
    func testFocusSessionRequiresStartCanPauseAndCompletesAtItsGoal() {
        let app = XCUIApplication()
        app.launch()
        open("Focus session", in: app)
        let advance = app.buttons["watch-session-advance"]
        reveal(advance, in: app)
        XCTAssertFalse(advance.isEnabled)

        let start = app.buttons["Start session"]
        reveal(start, in: app)
        start.tap()
        XCTAssertTrue(app.buttons["Pause session"].exists)
        reveal(advance, in: app)
        XCTAssertTrue(advance.isEnabled)
        advance.tap()

        let pause = app.buttons["Pause session"]
        reveal(pause, in: app)
        pause.tap()
        XCTAssertFalse(advance.isEnabled)
        let resume = app.buttons["Resume session"]
        reveal(resume, in: app)
        resume.tap()
        reveal(advance, in: app)
        for _ in 0..<3 { advance.tap() }
        XCTAssertFalse(advance.isEnabled)
        let complete = app.buttons["Session complete"]
        XCTAssertTrue(complete.exists)
        XCTAssertFalse(complete.isEnabled)

        let reset = app.buttons["watch-session-reset"]
        reveal(reset, in: app)
        reset.tap()
        XCTAssertFalse(advance.isEnabled)
        XCTAssertFalse(reset.isEnabled)
        XCTAssertTrue(app.buttons["Start session"].exists)
    }

    @MainActor
    func testProgressStopsAtSixtyAndCanReset() {
        let app = XCUIApplication()
        app.launch()
        open("Progress", in: app)
        let advance = app.buttons["Advance 6 minutes"]
        reveal(advance, in: app)
        for _ in 0..<3 { advance.tap() }
        XCTAssertFalse(advance.isEnabled)
        XCTAssertTrue(app.staticTexts["60"].exists)
        let reset = app.buttons["Reset value"]
        reveal(reset, in: app)
        reset.tap()
        XCTAssertTrue(advance.isEnabled)
        XCTAssertTrue(app.staticTexts["0"].exists)
    }

    @MainActor
    func testMetricValueChangesAndResets() {
        let app = XCUIApplication()
        app.launch()
        open("Metric", in: app)
        let advance = app.buttons["Advance 6 minutes"]
        reveal(advance, in: app)
        advance.tap()
        XCTAssertTrue(accessibleText(containing: "48:08", in: app).exists)
        let reset = app.buttons["Reset value"]
        reveal(reset, in: app)
        reset.tap()
        XCTAssertTrue(accessibleText(containing: "0:08", in: app).exists)
    }

    @MainActor
    func testStatusCanRecoverAndListRowCanDisplayALongLabel() {
        let app = XCUIApplication()
        app.launch()
        open("Status", in: app)
        XCTAssertTrue(accessibleText(containing: "Phone unavailable", in: app).exists)
        let connected = app.switches["Phone connected"]
        reveal(connected, in: app)
        connected.tap()
        XCTAssertFalse(accessibleText(containing: "Phone unavailable", in: app).exists)
        connected.tap()
        XCTAssertTrue(accessibleText(containing: "Phone unavailable", in: app).exists)

        app.terminate()
        app.launch()
        open("List row", in: app)
        let longLabel = app.switches["Long label"]
        reveal(longLabel, in: app)
        longLabel.tap()
        XCTAssertTrue(app.staticTexts["Morning walk through the neighborhood"].exists)
    }

    @MainActor
    func testWatchToggleRowRespondsAcrossItsLabelAndSwitch() {
        let app = XCUIApplication()
        app.launchArguments = ["--component", "Wearable toggle", "--controls-only"]
        app.launch()
        let toggle = app.switches["wearable-toggle"]
        XCTAssertTrue(toggle.waitForExistence(timeout: 5))
        // Outside a List the native watch switch responds only on its track. Touch users, and
        // VoiceOver activation that presses inside the focused frame, expect the whole row to respond.
        toggle.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        XCTAssertTrue(app.staticTexts["Reminders off"].waitForExistence(timeout: 5))
        toggle.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.8)).tap()
        XCTAssertTrue(app.staticTexts["Reminders on"].waitForExistence(timeout: 5))
        // The native track keeps working, and each touch flips the value exactly once.
        let track = toggle.switches.firstMatch
        XCTAssertTrue(track.exists)
        track.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        XCTAssertTrue(app.staticTexts["Reminders off"].waitForExistence(timeout: 5))
    }

    @MainActor
    func testDisabledWatchToggleRowIgnoresTouchesOnItsLabel() {
        let app = XCUIApplication()
        app.launchArguments = ["--component", "Wearable toggle", "--controls-only", "--disabled"]
        app.launch()
        let toggle = app.switches["wearable-toggle"]
        XCTAssertTrue(toggle.waitForExistence(timeout: 5))
        XCTAssertFalse(toggle.isEnabled)
        toggle.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        XCTAssertFalse(app.staticTexts["Reminders off"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.staticTexts["Reminders on"].exists)
    }

    @MainActor
    func testCaptureArgumentsOpenEveryFixtureWithoutInteractiveControls() {
        let app = XCUIApplication()
        for title in ["Action", "Progress", "Status", "Metric", "List row"] {
            app.launchArguments = ["--component", "Wearable \(title.lowercased())"]
            app.launch()
            XCTAssertTrue(app.staticTexts[title].waitForExistence(timeout: 5))
            XCTAssertFalse(app.switches["Loading"].exists)
            XCTAssertFalse(app.switches["Phone connected"].exists)
            XCTAssertFalse(app.switches["Long label"].exists)
            XCTAssertFalse(app.buttons["Advance 6 minutes"].exists)
            app.terminate()
        }
    }

    @MainActor
    func testThemeArgumentSelectsTheNamedAppearance() {
        let app = XCUIApplication()
        app.launchArguments = ["--theme", "paper"]
        app.launch()
        XCTAssertTrue(app.buttons["Focus session"].waitForExistence(timeout: 5))
        let appearance = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Appearance")).firstMatch
        reveal(appearance, in: app)
        XCTAssertTrue(appearance.label.contains("Paper"), "Expected the Paper theme, got \(appearance.label)")
    }

    @MainActor
    func testGlanceReadsAsOneSampleSummaryAboveTheCatalog() {
        let app = XCUIApplication()
        app.launch()
        let glance = app.descendants(matching: .any)["watch-glance"].firstMatch
        XCTAssertTrue(glance.waitForExistence(timeout: 5))
        XCTAssertTrue(glance.label.contains("sample data"), "The glance must say its figures are samples: \(glance.label)")
        XCTAssertTrue(glance.label.contains("35 of 60 minutes"))
        let session = app.buttons["Focus session"]
        XCTAssertTrue(session.exists)
        XCTAssertLessThan(glance.frame.minY, session.frame.minY)
    }

    @MainActor
    private func open(_ title: String, in app: XCUIApplication) {
        XCTAssertTrue(app.buttons["Focus session"].waitForExistence(timeout: 5))
        let entry = app.buttons[title]
        reveal(entry, in: app)
        entry.tap()
    }

    /// On watchOS 27 `swipeUp()` and `swipeDown()` fling a short scroll view from one end to the
    /// other, so rows in the middle never come into view. Drag the element toward the middle of the
    /// visible content and hold before lifting, which leaves no momentum to carry the content past it.
    ///
    /// `isHittable` alone is not enough: an element pulled back toward the top of a scroll view can
    /// report hittable while it still sits under the navigation title, and a tap sent while the
    /// content is still bouncing back from an edge only stops the scroll. Wait for the frame to
    /// settle and require the whole element below the navigation bar before tapping.
    @MainActor
    private func reveal(_ element: XCUIElement, in app: XCUIApplication) {
        XCTAssertTrue(element.waitForExistence(timeout: 5))
        let windowElement = app.windows.firstMatch
        let window = windowElement.frame
        var top = window.minY + window.height * 0.15
        let back = app.buttons["BackButton"]
        if back.exists { top = max(top, back.frame.maxY + 4) }
        let visible = CGRect(x: window.minX, y: top, width: window.width, height: window.maxY - top)

        var frame = settledFrame(of: element)
        for _ in 0..<12 {
            let fits = frame.height <= visible.height
                ? frame.minY >= visible.minY && frame.maxY <= visible.maxY
                : abs(frame.midY - visible.midY) < 8
            if fits { break }
            // Positive moves the content down. Aim for the middle so a short overshoot still fits.
            let offset = visible.midY - frame.midY
            let distance = min(max(abs(offset), 24), window.height * 0.6)
            let direction: CGFloat = offset > 0 ? 1 : -1
            let startY = window.height / 2 - direction * distance / 2
            let origin = windowElement.coordinate(withNormalizedOffset: .zero)
            let start = origin.withOffset(CGVector(dx: window.width / 2, dy: startY))
            let end = origin.withOffset(CGVector(dx: window.width / 2, dy: startY + direction * distance))
            start.press(forDuration: 0.05, thenDragTo: end, withVelocity: .slow, thenHoldForDuration: 0.2)
            let moved = settledFrame(of: element)
            // The content is already at its edge; the element is as visible as the layout allows.
            if moved == frame { break }
            frame = moved
        }
        XCTAssertTrue(element.isHittable, "\(element) at \(frame) is not hittable in \(visible)")
    }

    /// Reads the element frame until two reads a quarter second apart agree, so an edge bounce or
    /// scroll animation has finished before the caller measures or taps.
    @MainActor
    private func settledFrame(of element: XCUIElement) -> CGRect {
        var frame = element.frame
        for _ in 0..<8 {
            Thread.sleep(forTimeInterval: 0.25)
            let next = element.frame
            if next == frame { return next }
            frame = next
        }
        return frame
    }

    @MainActor
    private func accessibleText(containing text: String, in app: XCUIApplication) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
    }
}
