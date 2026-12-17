// cspell:words XCTNS
import XCTest

final class CatalogParityInteractionTests: XCTestCase {
    @MainActor
    func testDateFieldAXProbe() {
        let app = XCUIApplication()
        app.launchArguments = ["--datefield-ax-probe"]
        app.launch()
        XCTAssertTrue(app.buttons["Concrete plain"].waitForExistence(timeout: 15))
        for name in ["Concrete plain", "Concrete direct hint", "Concrete optional hint", "Conditional plain", "Conditional direct hint", "Conditional optional hint", "Lumen plain", "Lumen hint"] {
            let elements = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", name)).allElementsBoundByIndex
            for element in elements {
                print("AX_PROBE \(name): type=\(element.elementType.rawValue) label=\(element.label) value=\(String(describing: element.value))")
            }
            print("AX_PROBE \(name): buttonExists=\(app.buttons[name].exists)")
        }
        let tree = XCTAttachment(string: app.debugDescription)
        tree.name = "native-date-picker-matrix"
        tree.lifetime = .keepAlways
        add(tree)
        app.terminate()
    }

    @MainActor
    func testCustomDateFieldNamesItsCompactPickerButtonAndPreservesItsValue() throws {
        for dark in [false, true] {
            let app = launch("Date field", dark: dark)
            let runtimeTrigger = app.buttons["Release date"].firstMatch
            reveal(runtimeTrigger, app: app)
            XCTAssertEqual(runtimeTrigger.label, "Release date")
            let runtimeDate = try XCTUnwrap(runtimeTrigger.value as? String)
            XCTAssertFalse(runtimeDate.isEmpty)

            // The compact picker is a button, not its visible label or containing field group.
            let compactPicker = app.buttons["Publish on"].firstMatch
            reveal(compactPicker, app: app)
            XCTAssertEqual(compactPicker.label, "Publish on")
            let selectedDate = try XCTUnwrap(compactPicker.value as? String)
            XCTAssertFalse(selectedDate.isEmpty)
            XCTAssertFalse(app.buttons["Date Picker"].exists)

            compactPicker.tap()
            let dismiss = app.buttons["PopoverDismissRegion"]
            XCTAssertTrue(dismiss.waitForExistence(timeout: 5))
            dismiss.tap()
            let dismissed = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: dismiss)
            XCTAssertEqual(XCTWaiter.wait(for: [dismissed], timeout: 5), .completed)
            XCTAssertTrue(compactPicker.waitForExistence(timeout: 5))
            XCTAssertEqual(compactPicker.label, "Publish on")
            XCTAssertEqual(compactPicker.value as? String, selectedDate)
            XCTAssertEqual(runtimeTrigger.value as? String, runtimeDate)
            app.terminate()
        }
    }

    @MainActor
    func testMixedCheckboxSelectsAndReadOnlyFieldsDoNotEdit() {
        let checkboxApp = launch("Checkbox", dark: false)
        let mixed = checkboxApp.buttons["Indeterminate"]
        reveal(mixed, app: checkboxApp)
        XCTAssertEqual(mixed.value as? String, "Mixed")
        mixed.tap()
        XCTAssertEqual(mixed.value as? String, "Checked")
        checkboxApp.terminate()

        for (component, identifier) in [("Text field", "read-only-email"), ("Textarea", "read-only-notes")] {
            let app = launch(component, dark: false)
            let input = component == "Textarea" ? app.textViews["Read-only notes"] : app.textFields[identifier]
            reveal(input, app: app)
            XCTAssertTrue(input.exists)
            XCTAssertFalse(input.isEnabled)
            input.tap()
            XCTAssertFalse(app.keyboards.firstMatch.exists)
            app.terminate()
        }
    }

    @MainActor
    func testSettingsGroupKeepsIndependentControlsInBothSchemes() {
        for dark in [false, true] {
            let app = launch("Settings row", dark: dark)
            let notifications = app.switches["Demo notification preference"]
            let review = app.switches["Accessibility review"]
            XCTAssertTrue(notifications.waitForExistence(timeout: 5))
            XCTAssertTrue(review.waitForExistence(timeout: 5))
            XCTAssertEqual(notifications.value as? String, "1")
            XCTAssertEqual(review.value as? String, "0")
            reveal(notifications, app: app)
            tapSwitch(notifications, expecting: "0", app: app)
            XCTAssertEqual(notifications.value as? String, "0")
            XCTAssertEqual(review.value as? String, "0")
            reveal(review, app: app)
            tapSwitch(review, expecting: "1", app: app)
            XCTAssertEqual(notifications.value as? String, "0")
            XCTAssertEqual(review.value as? String, "1")
            app.terminate()
        }
    }

    @MainActor
    func testOptionalSheetCloseButtonDismissesInBothSchemes() {
        for dark in [false, true] {
            let app = launch("Sheet", dark: dark)
            let close = app.buttons["Close release details"]
            XCTAssertTrue(close.waitForExistence(timeout: 5))
            close.tap()
            XCTAssertTrue(app.buttons["Open release sheet"].waitForExistence(timeout: 5))
            XCTAssertFalse(close.exists)
            app.terminate()
        }
    }

    @MainActor
    func testMotionExampleExpansionFeedbackAndSheet() {
        let app = XCUIApplication()
        app.launchArguments = ["--destination", "examples"]
        app.launch()
        let motion = app.buttons["Motion"]
        reveal(motion, app: app)
        motion.tap()
        XCTAssertTrue(app.staticTexts["Motion playground"].waitForExistence(timeout: 5))
        let reduce = app.switches["Reduce demo effects"]
        reveal(reduce, app: app)
        // SwiftUI exposes the label row; target the native switch at its trailing edge.
        reduce.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.5)).tap()
        XCTAssertEqual(reduce.value as? String, "1")
        XCTAssertTrue(app.staticTexts["Demo effects are immediate."].waitForExistence(timeout: 5))
        let expand = app.buttons["Expandable details"]
        reveal(expand, app: app)
        expand.tap()
        XCTAssertTrue(app.staticTexts["Content stays readable while its surrounding layout changes."].exists)
        let save = app.buttons["Simulate save"]
        reveal(save, app: app)
        save.tap()
        XCTAssertTrue(app.staticTexts["Demonstration saved."].waitForExistence(timeout: 5))
        capture(app, name: "native-motion-feedback")
        let open = app.buttons["Open sheet"]
        reveal(open, app: app)
        open.tap()
        let close = app.buttons["Close sheet"]
        XCTAssertTrue(close.waitForExistence(timeout: 5))
        capture(app, name: "native-motion-sheet")
        close.tap()
        XCTAssertTrue(open.waitForExistence(timeout: 5))
        app.terminate()
    }

    @MainActor
    func testCalendarControlledSelectionAndBoundsInBothSchemes() {
        for dark in [false, true] {
            let app = launch("Calendar", dark: dark)
            let day = app.buttons["2026-03-09"]
            reveal(day, app: app)
            day.tap()
            XCTAssertTrue(app.staticTexts["Selected: March 9, 2026"].waitForExistence(timeout: 5))
            let next = app.buttons["Next month"]
            reveal(next, app: app)
            next.tap()
            XCTAssertTrue(app.staticTexts["April 2026"].waitForExistence(timeout: 5))
            capture(app, name: "calendar-\(dark ? "dark" : "light")-selected")
            XCTAssertFalse(app.buttons["2026-04-21"].isEnabled)
            app.terminate()
        }
    }

    @MainActor
    func testBreadcrumbOverflowKeepsHiddenDestinationsReachable() {
        let app = launch("Breadcrumb", dark: false)
        let longTrail = app.buttons["Long trail"]
        reveal(longTrail, app: app)
        longTrail.tap()
        let overflow = app.buttons["Show hidden locations"]
        reveal(overflow, app: app)
        overflow.tap()
        let library = app.buttons["Library"]
        XCTAssertTrue(library.waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["Locked archive"].isEnabled)
        library.tap()
        XCTAssertTrue(app.staticTexts["Host navigation ID: library"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["Current location"].exists)
        app.terminate()
    }

    @MainActor
    func testTreeDisclosurePreservesUnknownSelection() {
        let app = launch("Tree", dark: false)
        let expand = app.buttons["Expand Reports"]
        reveal(expand, app: app)
        expand.tap()
        XCTAssertTrue(app.staticTexts["Quarterly report"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["Selected: missing-record"].exists)
        let collapse = app.buttons["Collapse Reports"]
        reveal(collapse, app: app)
        collapse.tap()
        XCTAssertFalse(app.staticTexts["Quarterly report"].exists)
        capture(app, name: "tree-light-disclosure")
        app.terminate()
    }

    @MainActor
    func testPhoneCatalogReadyStatesInBothSchemes() {
        let examples: [(String, String)] = [
            ("Agenda", "Project agenda"), ("Cascader", "Destination"),
            ("Color picker", "Accent color"), ("Data table", "Synthetic packages"),
            ("Kanban board", "Project board"), ("Kanban column", "To do"),
            ("Schedule", "Launch schedule"), ("Tree grid", "Workspace packages"),
            ("Transfer", "Project transfer"), ("Tree select", "Project"),
            ("Rating", "Example rating"), ("Mentions", "Example mentions")
        ]
        for dark in [false, true] {
            for (component, label) in examples {
                let app = launch(component, dark: dark)
                let content = app.descendants(matching: .any).matching(identifier: label).firstMatch
                reveal(content, app: app)
                let slug = component.lowercased().replacingOccurrences(of: " ", with: "-")
                capture(app, name: "\(slug)-\(dark ? "dark" : "light")-ready")
                app.terminate()
            }
        }
    }

    @MainActor
    func testIconTooltipShowsBothTopicsWithOneDismissButtonInBothSchemes() {
        for dark in [false, true] {
            let app = launch("Tooltip", dark: dark)
            let trigger = app.buttons["About project roles"]
            reveal(trigger, app: app)
            let viewers = app.staticTexts["Viewers"]
            XCTAssertFalse(viewers.exists)
            XCTAssertGreaterThanOrEqual(min(trigger.frame.width, trigger.frame.height), 44 - 0.01)
            trigger.tap()

            let buttons = app.buttons.matching(NSPredicate(format: "label == %@", "Close project roles"))
            let close = buttons.firstMatch
            XCTAssertTrue(close.waitForExistence(timeout: 5))
            XCTAssertEqual(buttons.count, 1)
            XCTAssertGreaterThanOrEqual(min(close.frame.width, close.frame.height), 44 - 0.01)
            XCTAssertTrue(viewers.exists)
            XCTAssertEqual(viewers.frame.midY, close.frame.midY, accuracy: 2)
            XCTAssertTrue(app.staticTexts["Can read notes and comments."].exists)
            XCTAssertTrue(app.staticTexts["Editors"].exists)
            XCTAssertTrue(app.staticTexts["Can also edit notes and reply to comments."].exists)
            capture(app, name: "tooltip-topics-\(dark ? "dark" : "light")", swipeUp: false)

            close.tap()
            let dismissed = XCTNSPredicateExpectation(
                predicate: NSPredicate(format: "exists == false"), object: viewers
            )
            XCTAssertEqual(XCTWaiter.wait(for: [dismissed], timeout: 5), .completed)
            XCTAssertTrue(trigger.isHittable)
            app.terminate()
        }
    }

    @MainActor
    func testAdditionalCatalogInteractionsInBothSchemes() {
        for dark in [false, true] {
            for (component, label) in [("Timeline", "Example timeline"), ("Table", "Example records"), ("Breadcrumb", "Location"), ("Stepper", "Example progress"), ("Carousel", "Example slides")] {
                let app = launch(component, dark: dark)
                let content = app.descendants(matching: .any).matching(identifier: label).firstMatch
                reveal(content, app: app)
                if component == "Carousel" {
                    let next = app.buttons["Next slide"]
                    reveal(next, app: app)
                    next.tap()
                    XCTAssertTrue(app.descendants(matching: .any).matching(identifier: "Portfolio, slide 2 of 3").firstMatch.waitForExistence(timeout: 5))
                }
                capture(app, name: "\(component.lowercased())-\(dark ? "dark" : "light")-ready")
                app.terminate()
            }
            let tooltip = launch("Tooltip", dark: dark)
            let help = tooltip.buttons["Project privacy help"]
            reveal(help, app: tooltip)
            help.tap()
            XCTAssertTrue(tooltip.staticTexts["This playground uses synthetic project information."].waitForExistence(timeout: 5))
            capture(tooltip, name: "tooltip-\(dark ? "dark" : "light")-ready")
            tooltip.terminate()
            let command = launch("Command", dark: dark)
            let open = command.buttons["Open commands"]
            reveal(open, app: command)
            open.tap()
            XCTAssertTrue(command.descendants(matching: .any).matching(identifier: "Project commands").firstMatch.waitForExistence(timeout: 5))
            let keyboardIntroduction = command.buttons["Continue"]
            if keyboardIntroduction.waitForExistence(timeout: 2) { keyboardIntroduction.tap() }
            let search = command.textFields["Search commands"]
            search.tap()
            search.typeText("preview")
            capture(command, name: "command-\(dark ? "dark" : "light")-ready")
            command.buttons["Toggle preview"].tap()
            XCTAssertTrue(command.staticTexts["Preview enabled"].waitForExistence(timeout: 5))
            command.terminate()
            let tour = launch("Tour", dark: dark)
            let start = tour.buttons["Start tour"]
            reveal(start, app: tour)
            start.tap()
            XCTAssertTrue(tour.staticTexts["Step 1 of 3"].waitForExistence(timeout: 5))
            capture(tour, name: "tour-\(dark ? "dark" : "light")-ready")
            tour.buttons["Next"].tap()
            XCTAssertTrue(tour.staticTexts["Step 2 of 3"].waitForExistence(timeout: 5))
            tour.buttons["Close tour"].tap()
            tour.terminate()
        }
    }

    @MainActor
    func testFinalKanbanBoundaryActionsInBothSchemes() {
        for dark in [false, true] {
            for (component, label) in [("Kanban board", "Project board"), ("Kanban column", "To do")] {
                let app = launch(component, dark: dark)
                let content = app.descendants(matching: .any).matching(identifier: label).firstMatch
                reveal(content, app: app)
                XCTAssertEqual(app.buttons.matching(NSPredicate(format: "label ENDSWITH %@", "position 0")).count, 0)
                let slug = component.lowercased().replacingOccurrences(of: " ", with: "-")
                capture(app, name: "\(slug)-\(dark ? "dark" : "light")-ready")
                app.terminate()
            }
        }
    }

    @MainActor
    func testFinalParityDocumentationCapturesInBothSchemes() {
        let examples = [
            ("Schedule", "Launch schedule"),
            ("Kanban board", "Project board"),
            ("Kanban column", "To do"),
            ("Lollipop chart", "Team performance"),
            ("Dumbbell chart", "Progress by team"),
            ("Bullet chart", "On-time delivery"),
            ("Box plot", "Response times")
        ]
        for dark in [false, true] {
            for (component, label) in examples {
                let app = launch(component, dark: dark)
                let content = app.descendants(matching: .any).matching(identifier: label).firstMatch
                reveal(content, app: app)
                let slug = component.lowercased().replacingOccurrences(of: " ", with: "-")
                capture(app, name: "\(slug)-\(dark ? "dark" : "light")-final")
                app.terminate()
            }
        }
    }

    @MainActor
    func testKanbanBoardCaptureMatchesDocumentation() {
        captureKanbanBoard(dark: false)
    }

    @MainActor
    func testKanbanBoardDarkCaptureMatchesDocumentation() {
        captureKanbanBoard(dark: true)
    }

    @MainActor private func captureKanbanBoard(dark: Bool) {
        let app = launch("Kanban board", dark: dark)
        let board = app.descendants(matching: .any).matching(identifier: "Project board").firstMatch
        reveal(board, app: app)
        capture(app, name: "kanban-board-\(dark ? "dark" : "light")-ready")
        app.terminate()
    }

    @MainActor
    func testKanbanColumnCaptureMatchesDocumentation() {
        captureKanbanColumn(dark: false)
    }

    @MainActor
    func testKanbanColumnDarkCaptureMatchesDocumentation() {
        captureKanbanColumn(dark: true)
    }

    @MainActor private func captureKanbanColumn(dark: Bool) {
        let app = launch("Kanban column", dark: dark)
        let column = app.staticTexts["To do"].firstMatch
        reveal(column, app: app)
        capture(app, name: "kanban-column-\(dark ? "dark" : "light")-ready")
        app.terminate()
    }

    @MainActor
    func testTourCaptureMatchesDocumentation() {
        captureTour(dark: false)
    }

    @MainActor
    func testTourDarkCaptureMatchesDocumentation() {
        captureTour(dark: true)
    }

    @MainActor private func captureTour(dark: Bool) {
        let app = launch("Tour", dark: dark)
        let start = app.buttons["Start tour"]
        reveal(start, app: app)
        start.tap()
        XCTAssertTrue(app.staticTexts["Step 1 of 3"].waitForExistence(timeout: 5))
        capture(app, name: "tour-\(dark ? "dark" : "light")-ready")
        app.buttons["Next"].tap()
        XCTAssertTrue(app.staticTexts["Step 2 of 3"].waitForExistence(timeout: 5))
        app.buttons["Close tour"].tap()
        app.terminate()
    }

    @MainActor private func tapSwitch(_ control: XCUIElement, expecting value: String, app: XCUIApplication) {
        let frameBeforeTap = control.frame
        control.tap()
        let publishedValue = XCTNSPredicateExpectation(predicate: NSPredicate(format: "value == %@", value), object: control)
        let result = XCTWaiter.wait(for: [publishedValue], timeout: 5)
        if result != .completed {
            let details = XCTAttachment(string: "Before tap: \(frameBeforeTap)\nAfter tap: \(control.frame)\n\(app.debugDescription)")
            details.name = "switch-value-timeout-hierarchy"
            details.lifetime = .keepAlways
            add(details)
            let screenshot = XCTAttachment(screenshot: app.screenshot())
            screenshot.name = "switch-value-timeout-screen"
            screenshot.lifetime = .keepAlways
            add(screenshot)
        }
        XCTAssertEqual(result, .completed, "Expected \(control.label) to publish value \(value) after one tap.")
    }

    @MainActor private func launch(_ component: String, dark: Bool) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["--component", component] + (dark ? ["--dark"] : [])
        app.launch()
        return app
    }

    @MainActor private func reveal(_ element: XCUIElement, app: XCUIApplication) {
        XCTAssertTrue(element.waitForExistence(timeout: 15))
        for _ in 0..<8 where !element.isHittable {
            if element.frame.minY < app.frame.minY { app.swipeDown() } else { app.swipeUp() }
        }
        XCTAssertTrue(element.isHittable)
    }

    @MainActor private func capture(_ app: XCUIApplication, name: String, swipeUp: Bool = true) {
        if swipeUp { app.swipeUp() }
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
