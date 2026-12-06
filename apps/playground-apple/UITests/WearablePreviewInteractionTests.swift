import XCTest

final class WearablePreviewInteractionTests: XCTestCase {
    @MainActor
    func testSectionsRetainAppSearchAndWearableToggleState() {
        let app = launch(section: "app-ui")
        let search = app.textFields["Search components"]
        XCTAssertTrue(search.waitForExistence(timeout: 5))
        search.tap()
        search.typeText("Gauge")
        app.buttons["Wearables"].tap()
        open("toggle", app: app)
        let reminders = app.switches["Session reminders"]
        reveal(reminders, app: app)
        reminders.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.5)).tap()
        XCTAssertEqual(reminders.value as? String, "0")

        reveal(app.buttons["App UI"], app: app, upwards: true)
        app.buttons["App UI"].tap()
        XCTAssertEqual(search.value as? String, "Gauge")
        XCTAssertTrue(app.buttons["component-entry-gauge"].exists)
        app.buttons["Wearables"].tap()
        XCTAssertEqual(reminders.value as? String, "0")
        XCTAssertTrue(app.staticTexts["Reminders disabled"].exists)
    }

    @MainActor
    func testWearableSearchHandlesCaseWhitespaceAndEmptyResults() {
        let app = launch()
        let search = app.textFields["Search wearable previews"]
        XCTAssertTrue(search.waitForExistence(timeout: 5))
        search.tap()
        search.typeText("  TOGGLE  ")
        XCTAssertTrue(app.buttons["wearable-entry-toggle"].exists)
        XCTAssertFalse(app.buttons["wearable-entry-action"].exists)
        search.typeText("missing")
        let reset = app.buttons["Reset wearable search"]
        reveal(reset, app: app)
        XCTAssertTrue(app.staticTexts["No matching wearable preview"].exists)
        reset.tap()
        XCTAssertTrue(app.staticTexts["8 previews"].exists)
        XCTAssertTrue(app.buttons["wearable-entry-action"].exists)
    }

    @MainActor
    func testValueStepperEnforcesBoundsAndRetainsValueBetweenExamples() {
        let app = launch()
        open("valueStepper", app: app)
        let decrease = app.buttons["Decrease duration"]
        let increase = app.buttons["Increase duration"]
        reveal(decrease, app: app)
        for _ in 0..<4 { decrease.tap() }
        XCTAssertEqual(app.staticTexts["wearable-duration"].label, "5 minutes")
        XCTAssertFalse(decrease.isEnabled)
        for _ in 0..<11 { increase.tap() }
        XCTAssertEqual(app.staticTexts["wearable-duration"].label, "60 minutes")
        XCTAssertFalse(increase.isEnabled)

        reveal(app.buttons["Back to wearables"], app: app, upwards: true)
        app.buttons["Back to wearables"].tap()
        open("action", app: app)
        reveal(app.buttons["Start session"], app: app)
        app.buttons["Start session"].tap()
        XCTAssertTrue(app.staticTexts["Session running"].exists)
        reveal(app.buttons["Back to wearables"], app: app, upwards: true)
        app.buttons["Back to wearables"].tap()
        open("valueStepper", app: app)
        XCTAssertEqual(app.staticTexts["wearable-duration"].label, "60 minutes")
    }

    @MainActor
    func testProgressReachesItsLimitAndResetsInDarkAppearance() {
        let app = launch(dark: true)
        open("progress", app: app)
        let advance = app.buttons["Advance progress"]
        reveal(advance, app: app)
        for _ in 0..<3 { advance.tap() }
        XCTAssertFalse(advance.isEnabled)
        app.buttons["Reset progress"].tap()
        XCTAssertTrue(advance.isEnabled)
        XCTAssertEqual(app.descendants(matching: .any)["Session progress"].firstMatch.value as? String, "0%")
    }

    @MainActor
    private func launch(section: String = "wearables", dark: Bool = false) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "components", "--section", section]
        if dark { app.launchArguments.append("--dark") }
        app.launch()
        XCTAssertTrue(app.buttons["Wearables"].waitForExistence(timeout: 5))
        return app
    }

    @MainActor
    private func open(_ component: String, app: XCUIApplication) {
        let entry = app.buttons["wearable-entry-" + component]
        reveal(entry, app: app)
        entry.tap()
        XCTAssertTrue(app.buttons["Back to wearables"].waitForExistence(timeout: 5))
    }

    @MainActor
    private func reveal(_ element: XCUIElement, app: XCUIApplication, upwards: Bool = false) {
        for _ in 0..<8 where !element.isHittable {
            if upwards { app.swipeDown() } else { app.swipeUp() }
        }
        XCTAssertTrue(element.exists)
        XCTAssertTrue(element.isHittable)
    }
}
