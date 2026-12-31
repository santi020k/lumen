// cspell:words BEGINSWITH Capacidad
import XCTest
import UIKit

final class AdvancedInputTests: XCTestCase {
    @MainActor
    func testOpenComponentsFromHome() throws {
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "home"]
        app.launch()
        let components = UIDevice.current.userInterfaceIdiom == .pad
            ? app.descendants(matching: .any)["destination-components"].firstMatch
            : app.tabBars.buttons["Library"].firstMatch
        XCTAssertTrue(components.waitForExistence(timeout: 15))
        components.tap()
        let search = app.textFields["Search components"]
        XCTAssertTrue(search.waitForExistence(timeout: 10))
        search.tap()
        search.typeText("Tabs")
        let tabs = app.buttons["component-entry-tabs"]
        XCTAssertTrue(tabs.waitForExistence(timeout: 5))
        tabs.tap()
        let back = app.buttons["Back to components"]
        XCTAssertTrue(back.waitForExistence(timeout: 5))
        back.tap()
        XCTAssertTrue(search.waitForExistence(timeout: 5))
    }

    @MainActor
    func testTabletNavigationPreservesDraftAndFocusedExampleAcrossRotation() throws {
        guard UIDevice.current.userInterfaceIdiom == .pad else {
            throw XCTSkip("This regression exercises the iPad split navigation shell.")
        }
        XCUIDevice.shared.orientation = .portrait
        defer { XCUIDevice.shared.orientation = .portrait }
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "home"]
        app.launch()
        let name = app.textFields["Project name"]
        XCTAssertTrue(name.waitForExistence(timeout: 10))
        XCTAssertEqual(app.tabBars.count, 0)
        name.tap()
        name.typeText(" on iPad")
        let draft = name.value as? String
        XCUIDevice.shared.orientation = .landscapeLeft
        XCTAssertEqual(name.value as? String, draft)
        app.descendants(matching: .any)["destination-settings"].firstMatch.tap()
        app.descendants(matching: .any)["destination-home"].firstMatch.tap()
        XCTAssertEqual(name.value as? String, draft)
        let components = app.descendants(matching: .any)["destination-components"].firstMatch
        XCTAssertTrue(components.waitForExistence(timeout: 5))
        components.tap()
        let search = app.textFields["Search components"]
        XCTAssertTrue(search.waitForExistence(timeout: 5))
        search.tap()
        search.typeText("Tabs")
        app.buttons["component-entry-tabs"].tap()
        app.buttons["Activity"].tap()
        app.descendants(matching: .any)["destination-home"].firstMatch.tap()
        components.tap()
        XCTAssertTrue(app.staticTexts["Three components updated today."].exists)
        XCUIDevice.shared.orientation = .portrait
        XCTAssertTrue(app.staticTexts["Three components updated today."].exists)
        app.buttons["Back to components"].tap()
        XCTAssertEqual(search.value as? String, "Tabs")
        XCTAssertTrue(app.buttons["component-entry-tabs"].exists)
    }

    @MainActor
    func testTabletShortcutCannotHideAPresentedSheet() throws {
        guard UIDevice.current.userInterfaceIdiom == .pad else {
            throw XCTSkip("This regression exercises iPad hardware keyboard navigation.")
        }
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "settings"]
        app.launch()
        let openNote = app.buttons["Open Harbor note"]
        reveal(openNote, in: app)
        openNote.tap()
        let done = app.buttons["Done"]
        XCTAssertTrue(done.waitForExistence(timeout: 5))
        app.typeKey("1", modifierFlags: .command)
        XCTAssertTrue(done.isEnabled)
        done.tap()
        XCTAssertTrue(openNote.waitForExistence(timeout: 5))
        XCTAssertFalse(app.textFields["Project name"].exists)
        app.typeKey("1", modifierFlags: .command)
        XCTAssertTrue(app.textFields["Project name"].waitForExistence(timeout: 5))
    }

    @MainActor
    func testRepeatedHomeCategoryShortcutStartsFreshCatalog() {
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "home"]
        app.launch()
        let forms = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Forms,")).firstMatch
        reveal(forms, in: app)
        forms.tap()
        let search = app.textFields["Search components"]
        XCTAssertTrue(search.waitForExistence(timeout: 5))
        search.tap()
        search.typeText("Tabs")
        app.buttons["component-entry-tabs"].tap()
        if UIDevice.current.userInterfaceIdiom == .pad {
            app.descendants(matching: .any)["destination-home"].firstMatch.tap()
        } else {
            app.tabBars.buttons["Home"].tap()
        }
        reveal(forms, in: app)
        forms.tap()
        XCTAssertTrue(search.waitForExistence(timeout: 5))
        XCTAssertEqual(search.value as? String, "Search components")
        XCTAssertFalse(app.buttons["Back to components"].exists)
        XCTAssertTrue(app.buttons["component-entry-textfield"].exists)
    }

    @MainActor
    func testHomeProjectPreviewCreatesAndReopensAnEditedDraft() {
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "home"]
        app.launch()
        XCTAssertTrue(app.descendants(matching: .any)["home-hero-title"].firstMatch.waitForExistence(timeout: 10))
        let name = app.textFields["Project name"]
        reveal(name, in: app)
        XCTAssertEqual(name.value as? String, "My next great idea")
        // The tab bar also has a Create destination, so address the preview's action by identifier.
        let create = app.buttons["home-project-create"]
        reveal(create, in: app)
        create.tap()
        XCTAssertTrue(app.staticTexts["Project ready"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["Created"].isEnabled)
        name.tap()
        name.typeText(" refined")
        XCTAssertFalse(app.staticTexts["Project ready"].exists)
        XCTAssertTrue(create.isEnabled)
        XCTAssertEqual(create.label, "Create")
    }

    @MainActor
    func testHomeStudioReturnsWithBackAndListsFavoriteAndRecent() {
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "home", "--language", "en"]
        app.launch()
        let openDots = app.buttons["home-open-dots"]
        XCTAssertTrue(openDots.waitForExistence(timeout: 10))
        openDots.tap()
        XCTAssertTrue(app.descendants(matching: .any)["studio-title-dots"].firstMatch.waitForExistence(timeout: 5))
        XCTAssertFalse(app.textFields["Project name"].exists)
        app.buttons["studio-favorite"].tap()
        app.buttons["studio-back"].tap()
        XCTAssertTrue(app.descendants(matching: .any)["home-hero-title"].firstMatch.waitForExistence(timeout: 5))
        let remove = app.buttons["Remove Dots from favorites"].firstMatch
        reveal(remove, in: app)
        remove.tap()
        XCTAssertTrue(app.buttons["Add Dots to favorites"].firstMatch.waitForExistence(timeout: 5))
    }

    @MainActor
    func testComponentDirectoryPreservesSearchAfterFocusedExample() {
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "components"]
        app.launch()
        let search = app.textFields["Search components"]
        XCTAssertTrue(search.waitForExistence(timeout: 10))
        search.tap()
        search.typeText("Button")
        let entry = app.buttons["component-entry-button"]
        reveal(entry, in: app)
        entry.tap()
        XCTAssertTrue(app.buttons["Back to components"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Primary"].exists)
        app.buttons["Back to components"].tap()
        XCTAssertEqual(search.value as? String, "Button")
        XCTAssertTrue(app.buttons["component-entry-button"].exists)
        XCTAssertFalse(app.buttons["component-entry-textfield"].exists)
        app.buttons["Reset filters"].tap()
        XCTAssertTrue(app.buttons["component-entry-theme"].exists)
    }

    @MainActor
    func testFocusedTabsDoNotMountUnrelatedFormControls() {
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "components"]
        app.launch()
        let search = app.textFields["Search components"]
        XCTAssertTrue(search.waitForExistence(timeout: 10))
        search.tap()
        search.typeText("Tabs")
        app.buttons["component-entry-tabs"].tap()
        XCTAssertTrue(app.buttons["Overview"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.textFields["Email address"].exists)
        XCTAssertFalse(app.textFields["Project name"].exists)
        app.buttons["Activity"].tap()
        XCTAssertTrue(app.staticTexts["Three components updated today."].exists)
    }

    @MainActor
    func testPinnedHarborSheetRetainsDraftWhenAppAppearanceChanges() {
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "settings", "--theme", "paper", "--dark"]
        app.launch()
        let open = app.buttons["Open Harbor note"]
        for _ in 0..<6 where !open.isHittable { app.swipeUp() }
        XCTAssertTrue(open.isHittable)
        open.tap()
        let note = app.textFields["Note"]
        XCTAssertTrue(note.waitForExistence(timeout: 8))
        XCTAssertTrue(app.staticTexts["Harbor Light"].exists)
        note.tap()
        note.typeText("Keep my note")
        app.buttons["Light"].firstMatch.tap()
        XCTAssertEqual(note.value as? String, "Keep my note")
        XCTAssertTrue(app.staticTexts["Harbor Light"].exists)
        capture("Named Harbor sheet with preserved draft", app: app)
        app.buttons["Done"].firstMatch.tap()
        let draft = app.textFields["Note draft"]
        XCTAssertTrue(draft.waitForExistence(timeout: 8))
        XCTAssertEqual(draft.value as? String, "Keep my note")
        app.typeText("!")
        XCTAssertEqual(draft.value as? String, "Keep my note!")
    }

    @MainActor
    func testMultiSelectRetainsFilteredValuesAndAppliesImmediately() {
        let app = open("Multi select")
        let choose = app.buttons["Choose cities · 2 selected"]
        reveal(choose, in: app)
        choose.tap()
        let option = app.buttons["Medellín"]
        XCTAssertTrue(option.waitForExistence(timeout: 5))
        option.tap()
        let search = app.textFields["Search cities"]
        search.tap()
        search.typeText("Bog")
        XCTAssertFalse(app.buttons["Medellín"].exists)
        app.buttons["Done"].tap()
        XCTAssertTrue(app.buttons["Choose cities · 3 selected"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Remove retained-city"].exists)
        let remove = app.buttons["Remove medellin"]
        reveal(remove, in: app)
        remove.tap()
        XCTAssertTrue(app.buttons["Choose cities · 2 selected"].exists)
        let readOnly = app.switches["Read-only examples"]
        reveal(readOnly, in: app)
        tapSwitch(readOnly)
        XCTAssertFalse(app.buttons["Choose cities · 2 selected"].isEnabled)
        capture("Native MultiSelect retained selections and read-only controls", app: app)
    }

    @MainActor
    func testRangeEndpointsAdjustAndReadOnlyValuesRemainAccessible() {
        let app = XCUIApplication()
        app.launchArguments = ["--component", "Range slider"]
        app.launch()
        XCTAssertTrue(app.staticTexts["Forms"].waitForExistence(timeout: 10))
        let minimum = app.sliders["Capacity · Minimum"]
        reveal(minimum, in: app)
        minimum.adjust(toNormalizedSliderPosition: 0.3)
        let startText = minimum.value as? String
        guard let startText, let start = Double(startText.replacingOccurrences(of: "%", with: "")) else {
            XCTFail("Missing formatted minimum")
            return
        }
        XCTAssertGreaterThan(start, 20)
        XCTAssertLessThanOrEqual(start, 80)
        XCTAssertEqual(start.truncatingRemainder(dividingBy: 10), 0)
        let maximum = app.sliders["Capacity · Maximum"]
        reveal(maximum, in: app)
        XCTAssertEqual(maximum.value as? String, "80%")
        maximum.adjust(toNormalizedSliderPosition: 0.6)
        guard let endText = maximum.value as? String,
            let end = Double(endText.replacingOccurrences(of: "%", with: "")) else {
            XCTFail("Missing formatted maximum")
            return
        }
        XCTAssertLessThan(end, 80)
        XCTAssertGreaterThanOrEqual(end, start)
        XCTAssertEqual(end.truncatingRemainder(dividingBy: 10), 0)
        XCTAssertEqual(minimum.value as? String, startText)
        let readOnly = app.sliders["Capacidad · Mínimo"]
        reveal(readOnly, in: app)
        XCTAssertFalse(readOnly.isEnabled)
        XCTAssertEqual(readOnly.value as? String, "20 %")
        capture("Native range endpoints and localized read-only values", app: app)
    }

    @MainActor
    func testPasswordRevealResetsAfterDisabling() {
        let app = open("Password field")
        let secure = app.secureTextFields["Example password"]
        reveal(secure, in: app)
        XCTAssertTrue(secure.exists)
        let show = app.buttons["Show password"]
        reveal(show, in: app)
        show.tap()
        XCTAssertTrue(app.textFields["Example password"].waitForExistence(timeout: 5))
        let readOnly = app.switches["Read-only examples"]
        reveal(readOnly, in: app)
        tapSwitch(readOnly)
        XCTAssertEqual(readOnly.value as? String, "1")
        XCTAssertTrue(app.secureTextFields["Example password"].waitForExistence(timeout: 5))
        tapSwitch(readOnly)
        XCTAssertEqual(readOnly.value as? String, "0")
        XCTAssertTrue(app.secureTextFields["Example password"].exists)
        capture("Password masked after re-enabling", app: app)
    }

    @MainActor
    func testNumberSteppingAndSpanishDraft() {
        let app = open("Number field")
        let number = app.textFields["Quantity"]
        reveal(number, in: app)
        XCTAssertEqual(number.value as? String, "12.5")
        let increase = app.buttons["Increase value"]
        reveal(increase, in: app)
        increase.tap()
        XCTAssertEqual(number.value as? String, "12.6")
        // The shared language control is a segmented choice, not a switch.
        let spanish = app.buttons["Español"]
        reveal(spanish, in: app)
        XCTAssertEqual(spanish.value as? String, "Not selected")
        spanish.tap()
        XCTAssertEqual(spanish.value as? String, "Selected")
        let localized = app.textFields["Cantidad"]
        XCTAssertTrue(localized.waitForExistence(timeout: 5))
        let draft = expectation(for: NSPredicate(format: "value == %@", "12,5"), evaluatedWith: localized)
        wait(for: [draft], timeout: 5)
        capture("Localized number draft", app: app)
    }

    @MainActor
    func testAutocompleteSelectsNativeResult() {
        let app = open("Autocomplete")
        let city = app.textFields["City"]
        reveal(city, in: app)
        city.tap()
        city.typeText("Bo")
        let result = app.buttons["Bogotá"]
        XCTAssertTrue(result.waitForExistence(timeout: 5))
        reveal(result, in: app)
        result.tap()
        XCTAssertEqual(city.value as? String, "Bogotá")
        XCTAssertFalse(app.buttons["Close results"].exists)
        capture("Native autocomplete selection", app: app)
    }

    @MainActor
    func testAdvancedControlLayouts() {
        for component in ["Number field", "Time field", "Autocomplete", "Password field", "Input OTP", "Image comparison"] {
            let app = open(component)
            let advanced = app.staticTexts["Advanced inputs"]
            reveal(advanced, in: app)
            app.scrollViews.firstMatch.swipeUp()
            capture(component, app: app)
            app.terminate()
        }
    }

    @MainActor
    private func open(_ component: String) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["--component", component]
        app.launch()
        XCTAssertTrue(app.staticTexts["Advanced inputs"].waitForExistence(timeout: 10))
        return app
    }

    @MainActor
    private func reveal(_ element: XCUIElement, in app: XCUIApplication) {
        for _ in 0..<8 {
            if element.isHittable { return }
            if element.frame.midY < app.frame.midY {
                app.scrollViews.firstMatch.swipeDown()
            } else {
                app.scrollViews.firstMatch.swipeUp()
            }
        }
        XCTAssertTrue(element.isHittable)
    }

    @MainActor
    private func tapSwitch(_ toggle: XCUIElement) {
        // SwiftUI exposes the complete label row; tap the native switch at its trailing edge.
        toggle.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.5)).tap()
    }

    @MainActor
    private func capture(_ name: String, app: XCUIApplication) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
