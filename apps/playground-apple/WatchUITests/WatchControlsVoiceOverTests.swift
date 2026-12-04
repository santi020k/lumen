import XCTest

#if compiler(>=6.4)
import XCUIAutomation

final class WatchControlsVoiceOverTests: XCTestCase {
    @MainActor
    func testVoiceOverRoutesOffTargetDoubleTapToTheFocusedAction() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable action row") { app, service, record in
            let action = app.buttons["wearable-action-row"]
            let status = app.staticTexts["wearable-action-result"]
            let offset = CGVector(dx: 0.5, dy: 0.95)
            let point = CGPoint(x: app.frame.minX + app.frame.width * offset.dx,
                                y: app.frame.minY + app.frame.height * offset.dy)
            record("Off-target point: \(point); action frame: \(action.frame); status frame: \(status.frame)")
            guard app.frame.contains(point), !action.frame.contains(point), !status.frame.contains(point) else {
                XCTFail("The diagnostic gesture must land in blank app space outside the action and status.")
                return
            }
            let coordinate = app.coordinate(withNormalizedOffset: offset)

            try service.disable()
            XCTAssertFalse(service.isEnabled)
            coordinate.doubleTap()
            record("VoiceOver off, after blank-space double tap: \(status.label)")
            guard status.label == "Ready to start" else {
                XCTFail("The off-target gesture changed the action even with VoiceOver disabled.")
                return
            }

            try service.enable()
            XCTAssertTrue(service.isEnabled)
            _ = try focus(containing: ["Start session", "button"], service: service, record: record)
            // The same blank-space gesture must reach the VoiceOver-focused action.
            // A direct pointer hit on the button cannot satisfy this diagnostic.
            coordinate.doubleTap()
            let activated = element(label: "Session started", in: app).waitForExistence(timeout: 5)
            record("VoiceOver on, after blank-space double tap: \(status.label)")
            record("Speech after blank-space double tap: \(try service.currentSpeech().utterance)")
            guard activated else {
                XCTFail("Off-target double tap did not activate the VoiceOver-focused action; activation routing is unverified.")
                return
            }
            coordinate.doubleTap()
            XCTAssertTrue(element(label: "Ready to start", in: app).waitForExistence(timeout: 5),
                          "Each VoiceOver activation must toggle the controlled fixture exactly once.")
            record("VoiceOver on, after second blank-space double tap: \(status.label)")
        }
    }

    @MainActor
    func testActionRowSpeaksOneControlAndActivatesTheVoiceOverFocusedAction() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable action row") { app, service, record in
            let speech = try focus(containing: ["Start session", "button"], service: service, record: record)
            XCTAssertTrue(speech.localizedCaseInsensitiveContains("Five quiet minutes"))
            let next = try service.moveForward().utterance
            record("Next after action: \(next)")
            XCTAssertTrue(next.localizedCaseInsensitiveContains("Ready to start"), "The label and decorative icon must not add focus stops.")
            let previous = try service.moveBackward().utterance
            record("Previous returns to action: \(previous)")
            XCTAssertTrue(previous.localizedCaseInsensitiveContains("Start session"))

            activateVoiceOverFocus(in: app, service: service)
            XCTAssertTrue(element(label: "Session started", in: app).waitForExistence(timeout: 5))
            _ = try focus(containing: ["Session started"], service: service, record: record)
        }
    }

    @MainActor
    func testDisabledActionRowAnnouncesItsStateAndCannotActivate() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable action row", arguments: ["--disabled"]) { app, service, record in
            let action = app.buttons["wearable-action-row"]
            XCTAssertFalse(action.isEnabled)
            let speech = try focus(containing: ["Start session", "button"], service: service, record: record)
            assertDisabledSpeech(speech)
            activateVoiceOverFocus(in: app, service: service)
            XCTAssertTrue(element(label: "Ready to start", in: app).exists)
            XCTAssertFalse(element(label: "Session started", in: app).exists)
        }
    }

    @MainActor
    func testToggleAnnouncesAndChangesItsStateThroughVoiceOverActivation() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable toggle") { app, service, record in
            let initial = try focus(containing: ["Reminders", "A moment to pause"], service: service, record: record)
            XCTAssertTrue(words(in: initial).contains("on"))
            let next = try service.moveForward().utterance
            record("Next after toggle: \(next)")
            XCTAssertTrue(next.localizedCaseInsensitiveContains("Reminders on"), "The toggle's label and detail must form one control.")
            let previous = try service.moveBackward().utterance
            record("Previous returns to toggle: \(previous)")
            XCTAssertTrue(previous.localizedCaseInsensitiveContains("A moment to pause"))

            activateVoiceOverFocus(in: app, service: service)
            XCTAssertTrue(element(label: "Reminders off", in: app).waitForExistence(timeout: 5))
            let off = try service.currentSpeech().utterance
            record("Focused toggle after activation: \(off)")
            XCTAssertTrue(words(in: off).contains("off"))
            XCTAssertTrue(off.localizedCaseInsensitiveContains("Reminders"))

            activateVoiceOverFocus(in: app, service: service)
            XCTAssertTrue(element(label: "Reminders on", in: app).waitForExistence(timeout: 5))
            let on = try service.currentSpeech().utterance
            record("Focused toggle after second activation: \(on)")
            XCTAssertTrue(words(in: on).contains("on"))
        }
    }

    @MainActor
    func testDisabledToggleAnnouncesItsStateAndPreservesItsValue() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable toggle", arguments: ["--disabled"]) { app, service, record in
            XCTAssertFalse(app.switches["wearable-toggle"].isEnabled)
            let speech = try focus(containing: ["Reminders", "A moment to pause"], service: service, record: record)
            assertDisabledSpeech(speech)
            activateVoiceOverFocus(in: app, service: service)
            XCTAssertTrue(element(label: "Reminders on", in: app).exists)
            XCTAssertFalse(element(label: "Reminders off", in: app).exists)
        }
    }

    @MainActor
    func testValueStepperAdjustsUsingVoiceOverGesturesAndSpeaksTheNewValue() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable value stepper") { app, service, record in
            _ = try focus(containing: ["Duration", "15", "adjustable"], service: service, record: record)
            // With VoiceOver enabled and its adjustable element focused, these are VoiceOver
            // increment/decrement gestures. No direct tap of the visible +/- controls is used.
            app.swipeUp()
            assertStepperValue("20 min", in: app)
            let increased = try service.currentSpeech().utterance
            record("Focused value after VoiceOver swipe up: \(increased)")
            XCTAssertTrue(increased.contains("20"))
            app.swipeDown()
            assertStepperValue("15 min", in: app)
            let decreased = try service.currentSpeech().utterance
            record("Focused value after VoiceOver swipe down: \(decreased)")
            XCTAssertTrue(decreased.contains("15"))
        }
    }

    @MainActor
    func testValueStepperButtonActivationReportsItsUpdatedValueAtVoiceOverFocus() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable value stepper") { app, service, record in
            _ = try focus(containing: ["Increase Duration", "button"], service: service, record: record)
            activateVoiceOverFocus(in: app, service: service)
            assertStepperValue("20 min", in: app)
            let increased = try service.currentSpeech().utterance
            record("Focused increase control after activation: \(increased)")
            XCTAssertTrue(increased.localizedCaseInsensitiveContains("Increase Duration"))
            XCTAssertTrue(increased.contains("20"), "A VoiceOver user needs the changed value without leaving the focused adjustment button.")

            _ = try focus(containing: ["Decrease Duration", "button"], direction: .backward, service: service, record: record)
            activateVoiceOverFocus(in: app, service: service)
            assertStepperValue("15 min", in: app)
            let decreased = try service.currentSpeech().utterance
            record("Focused decrease control after activation: \(decreased)")
            XCTAssertTrue(decreased.contains("15"))
        }
    }

    @MainActor
    func testValueStepperButtonsSpeakTheCurrentFormattedValueAfterVoiceOverAdjustment() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable value stepper") { app, service, record in
            _ = try focus(containing: ["Duration", "15", "adjustable"], service: service, record: record)
            app.swipeUp()
            assertStepperValue("20 min", in: app)
            let increased = try focus(containing: ["Increase Duration", "button"], service: service, record: record)
            XCTAssertTrue(increased.localizedCaseInsensitiveContains("20 min"))
            let decreased = try focus(containing: ["Decrease Duration", "button"], direction: .backward,
                                      service: service, record: record)
            XCTAssertTrue(decreased.localizedCaseInsensitiveContains("20 min"))

            _ = try focus(containing: ["Duration", "20", "adjustable"], direction: .backward,
                          service: service, record: record)
            app.swipeDown()
            assertStepperValue("15 min", in: app)
            let restoredIncrease = try focus(containing: ["Increase Duration", "button"], service: service, record: record)
            XCTAssertTrue(restoredIncrease.localizedCaseInsensitiveContains("15 min"))
            let restoredDecrease = try focus(containing: ["Decrease Duration", "button"], direction: .backward,
                                            service: service, record: record)
            XCTAssertTrue(restoredDecrease.localizedCaseInsensitiveContains("15 min"))
        }
    }

    @MainActor
    func testValueStepperVoiceOverGesturesHonorBothBoundaries() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable value stepper", arguments: ["--at-minimum"]) { app, service, record in
            _ = try focus(containing: ["Duration", "1 min", "adjustable"], service: service, record: record)
            XCTAssertFalse(app.buttons["Decrease Duration"].isEnabled)
            app.swipeDown()
            assertStepperValue("1 min", in: app)
            record("Minimum after decrement gesture: \(try service.currentSpeech().utterance)")
            app.swipeUp()
            assertStepperValue("6 min", in: app)
            record("Minimum after increment gesture: \(try service.currentSpeech().utterance)")
        }
        try withVoiceOver(component: "Wearable value stepper", arguments: ["--at-maximum"]) { app, service, record in
            _ = try focus(containing: ["Duration", "60", "adjustable"], service: service, record: record)
            XCTAssertFalse(app.buttons["Increase Duration"].isEnabled)
            app.swipeUp()
            assertStepperValue("60 min", in: app)
            record("Maximum after increment gesture: \(try service.currentSpeech().utterance)")
            app.swipeDown()
            assertStepperValue("55 min", in: app)
            record("Maximum after decrement gesture: \(try service.currentSpeech().utterance)")
        }
    }

    @MainActor
    func testDisabledValueStepperAnnouncesItsStateAndIgnoresVoiceOverAdjustment() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable value stepper", arguments: ["--disabled"]) { app, service, record in
            let speech = try focus(containing: ["Duration", "15"], service: service, record: record)
            assertDisabledSpeech(speech)
            XCTAssertFalse(app.buttons["Decrease Duration"].isEnabled)
            XCTAssertFalse(app.buttons["Increase Duration"].isEnabled)
            app.swipeUp()
            assertStepperValue("15 min", in: app)
            app.swipeDown()
            assertStepperValue("15 min", in: app)
            record("Disabled value after both gestures: \(try service.currentSpeech().utterance)")
        }
    }

    @available(watchOS 27.0, *)
    @MainActor
    private func withVoiceOver(
        component: String,
        arguments: [String] = [],
        body: (XCUIApplication, XCUIVoiceOverService, (String) -> Void) throws -> Void
    ) throws {
        let app = XCUIApplication()
        app.launchArguments = ["--component", component, "--controls-only", "-AppleLanguages", "(en)", "-AppleLocale", "en_US"] + arguments
        let service = XCUIDevice.shared.voiceOverService
        let initiallyEnabled = service.isEnabled
        var evidence = ["Component: \(component)", "Fixture: \(arguments)", "VoiceOver initially enabled: \(initiallyEnabled)"]
        defer {
            do {
                if service.isEnabled != initiallyEnabled {
                    if initiallyEnabled { try service.enable() } else { try service.disable() }
                }
                XCTAssertEqual(service.isEnabled, initiallyEnabled, "Restore the initial guest VoiceOver setting.")
            } catch {
                evidence.append("VoiceOver restoration failed: \(error)")
                XCTFail("Could not restore guest VoiceOver: \(error)")
            }
            let speech = XCTAttachment(string: evidence.joined(separator: "\n"))
            speech.name = "Guest VoiceOver utterances — \(component) \(arguments.joined(separator: " "))"
            speech.lifetime = .keepAlways
            add(speech)
            let hierarchy = XCTAttachment(string: app.debugDescription)
            hierarchy.name = "Guest accessibility hierarchy — \(component)"
            hierarchy.lifetime = .keepAlways
            add(hierarchy)
            app.terminate()
        }
        app.launch()
        do {
            if !service.isEnabled { try service.enable() }
            guard service.isEnabled else { throw VoiceOverVerificationError.serviceDidNotEnable }
            evidence.append("Guest VoiceOver enabled: true")
            try body(app, service) { evidence.append($0) }
        } catch {
            evidence.append("Verification failed: \(error)")
            // A missing daemon, unavailable speech, or navigation failure is a failed check,
            // not a passing test or an availability skip on a supported runtime.
            throw error
        }
    }

    @available(watchOS 27.0, *)
    @MainActor
    private func focus(
        containing fragments: [String],
        direction: FocusDirection = .forward,
        service: XCUIVoiceOverService,
        record: (String) -> Void
    ) throws -> String {
        for attempt in 0..<8 {
            let speech: String
            if attempt == 0 {
                speech = try service.currentSpeech().utterance
            } else {
                speech = try (direction == .forward ? service.moveForward() : service.moveBackward()).utterance
            }
            record("VoiceOver focus \(attempt): \(speech)")
            if fragments.allSatisfy({ speech.localizedCaseInsensitiveContains($0) }) { return speech }
        }
        throw VoiceOverVerificationError.focusNotFound(fragments)
    }

    @available(watchOS 27.0, *)
    @MainActor
    private func activateVoiceOverFocus(in app: XCUIApplication, service: XCUIVoiceOverService) {
        XCTAssertTrue(service.isEnabled)
        // Double-tap a screen coordinate, not the target XCUIElement: VoiceOver must route
        // this gesture to the element established by the preceding speech/focus traversal.
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).doubleTap()
    }

    @MainActor
    private func assertStepperValue(_ value: String, in app: XCUIApplication) {
        let summary = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label == %@ AND value == %@", "Duration", value)).firstMatch
        XCTAssertTrue(summary.waitForExistence(timeout: 5), "Expected the accessible value \(value).")
    }

    @MainActor
    private func element(label: String, in app: XCUIApplication) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
    }

    private func assertDisabledSpeech(_ speech: String) {
        XCTAssertTrue(["dimmed", "disabled", "unavailable", "not enabled"].contains { speech.localizedCaseInsensitiveContains($0) },
                      "VoiceOver must communicate that the control is disabled: \(speech)")
    }

    private func words(in speech: String) -> [String] {
        speech.lowercased().split(whereSeparator: { !$0.isLetter }).map(String.init)
    }

    private func requiresVoiceOverService() -> XCTSkip {
        XCTSkip("Actual guest VoiceOver automation requires watchOS 27 or newer; older OSes need on-device verification.")
    }
}

private enum VoiceOverVerificationError: Error {
    case serviceDidNotEnable
    case focusNotFound([String])
}

private enum FocusDirection {
    case forward
    case backward
}
#else
final class WatchControlsVoiceOverTests: XCTestCase {
    func testVoiceOverVerificationRequiresTheWatchOS27SDK() throws {
        throw XCTSkip("Guest VoiceOver verification requires Xcode 27 with Swift 6.4 and the watchOS 27 SDK; existing watchOS 9 controls remain supported.")
    }
}
#endif
