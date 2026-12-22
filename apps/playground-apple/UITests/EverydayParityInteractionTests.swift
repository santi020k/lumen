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

    @MainActor func testCompactSearchButtonKeepsItsNameAndHitAreaWhileBusy() {
        let app = launch("Icon button")
        let search = app.buttons["Search library"]
        let cancel = app.buttons["Cancel search"]
        reveal(search, in: app)
        let frame = search.frame
        XCTAssertGreaterThanOrEqual(frame.width, 44)
        XCTAssertGreaterThanOrEqual(frame.height, 44)
        XCTAssertFalse(frame.intersects(cancel.frame))
        XCTAssertFalse(cancel.isEnabled)
        search.tap()
        XCTAssertEqual(search.value as? String, "Searching")
        XCTAssertEqual(search.frame, frame)
        XCTAssertFalse(search.isEnabled)
        XCTAssertTrue(cancel.isHittable)
        cancel.tap()
        XCTAssertTrue(search.isEnabled)
        XCTAssertFalse(cancel.isEnabled)
    }

    @MainActor func testInlineEditKeepsRejectedDraftAndSubmitsWithReturn() {
        let app = launch("Radio card")
        let edit = app.buttons["Edit workspace code"]
        reveal(edit, in: app)
        edit.tap()
        let field = app.textFields["Workspace code"]
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        field.tap()
        field.typeText("12\n")
        XCTAssertTrue(app.staticTexts["Enter at least three characters"].waitForExistence(timeout: 5))
        XCTAssertEqual(field.value as? String, "12")
        field.tap()
        field.typeText("3\n")
        XCTAssertTrue(app.staticTexts["123"].waitForExistence(timeout: 5))
        XCTAssertFalse(field.exists)
        edit.tap()
        field.tap()
        field.typeText("4")
        app.buttons["Cancel"].tap()
        XCTAssertTrue(app.staticTexts["123"].exists)
    }

    @MainActor private func reveal(_ button: XCUIElement, in app: XCUIApplication) {
        XCTAssertTrue(button.waitForExistence(timeout: 5))
        for _ in 0..<5 where !button.isHittable { app.swipeUp() }
        XCTAssertTrue(button.isHittable)
    }

    @MainActor func testPlanReviewKeepsSeparateTargetsAboveThePinnedActions() {
        let app = launch("Radio card")
        let review = app.buttons["Review plan"]
        reveal(review, in: app)
        review.tap()
        let monthly = app.buttons["Monthly"]
        let yearly = app.buttons["Yearly"]
        reveal(yearly, in: app)
        XCTAssertTrue(monthly.isSelected)
        XCTAssertGreaterThanOrEqual(yearly.frame.height, 44)
        yearly.tap()
        XCTAssertTrue(yearly.isSelected)
        XCTAssertFalse(monthly.isSelected)

        let add = app.buttons["Add a seat"]
        let remove = app.buttons["Remove a seat"]
        reveal(add, in: app)
        XCTAssertFalse(remove.isEnabled)
        add.tap()
        XCTAssertTrue(remove.isHittable)
        XCTAssertGreaterThanOrEqual(remove.frame.width, 44)
        remove.tap()
        XCTAssertEqual(add.value as? String, "0 of 2")
        add.tap()
        add.tap()
        XCTAssertFalse(add.isEnabled)
        XCTAssertTrue(remove.isEnabled)
        remove.tap()
        XCTAssertEqual(add.value as? String, "1 of 2")

        let schedule = app.buttons["Schedule"]
        let reminder = app.buttons["Remind before renewal"]
        let preview = app.buttons["Preview"]
        reveal(schedule, in: app)
        XCTAssertFalse(reminder.exists)
        schedule.tap()
        reveal(reminder, in: app)
        XCTAssertLessThanOrEqual(reminder.frame.maxY, preview.frame.minY)
        reminder.tap()
        XCTAssertEqual(reminder.value as? String, "Checked")
        XCTAssertEqual(schedule.value as? String, "Expanded")
        schedule.tap()
        XCTAssertFalse(reminder.exists)
        schedule.tap()
        XCTAssertEqual(reminder.value as? String, "Checked")
        XCTAssertTrue(preview.isHittable)
        preview.tap()
        let edit = app.buttons["Edit"]
        XCTAssertTrue(edit.waitForExistence(timeout: 5))
        XCTAssertTrue(edit.isHittable)
        edit.tap()
        XCTAssertTrue(yearly.isSelected)
        XCTAssertEqual(add.value as? String, "1 of 2")
        preview.tap()
        let done = app.buttons["Done"]
        XCTAssertTrue(done.waitForExistence(timeout: 5))
        XCTAssertTrue(done.isHittable)
        done.tap()
        XCTAssertFalse(yearly.exists)
    }
}
