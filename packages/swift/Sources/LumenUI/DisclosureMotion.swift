#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// How an inline disclosure body opens and closes, like the web panels that ease their height and
/// fade in over the standard duration. The container's layout and spacing follow the open state
/// whether a tap or the owner's binding changes it, and the body fades in or out. Reduce Motion
/// snaps both. Changes inside an open body keep their own animation.
struct LumenDisclosureMotion: Equatable {
    let animates: Bool
    let duration: Double

    static func resolve(reduceMotion: Bool, intensity: LumenMotionIntensity) -> Self {
        Self(animates: !reduceMotion, duration: reduceMotion ? 0 : intensity.seconds(.standard))
    }

    /// The layout animation for an open-state change. SwiftUI retargets it from the current frame,
    /// so a reversal mid-way turns back without a jump.
    var animation: Animation? {
        animates ? LumenMotion.standardEasing.animation(duration: duration) : nil
    }

    /// The body's insertion and removal: a fade, or nothing under Reduce Motion.
    var transition: AnyTransition { animates ? .opacity : .identity }

    /// Runs a component's own toggle in this animation, so the host's layout around the
    /// disclosure moves with it. `lumenDisclosureMotion` covers changes from a binding.
    static func toggle(reduceMotion: Bool, intensity: LumenMotionIntensity, _ change: () -> Void) {
        withAnimation(resolve(reduceMotion: reduceMotion, intensity: intensity).animation, change)
    }
}

/// Animates a disclosure container's layout and spacing when `expanded` changes, and nothing else.
private struct LumenDisclosureMotionModifier<Value: Equatable>: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var intensity
    let expanded: Value

    func body(content: Content) -> some View {
        content.animation(LumenDisclosureMotion.resolve(reduceMotion: reduceMotion, intensity: intensity).animation,
                          value: expanded)
    }
}

/// The disclosure body's fade; apply it as the conditional body's outermost modifier.
private struct LumenDisclosureBodyTransition: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var intensity

    func body(content: Content) -> some View {
        content.transition(LumenDisclosureMotion.resolve(reduceMotion: reduceMotion, intensity: intensity).transition)
    }
}

extension View {
    /// Animates this container's layout when `expanded` changes, from a tap or a controlled binding.
    func lumenDisclosureMotion<Value: Equatable>(_ expanded: Value) -> some View {
        modifier(LumenDisclosureMotionModifier(expanded: expanded))
    }

    /// Fades a disclosure body in and out inside a container using `lumenDisclosureMotion`.
    func lumenDisclosureBody() -> some View {
        modifier(LumenDisclosureBodyTransition())
    }
}
#endif
