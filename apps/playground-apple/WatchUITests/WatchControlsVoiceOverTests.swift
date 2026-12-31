import XCTest

#if compiler(>=6.4)
import XCUIAutomation

final class WatchControlsVoiceOverTests: XCTestCase {
    @MainActor
    func testVoiceOverRoutesOffTargetDoubleTapToTheFocusedAction() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        // Calibrate the runtime with a native SwiftUI NavigationLink first. On the watchOS 27
        // simulator, guest VoiceOver resolves the double tap as Activate but performs it as a
        // press at the gesture location, so an off-target double tap reaches no control at all.
        var nativeLinkActivated = false
        try withVoiceOver(component: nil) { app, service, record in
            let link = app.buttons["Focus session"]
            let label = app.staticTexts["Components"]
            _ = try focus(containing: ["Focus session", "button"], service: service, record: record)
            let offTarget = label.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
            record("Native off-target point: \(offTarget.screenPoint); link frame: \(link.frame)")
            guard !link.frame.contains(offTarget.screenPoint) else {
                XCTFail("The calibration gesture must land outside the focused native link.")
                return
            }
            offTarget.doubleTap()
            nativeLinkActivated = app.buttons["Start session"].waitForExistence(timeout: 5)
            record("Native NavigationLink activated by an off-target double tap: \(nativeLinkActivated)")
        }
        guard nativeLinkActivated else {
            throw XCTSkip("""
                Guest VoiceOver on this runtime did not route an off-target double tap to a focused native \
                NavigationLink, so off-target routing cannot be verified for Lumen controls here. On-target \
                VoiceOver activation is verified by the action row, toggle, and value stepper tests.
                """)
        }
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
            record("Speech after blank-space double tap: \(try recordedSpeech(service: service))")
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
            let next = try moveToNeighbor(.forward, service: service, record: record)
            record("Next after action: \(next)")
            XCTAssertTrue(next.localizedCaseInsensitiveContains("Ready to start"), "The label and decorative icon must not add focus stops.")
            let previous = try moveToNeighbor(.backward, service: service, record: record)
            record("Previous returns to action: \(previous)")
            XCTAssertTrue(previous.localizedCaseInsensitiveContains("Start session"))

            activateVoiceOverFocus(on: app.buttons["wearable-action-row"], service: service, record: record)
            let status = "Session started"
            XCTAssertTrue(element(label: status, in: app).waitForExistence(timeout: 5))
            // The label can update before guest VoiceOver finishes handling the gesture.
            let speechAfterTap = try latestSpeech(service: service, record: record) {
                $0.localizedCaseInsensitiveContains(status)
            }
            if speechAfterTap.localizedCaseInsensitiveContains(status) { return }

            do {
                _ = try focus(containing: [status], service: service, record: record)
            } catch let error as NSError where Self.isUnsentVoiceOverCommand(error) {
                // A move still failed after reversing direction. Reconnect VoiceOver once.
                // Keep the running app and its state, and never replay the activation.
                record("VoiceOver stopped accepting moves after activation. Reconnecting to read the result.")
                try service.disable()
                try service.enable()
                guard service.isEnabled else { throw VoiceOverVerificationError.serviceDidNotEnable }
                XCTAssertTrue(element(label: status, in: app).exists)
                _ = try focus(containing: [status], service: service, record: record)
            }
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
            activateVoiceOverFocus(on: action, service: service, record: record)
            XCTAssertFalse(element(label: "Session started", in: app).waitForExistence(timeout: 3))
            XCTAssertTrue(element(label: "Ready to start", in: app).exists)
        }
    }

    @MainActor
    func testToggleAnnouncesAndChangesItsStateThroughVoiceOverActivation() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable toggle") { app, service, record in
            let initial = try focus(containing: ["Reminders", "A moment to pause"], service: service, record: record)
            XCTAssertTrue(words(in: initial).contains("on"))
            let next = try moveToNeighbor(.forward, service: service, record: record)
            record("Next after toggle: \(next)")
            XCTAssertTrue(next.localizedCaseInsensitiveContains("Reminders on"), "The toggle's label and detail must form one control.")
            let previous = try moveToNeighbor(.backward, service: service, record: record)
            record("Previous returns to toggle: \(previous)")
            XCTAssertTrue(previous.localizedCaseInsensitiveContains("A moment to pause"))

            let toggle = app.switches["wearable-toggle"]
            activateVoiceOverFocus(on: toggle, service: service, record: record)
            XCTAssertTrue(element(label: "Reminders off", in: app).waitForExistence(timeout: 5))
            let off = try rereadActivatedToggle(state: "off", status: "Reminders off", service: service, record: record)
            XCTAssertTrue(words(in: off).contains("off"), "VoiceOver must expose the toggle's new state.")
            XCTAssertFalse(words(in: off).contains("on"))
            XCTAssertTrue(off.localizedCaseInsensitiveContains("Reminders"))
            XCTAssertTrue(off.localizedCaseInsensitiveContains("A moment to pause"))

            activateVoiceOverFocus(on: toggle, service: service, record: record)
            XCTAssertTrue(element(label: "Reminders on", in: app).waitForExistence(timeout: 5))
            let on = try rereadActivatedToggle(state: "on", status: "Reminders on", service: service, record: record)
            XCTAssertTrue(words(in: on).contains("on"), "VoiceOver must expose the toggle's new state.")
            XCTAssertFalse(words(in: on).contains("off"))
        }
    }

    /// Rereads the toggle that VoiceOver focused when it was activated.
    ///
    /// Guest VoiceOver on the watchOS 27 simulator speaks nothing after a switch changes, whether
    /// the press lands on the native track or on the label, so the immediate speech is recorded as
    /// evidence only. Reaching the status that follows the toggle in one move proves that focus
    /// stayed on the toggle, and moving back rereads the toggle with its current state.
    @available(watchOS 27.0, *)
    @MainActor
    private func rereadActivatedToggle(
        state: String,
        status: String,
        service: XCUIVoiceOverService,
        record: (String) -> Void
    ) throws -> String {
        _ = try latestSpeech(service: service, record: record, timeout: 2) { self.words(in: $0).contains(state) }
        let next = try moveToNeighbor(.forward, service: service, record: record)
        record("Next after activation: \(next)")
        XCTAssertTrue(next.localizedCaseInsensitiveContains(status), "VoiceOver focus must stay on the activated toggle.")
        let toggle = try moveToNeighbor(.backward, service: service, record: record)
        record("Toggle reread after activation: \(toggle)")
        return toggle
    }

    @MainActor
    func testDisabledToggleAnnouncesItsStateAndPreservesItsValue() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable toggle", arguments: ["--disabled"]) { app, service, record in
            let toggle = app.switches["wearable-toggle"]
            XCTAssertFalse(toggle.isEnabled)
            let speech = try focus(containing: ["Reminders", "A moment to pause"], service: service, record: record)
            assertDisabledSpeech(speech)
            activateVoiceOverFocus(on: toggle, service: service, record: record)
            XCTAssertFalse(element(label: "Reminders off", in: app).waitForExistence(timeout: 3))
            XCTAssertTrue(element(label: "Reminders on", in: app).exists)
        }
    }

    @MainActor
    func testValueStepperAdjustsUsingVoiceOverGesturesAndSpeaksTheNewValue() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable value stepper") { app, service, record in
            _ = try focus(containing: ["Duration", "15", "adjustable"], service: service, record: record)
            // Capture the announcement before waiting on the accessibility hierarchy. Guest
            // VoiceOver can briefly report no speech or still be speaking the previous value.
            swipeStepper(.up, in: app)
            let increased = try latestSpeech(service: service, record: record) { $0.contains("20 min") }
            assertStepperValue("20 min", in: app)
            XCTAssertTrue(increased.contains("20 min"), "VoiceOver must announce the increment at the current focus.")
            swipeStepper(.down, in: app)
            let decreased = try latestSpeech(service: service, record: record) { $0.contains("15 min") }
            assertStepperValue("15 min", in: app)
            XCTAssertTrue(decreased.contains("15 min"), "VoiceOver must announce the decrement at the current focus.")
        }
    }

    @MainActor
    func testValueStepperButtonActivationReportsItsUpdatedValueAtVoiceOverFocus() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable value stepper") { app, service, record in
            _ = try focus(containing: ["Increase Duration", "button"], service: service, record: record)
            activateVoiceOverFocus(on: app.buttons["Increase Duration"], service: service, record: record)
            assertStepperValue("20 min", in: app)
            let increased = try latestSpeech(service: service, record: record) { $0.contains("20 min") }
            XCTAssertTrue(increased.contains("20 min"),
                          "A VoiceOver user needs the changed value without leaving the focused adjustment button.")
            // One move back reaches the decrease button only if activation kept focus on increase.
            let previous = try moveToNeighbor(.backward, service: service, record: record)
            record("Previous after increase activation: \(previous)")
            XCTAssertTrue(previous.localizedCaseInsensitiveContains("Decrease Duration"),
                          "VoiceOver focus must stay on the activated increase button.")
            XCTAssertTrue(previous.localizedCaseInsensitiveContains("20 min"))

            activateVoiceOverFocus(on: app.buttons["Decrease Duration"], service: service, record: record)
            assertStepperValue("15 min", in: app)
            let decreased = try latestSpeech(service: service, record: record) { $0.contains("15 min") }
            XCTAssertTrue(decreased.contains("15 min"),
                          "A VoiceOver user needs the changed value without leaving the focused adjustment button.")
            let next = try moveToNeighbor(.forward, service: service, record: record)
            record("Next after decrease activation: \(next)")
            XCTAssertTrue(next.localizedCaseInsensitiveContains("Increase Duration"),
                          "VoiceOver focus must stay on the activated decrease button.")
            XCTAssertTrue(next.localizedCaseInsensitiveContains("15 min"))
        }
    }

    @MainActor
    func testValueStepperButtonsSpeakTheCurrentFormattedValueAfterVoiceOverAdjustment() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable value stepper") { app, service, record in
            try focusStepper(value: "15 min", service: service, record: record)
            swipeStepper(.up, in: app)
            assertStepperValue("20 min", in: app)
            let increased = try focus(containing: ["Increase Duration", "button"], service: service, record: record)
            XCTAssertTrue(increased.localizedCaseInsensitiveContains("20 min"))
            let decreased = try focus(containing: ["Decrease Duration", "button"], direction: .backward,
                                      service: service, record: record)
            XCTAssertTrue(decreased.localizedCaseInsensitiveContains("20 min"))

            try focusStepper(value: "20 min", direction: .backward, service: service, record: record)
            swipeStepper(.down, in: app)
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
            swipeStepper(.down, in: app)
            assertStepperValue("1 min", in: app)
            record("Minimum after decrement gesture: \(try recordedSpeech(service: service))")
            swipeStepper(.up, in: app)
            assertStepperValue("6 min", in: app)
            record("Minimum after increment gesture: \(try recordedSpeech(service: service))")
        }
        try withVoiceOver(component: "Wearable value stepper", arguments: ["--at-maximum"]) { app, service, record in
            _ = try focus(containing: ["Duration", "60", "adjustable"], service: service, record: record)
            XCTAssertFalse(app.buttons["Increase Duration"].isEnabled)
            swipeStepper(.up, in: app)
            assertStepperValue("60 min", in: app)
            record("Maximum after increment gesture: \(try recordedSpeech(service: service))")
            swipeStepper(.down, in: app)
            assertStepperValue("55 min", in: app)
            record("Maximum after decrement gesture: \(try recordedSpeech(service: service))")
        }
    }

    @MainActor
    func testDisabledValueStepperAnnouncesItsStateAndIgnoresVoiceOverAdjustment() throws {
        guard #available(watchOS 27.0, *) else { throw requiresVoiceOverService() }
        try withVoiceOver(component: "Wearable value stepper", arguments: ["--disabled"]) { app, service, record in
            // Focus the adjustable value itself; the buttons also speak "Duration 15 min".
            let speech = try focus(containing: ["Duration", "15 min"], excluding: ["Increase", "Decrease"],
                                   service: service, record: record)
            assertDisabledSpeech(speech)
            XCTAssertFalse(app.buttons["Decrease Duration"].isEnabled)
            XCTAssertFalse(app.buttons["Increase Duration"].isEnabled)
            swipeStepper(.up, in: app)
            assertStepperValue("15 min", in: app)
            swipeStepper(.down, in: app)
            assertStepperValue("15 min", in: app)
            record("Disabled value after both gestures: \(try recordedSpeech(service: service))")
        }
    }

    /// Launches one controls-only fixture, or the native catalog when `component` is nil.
    @available(watchOS 27.0, *)
    @MainActor
    private func withVoiceOver(
        component: String?,
        arguments: [String] = [],
        body: (XCUIApplication, XCUIVoiceOverService, (String) -> Void) throws -> Void
    ) throws {
        let app = XCUIApplication()
        let fixture = component.map { ["--component", $0, "--controls-only"] } ?? []
        app.launchArguments = fixture + ["-AppleLanguages", "(en)", "-AppleLocale", "en_US"] + arguments
        let component = component ?? "Native catalog"
        let service = XCUIDevice.shared.voiceOverService
        let initiallyEnabled = service.isEnabled
        var evidence = ["Component: \(component)", "Fixture: \(arguments)", "VoiceOver initially enabled: \(initiallyEnabled)"]
        // Attachments are kept in the result bundle; the console copy shows each step in the CI log.
        func record(_ line: String) {
            evidence.append(line)
            NSLog("[VoiceOver %@] %@", component, line)
        }
        defer {
            do {
                if service.isEnabled != initiallyEnabled {
                    if initiallyEnabled { try service.enable() } else { try service.disable() }
                }
                XCTAssertEqual(service.isEnabled, initiallyEnabled, "Restore the initial guest VoiceOver setting.")
            } catch {
                record("VoiceOver restoration failed: \(error)")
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
            try startVoiceOver(app: app, service: service, record: record)
            record("Guest VoiceOver enabled: true")
            try body(app, service, record)
        } catch {
            record("Verification failed: \(error)")
            // A missing daemon, unavailable speech, or navigation failure is a failed check,
            // not a passing test or an availability skip on a supported runtime.
            throw error
        }
    }

    /// Enables guest VoiceOver and waits until it accepts navigation.
    ///
    /// On the watchOS 27 simulator the first move after VoiceOver starts can fail with "Failed to
    /// send moveForward command", and resending it does not help. Either the session cannot take
    /// commands, or its first focus is the last element and VoiceOver refuses to move past it.
    /// This runs before the test touches the app, and every test begins with a focus search, so
    /// a move here only changes where that search starts. A session that moves in neither
    /// direction is replaced by restarting VoiceOver and relaunching the app.
    @available(watchOS 27.0, *)
    @MainActor
    private func startVoiceOver(
        app: XCUIApplication,
        service: XCUIVoiceOverService,
        record: (String) -> Void
    ) throws {
        var session = 1
        while true {
            do {
                if !service.isEnabled { try service.enable() }
            } catch let error as NSError where Self.isVoiceOverEnableTimeout(error)
                && session < Self.voiceOverSessionAttempts {
                // The guest may finish enabling after XCTest times out. Allow it to settle,
                // then recheck its state and probe navigation within the same session budget.
                record("VoiceOver session \(session) timed out while enabling. Retrying setup.")
                RunLoop.current.run(until: Date().addingTimeInterval(Self.voiceOverCommandRetryDelay))
                session += 1
                continue
            }
            guard service.isEnabled else { throw VoiceOverVerificationError.serviceDidNotEnable }
            do {
                try probeNavigation(session: session, service: service, record: record)
                return
            } catch let error as NSError where Self.isUnsentVoiceOverCommand(error)
                && session < Self.voiceOverSessionAttempts {
                record("VoiceOver session \(session) moved in neither direction; restarting VoiceOver and the app")
                try service.disable()
                app.terminate()
                app.launch()
                session += 1
            }
        }
    }

    /// Moves VoiceOver once, backward when it refuses to move forward from its first focus.
    ///
    /// Each refused command takes seconds to fail. The forward move is resent after pauses, but
    /// the backward move is sent once, so a session that takes no commands is replaced quickly.
    @available(watchOS 27.0, *)
    @MainActor
    private func probeNavigation(session: Int, service: XCUIVoiceOverService, record: (String) -> Void) throws {
        for direction in [FocusDirection.forward, .backward] {
            do {
                let speech = try direction == .forward
                    ? move(direction, service: service, record: record)
                    : send(direction, service: service)
                record("VoiceOver session \(session) moved \(direction): \(speech)")
                return
            } catch let error as XCUIVoiceOverService.Error where error.code == .noSpeech {
                record("VoiceOver session \(session) moved \(direction) but has not spoken yet")
                return
            } catch let error as NSError where Self.isUnsentVoiceOverCommand(error) && direction == .forward {
                record("VoiceOver session \(session) refused to move forward; trying backward")
            }
        }
    }

    /// Moves VoiceOver focus until its speech contains every fragment and no exclusion.
    ///
    /// VoiceOver may already sit past the target when the search starts: its initial focus can
    /// move before the "VoiceOver on" announcement finishes. When a move repeats the previous
    /// utterance, or VoiceOver refuses to send it, focus is at a boundary, so the search reverses
    /// once instead of stalling there.
    @available(watchOS 27.0, *)
    @MainActor
    private func focus(
        containing fragments: [String],
        excluding exclusions: [String] = [],
        direction initialDirection: FocusDirection = .forward,
        service: XCUIVoiceOverService,
        record: (String) -> Void
    ) throws -> String {
        var direction = initialDirection
        var previous: String?
        var reversed = false
        for attempt in 0..<12 {
            let speech: String
            do {
                if attempt == 0 {
                    speech = try currentOrNextSpeech(direction: direction, service: service, record: record)
                } else {
                    speech = try move(direction, service: service, record: record)
                }
            } catch let error as NSError where Self.isUnsentVoiceOverCommand(error) && !reversed {
                direction = direction.reversed
                reversed = true
                record("VoiceOver refused to move at a boundary; searching \(direction)")
                continue
            }
            record("VoiceOver focus \(attempt) (\(direction)): \(speech)")
            if fragments.allSatisfy({ speech.localizedCaseInsensitiveContains($0) }),
               !exclusions.contains(where: { speech.localizedCaseInsensitiveContains($0) }) {
                return speech
            }
            if attempt > 0, speech == previous, !reversed, !speech.localizedCaseInsensitiveContains("VoiceOver on") {
                direction = direction.reversed
                reversed = true
                record("VoiceOver focus repeated at a boundary; searching \(direction)")
            }
            previous = speech
        }
        throw VoiceOverVerificationError.focusNotFound(fragments)
    }

    /// Reads the focused element's speech, or moves once when VoiceOver has not spoken yet.
    @available(watchOS 27.0, *)
    @MainActor
    private func currentOrNextSpeech(
        direction: FocusDirection,
        service: XCUIVoiceOverService,
        record: (String) -> Void
    ) throws -> String {
        do {
            return try service.currentSpeech().utterance
        } catch let error as XCUIVoiceOverService.Error where error.code == .noSpeech {
            record("No VoiceOver speech before navigation; moving \(direction) to produce speech")
            return try move(direction, service: service, record: record)
        }
    }

    /// Moves VoiceOver focus once and returns the newly focused element's speech.
    ///
    /// Guest VoiceOver on the watchOS 27 simulator can report itself enabled before it accepts
    /// navigation. The first move then fails with "Failed to send moveForward command" before any
    /// gesture reaches the app. A command that was not sent leaves focus where it was, so it is
    /// resent after a pause. Every caller still checks the speech it gets back, so a move that
    /// went through twice fails its assertion. Any other error, and a send failure that outlasts
    /// the retries, fails the test. `startVoiceOver` replaces a session that takes no commands.
    @available(watchOS 27.0, *)
    @MainActor
    private func move(
        _ direction: FocusDirection,
        service: XCUIVoiceOverService,
        record: (String) -> Void,
        retryDelays: [TimeInterval] = [2, 2]
    ) throws -> String {
        for (index, delay) in retryDelays.enumerated() {
            do {
                return try send(direction, service: service)
            } catch let error as NSError where Self.isUnsentVoiceOverCommand(error) {
                record("VoiceOver did not accept the \(direction) move on attempt \(index + 1): \(error.localizedDescription)")
                RunLoop.current.run(until: Date().addingTimeInterval(delay))
            }
        }
        return try send(direction, service: service)
    }

    /// Focus searches use a refused move to detect a boundary. When the test expects a
    /// neighbor, allow up to 20 seconds of pauses for the simulator to accept the command.
    @available(watchOS 27.0, *)
    @MainActor
    private func moveToNeighbor(
        _ direction: FocusDirection,
        service: XCUIVoiceOverService,
        record: (String) -> Void
    ) throws -> String {
        try move(direction, service: service, record: record, retryDelays: [2, 4, 6, 8])
    }

    @available(watchOS 27.0, *)
    @MainActor
    private func send(_ direction: FocusDirection, service: XCUIVoiceOverService) throws -> String {
        try (direction == .forward ? service.moveForward() : service.moveBackward()).utterance
    }

    private static let voiceOverCommandRetryDelay: TimeInterval = 2
    private static let voiceOverSessionAttempts = 3

    private static func isVoiceOverEnableTimeout(_ error: NSError) -> Bool {
        error.domain == "com.apple.dt.XCTest.XCTFuture"
            && error.code == 1000
            && error.localizedDescription == "Timed out while enabling VoiceOver."
    }

    /// The accessibility automation error for a navigation command that never reached VoiceOver.
    private static func isUnsentVoiceOverCommand(_ error: NSError) -> Bool {
        error.domain == "AXVoiceOverAutomationErrorDomain" && error.code == 3
    }

    /// Returns VoiceOver's latest utterance once it satisfies `expectation`, or the last one read
    /// when the timeout ends. Speech that follows an activation can arrive after the UI updates,
    /// and VoiceOver reports no speech at all until it starts speaking; an empty result means it
    /// stayed silent for the whole timeout.
    @available(watchOS 27.0, *)
    @MainActor
    private func latestSpeech(
        service: XCUIVoiceOverService,
        record: (String) -> Void,
        timeout: TimeInterval = 5,
        until expectation: (String) -> Bool
    ) throws -> String {
        let deadline = Date().addingTimeInterval(timeout)
        var speech = try speechIfAvailable(service: service)
        while !expectation(speech), Date() < deadline {
            RunLoop.current.run(until: Date().addingTimeInterval(0.25))
            speech = try speechIfAvailable(service: service)
        }
        record("Latest VoiceOver speech: \(speech.isEmpty ? "<none>" : speech)")
        return speech
    }

    /// VoiceOver can start announcing the new element while focus is still moving.
    /// Require three matching reads before sending the single adjustment gesture.
    @available(watchOS 27.0, *)
    @MainActor
    private func focusStepper(
        value: String,
        direction: FocusDirection = .forward,
        service: XCUIVoiceOverService,
        record: (String) -> Void
    ) throws {
        let fragments = ["Duration", value, "adjustable"]
        _ = try focus(containing: fragments, direction: direction, service: service, record: record)
        var previous: String?
        var steadyReads = 0
        let speech = try latestSpeech(service: service, record: record) { speech in
            let matches = fragments.allSatisfy { speech.localizedCaseInsensitiveContains($0) }
            if speech != previous { steadyReads = 0 }
            steadyReads = matches ? steadyReads + 1 : 0
            previous = speech
            return steadyReads >= 3
        }
        guard steadyReads >= 3 else { throw VoiceOverVerificationError.focusDidNotSettle(fragments, lastSpeech: speech) }
    }

    /// Returns VoiceOver's latest utterance for the evidence log, or "<none>" when it stayed silent.
    /// VoiceOver may say nothing after a gesture that changes nothing, such as one on a disabled
    /// control or at a limit; the tests assert the control's value, not this speech.
    @available(watchOS 27.0, *)
    @MainActor
    private func recordedSpeech(service: XCUIVoiceOverService) throws -> String {
        let speech = try speechIfAvailable(service: service)
        return speech.isEmpty ? "<none>" : speech
    }

    @available(watchOS 27.0, *)
    @MainActor
    private func speechIfAvailable(service: XCUIVoiceOverService) throws -> String {
        do {
            return try service.currentSpeech().utterance
        } catch let error as XCUIVoiceOverService.Error where error.code == .noSpeech {
            return ""
        }
    }

    /// Performs the VoiceOver activation gesture on the control that VoiceOver already focuses.
    ///
    /// With VoiceOver on, the synthesized double tap goes to VoiceOver, not to the app: a single
    /// tap only moves focus, and VoiceOver resolves the double tap as its Activate command. On the
    /// watchOS 27 simulator, Activate presses the gesture location rather than the focused
    /// element, so the gesture must land on the focused control. Callers assert exactly one state
    /// change, which also rules out a direct double tap that would activate the control twice.
    /// `testVoiceOverRoutesOffTargetDoubleTapToTheFocusedAction` covers off-target routing.
    @available(watchOS 27.0, *)
    @MainActor
    private func activateVoiceOverFocus(
        on control: XCUIElement,
        service: XCUIVoiceOverService,
        record: (String) -> Void
    ) {
        XCTAssertTrue(service.isEnabled)
        let target = control.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        record("VoiceOver double tap at \(target.screenPoint) on \(control.label) \(control.frame)")
        target.doubleTap()
    }

    private enum StepperSwipe { case up, down }

    /// A full-app swipe starts or ends inside the status bar on the watch simulator.
    /// Keep the same one-finger flick speed in the middle of the screen, between the
    /// adjustment buttons. Send exactly one gesture while VoiceOver focuses the value.
    @MainActor
    private func swipeStepper(_ direction: StepperSwipe, in app: XCUIApplication) {
        let upper = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.3))
        let lower = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7))
        let (start, end) = direction == .up ? (lower, upper) : (upper, lower)
        start.press(forDuration: 0, thenDragTo: end, withVelocity: 1000, thenHoldForDuration: 0)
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
    case focusDidNotSettle([String], lastSpeech: String)
}

private enum FocusDirection {
    case forward
    case backward

    var reversed: FocusDirection { self == .forward ? .backward : .forward }
}
#else
final class WatchControlsVoiceOverTests: XCTestCase {
    func testVoiceOverVerificationRequiresTheWatchOS27SDK() throws {
        throw XCTSkip("Guest VoiceOver verification requires Xcode 27 with Swift 6.4 and the watchOS 27 SDK; existing watchOS 9 controls remain supported.")
    }
}
#endif
