//! `DotWave`: an audio player whose wave is dots.
// cspell:words Escuchar

use dioxus::prelude::*;

use super::DotTone;
use super::dot_canvas::{DotCanvas, use_dot_canvas};
use super::shared::{is_blank, js_number, js_round};
use crate::Icon;
use crate::class::compose;
use crate::icons::lucide;
use crate::inputs::number_field_host::use_scripting;
use crate::navigation::util::format_template;

/// More peaks than this are left out.
const PEAK_LIMIT: usize = 4000;

/// Copy for a [`DotWave`]. A blank text falls back to the default.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DotWaveLabels {
    /// Name of the button while the sound plays.
    pub pause: String,
    /// Name of the button while the sound rests.
    pub play: String,
    /// Text of the position, with `{current}` and `{duration}`.
    pub position: String,
    /// Name of the position control.
    pub seek: String,
}

impl Default for DotWaveLabels {
    fn default() -> Self {
        Self {
            pause: "Pause".into(),
            play: "Play".into(),
            position: "{current} of {duration}".into(),
            seek: "Position".into(),
        }
    }
}

impl DotWaveLabels {
    /// Replaces blank texts with the default copy.
    fn resolved(self) -> Self {
        let defaults = Self::default();
        let pick = |own: String, default: String| if is_blank(&own) { default } else { own };

        Self {
            pause: pick(self.pause, defaults.pause),
            play: pick(self.play, defaults.play),
            position: pick(self.position, defaults.position),
            seek: pick(self.seek, defaults.seek),
        }
    }
}

/// How much of the sound a [`DotWave`] loads before it plays.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotWavePreload {
    /// As much as the browser likes.
    Auto,
    /// Only the length.
    #[default]
    Metadata,
    /// Nothing.
    None,
}

impl DotWavePreload {
    /// The `preload` attribute value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Auto => "auto",
            Self::Metadata => "metadata",
            Self::None => "none",
        }
    }
}

/// Peaks as they travel in the page: clamped to 0..=1, with two decimals each.
fn format_peaks(peaks: &[f64]) -> Option<String> {
    let peaks: Vec<String> = peaks
        .iter()
        .take(PEAK_LIMIT)
        .map(|peak| {
            if peak.is_finite() {
                peak.clamp(0.0, 1.0)
            } else {
                0.0
            }
        })
        .map(|peak| js_number(js_round(peak * 100.0) / 100.0))
        .collect();

    (!peaks.is_empty()).then(|| peaks.join(" "))
}

/// Minutes and seconds, with hours only when there are any: `0:07`, `12:30`, `1:02:03`.
fn format_time(seconds: f64) -> String {
    let whole = if seconds.is_finite() {
        seconds.floor().max(0.0)
    } else {
        0.0
    };
    let hours = (whole / 3600.0).floor();
    let minutes = (whole % 3600.0 / 60.0).floor();
    let rest = whole % 60.0;

    if hours > 0.0 {
        format!("{hours}:{minutes:02}:{rest:02}")
    } else {
        format!("{minutes}:{rest:02}")
    }
}

/// Props for [`DotWave`].
#[derive(Props, Clone, PartialEq)]
pub struct DotWaveProps {
    /// Sound URL.
    #[props(into)]
    pub src: String,
    /// Names the sound, such as "Rain in the old town".
    #[props(into)]
    pub label: String,
    /// Length in seconds, to show it before the sound has loaded.
    #[props(default)]
    pub duration: f64,
    /// Loudness from 0 to 1 along the sound. Without it the browser downloads the sound to
    /// measure it.
    #[props(default)]
    pub peaks: Vec<f64>,
    /// How much of the sound loads before it plays.
    #[props(default)]
    pub preload: DotWavePreload,
    /// Color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Copy for the button and the position control.
    #[props(default)]
    pub labels: DotWaveLabels,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// An audio player whose wave is dots. The part you have heard is settled.
///
/// The button and the position control drive an `<audio>` element, so they need a browser or
/// webview. Dioxus Native has no audio element and shows them disabled.
#[component]
pub fn DotWave(props: DotWaveProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Wave));
    let native = use_scripting() == Some(false);
    let labels = props.labels.resolved();
    let duration = (props.duration.is_finite() && props.duration > 0.0).then_some(props.duration);
    let position = format_template(
        &labels.position,
        &[
            ("current", &format_time(0.0)),
            ("duration", &format_time(props.duration)),
        ],
    );
    let class = compose([Some("ui-dot-wave"), props.class.as_deref()]);

    rsx! {
        div {
            aria_label: props.label,
            class,
            "data-duration": duration.map(js_number),
            "data-pause-label": labels.pause,
            "data-peaks": format_peaks(&props.peaks),
            "data-play-label": labels.play.clone(),
            "data-position-label": labels.position,
            "data-slot": "dot-wave",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            role: "group",
            ..props.attributes,
            button {
                aria_label: labels.play,
                class: "ui-dot-wave__play",
                "data-slot": "dot-wave-play",
                disabled: native,
                r#type: "button",
                Icon { class: "ui-dot-wave__play-icon", icon: &lucide::PLAY }
                Icon { class: "ui-dot-wave__pause-icon", icon: &lucide::PAUSE }
            }
            div { class: "ui-dot-wave__track", "data-slot": "dot-wave-track",
                // The literal value stays in the template, so a new render never moves the control.
                input {
                    aria_label: labels.seek,
                    aria_valuetext: position.clone(),
                    class: "ui-dot-wave__seek",
                    "data-slot": "dot-wave-seek",
                    disabled: native,
                    max: js_number(duration.unwrap_or(1.0)),
                    min: "0",
                    step: "any",
                    r#type: "range",
                    value: "0",
                }
            }
            span { aria_hidden: "true", class: "ui-dot-wave__time", "data-slot": "dot-wave-time", "{position}" }
            audio {
                class: "ui-dot-wave__audio",
                controls: true,
                "data-slot": "dot-wave-audio",
                preload: props.preload.as_str(),
                src: props.src,
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{DotWave, DotWaveLabels, PEAK_LIMIT, format_peaks, format_time};
    use crate::inputs::number_field_host::set_scripting_for_tests;
    use dioxus::prelude::*;

    #[test]
    fn times_show_hours_only_when_there_are_any() {
        let times = [0.0, 7.9, 65.0, 750.0, 3723.0, 36_000.0].map(format_time);

        assert_eq!(
            times,
            ["0:00", "0:07", "1:05", "12:30", "1:02:03", "10:00:00"]
        );
        assert_eq!(format_time(-4.0), "0:00");
        assert_eq!(format_time(f64::NAN), "0:00");
        assert_eq!(format_time(f64::INFINITY), "0:00");
    }

    #[test]
    fn peaks_are_clamped_rounded_and_bounded() {
        assert_eq!(format_peaks(&[]), None);
        assert_eq!(
            format_peaks(&[0.0, 0.126, 1.0 / 3.0, 1.0, 7.0, -2.0, f64::NAN]).as_deref(),
            Some("0 0.13 0.33 1 1 0 0")
        );
        assert_eq!(
            format_peaks(&vec![0.5; PEAK_LIMIT + 9]).map(|peaks| peaks.split(' ').count()),
            Some(PEAK_LIMIT)
        );
    }

    #[test]
    fn blank_labels_fall_back_to_the_defaults() {
        let labels = DotWaveLabels {
            pause: "  ".into(),
            play: "Escuchar".into(),
            ..DotWaveLabels::default()
        }
        .resolved();

        assert_eq!(
            (labels.pause.as_str(), labels.play.as_str()),
            ("Pause", "Escuchar")
        );
    }

    #[test]
    fn native_disables_the_controls_it_cannot_run() {
        let render = |scripting| {
            set_scripting_for_tests(scripting);
            let html =
                dioxus_ssr::render_element(rsx! { DotWave { label: "Rain", src: "rain.mp3" } });
            set_scripting_for_tests(None);
            html
        };

        assert!(!render(None).contains("disabled"));
        assert!(!render(Some(true)).contains("disabled"));
        assert_eq!(render(Some(false)).matches("disabled").count(), 2);
    }
}
