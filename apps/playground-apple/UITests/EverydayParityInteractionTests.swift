import XCTest

final class EverydayParityInteractionTests: XCTestCase {
    @MainActor private func launch(_ component: String) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["--component", component]
        app.launch()
        return app
    }

    @MainActor func testAccordionCollapsesContentAndDoesNotActivateDisabledItem() {
        let app = launch("Accordion")
        let header = app.buttons["Where can I use Lumen?"].firstMatch
        XCTAssertTrue(header.waitForExistence(timeout: 5))
        XCTAssertEqual(header.value as? String, "Expanded")
        header.tap()
        XCTAssertEqual(header.value as? String, "Collapsed")
        XCTAssertFalse(app.staticTexts["Use the same component vocabulary across web, iPhone, iPad, Mac and Android."].exists)
        XCTAssertFalse(app.buttons["Archived guidance"].firstMatch.isEnabled)
    }

    @MainActor func testToggleGroupKeepsIndependentSelections() {
        let app = launch("Toggle group")
        let italic = app.buttons["Italic"]
        XCTAssertTrue(italic.waitForExistence(timeout: 5))
        italic.tap()
        XCTAssertEqual(app.buttons["Bold"].value as? String, "On")
        XCTAssertEqual(italic.value as? String, "On")
        XCTAssertFalse(app.buttons["Locked"].isEnabled)
        app.buttons["Bold"].tap()
        XCTAssertEqual(italic.value as? String, "On")
    }

    @MainActor func testTagRemovalIsHostControlledAndKeepsFixedTags() {
        let app = launch("Tag group")
        let remove = app.buttons["Remove SwiftUI"]
        XCTAssertTrue(remove.waitForExistence(timeout: 5))
        remove.tap()
        XCTAssertFalse(remove.exists)
        XCTAssertTrue(app.buttons["Remove Design systems"].exists)
        XCTAssertFalse(app.buttons["Remove Native"].exists)
        XCTAssertFalse(app.buttons["Remove Archived"].isEnabled)
    }

    @MainActor func testCheckboxGroupAndRadioCardsKeepTheirSelectionContracts() {
        let checkboxes = launch("Checkbox group")
        let email = checkboxes.buttons["Email"]
        XCTAssertTrue(email.waitForExistence(timeout: 5))
        checkboxes.buttons["Community"].tap()
        XCTAssertEqual(email.value as? String, "Checked")
        XCTAssertEqual(checkboxes.buttons["Community"].value as? String, "Checked")
        XCTAssertFalse(checkboxes.buttons["Archived channel"].isEnabled)
        checkboxes.terminate()

        let radios = launch("Radio card")
        let personal = radios.buttons["Personal"]
        XCTAssertTrue(personal.waitForExistence(timeout: 5))
        personal.tap()
        XCTAssertEqual(personal.value as? String, "Selected")
        XCTAssertEqual(radios.buttons["Team"].value as? String, "Not selected")
        XCTAssertFalse(radios.buttons["Enterprise"].isEnabled)
    }

    @MainActor func testPopoverInteractiveContentDismissesAndReopens() {
        let app = launch("Popover")
        let done = app.buttons["Done"]
        XCTAssertTrue(done.waitForExistence(timeout: 5))
        let checkbox = app.buttons["Email updates"]
        checkbox.tap()
        XCTAssertEqual(checkbox.value as? String, "Not checked")
        done.tap()
        XCTAssertFalse(done.exists)
        app.buttons["Sharing options"].tap()
        XCTAssertTrue(done.waitForExistence(timeout: 5))
    }
}
