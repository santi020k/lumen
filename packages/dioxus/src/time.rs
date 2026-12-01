//! Portable timers for components that wait, such as toasts, timers, and rolling text.

use std::time::Duration;

/// Waits for `duration` on any Dioxus renderer.
///
/// Uses Tokio on desktop, mobile, and Dioxus Native, which run inside a Tokio runtime, and
/// browser timers on the web.
pub async fn sleep(duration: Duration) {
    #[cfg(not(target_family = "wasm"))]
    tokio::time::sleep(duration).await;

    #[cfg(target_family = "wasm")]
    gloo_timers::future::sleep(duration).await;
}
