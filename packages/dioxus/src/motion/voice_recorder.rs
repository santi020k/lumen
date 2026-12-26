//! `VoiceRecorder`: records a short voice note, previews it as a `DotWave`, and submits it as a file.
// cspell:words Escribe Grabar mensaje Nota Pausar

use dioxus::prelude::*;

use super::dot_canvas::{DotCanvas, use_dot_canvas};
use super::shared::js_number;
use crate::charts::json_string;
use crate::class::compose;

/// The text a [`VoiceRecorder`] shows until its script runs, and wherever it can't record.
const VOICE_RECORDER_FALLBACK: &str = "Recording unavailable. Type a message instead.";

/// Labels as they travel in the page: a JSON object with the entries in their given order, like
/// `JSON.stringify` in lumen-react.
fn format_labels(labels: &[(String, String)]) -> String {
    let entries: Vec<String> = labels
        .iter()
        .map(|(key, value)| format!("{}:{}", json_string(key), json_string(value)))
        .collect();

    format!("{{{}}}", entries.join(","))
}

/// Props for [`VoiceRecorder`].
#[derive(Props, Clone, PartialEq)]
pub struct VoiceRecorderProps {
    /// Form field name of the recorded file.
    #[props(into)]
    pub name: String,
    /// Names the recorder, such as "Voice note".
    #[props(into)]
    pub label: String,
    /// Longest recording in seconds. The recorder stops by itself when it is reached.
    pub max_seconds: Option<f64>,
    /// Turns the recorder off.
    #[props(default)]
    pub disabled: bool,
    /// Text shown until the recorder runs, and wherever it can't record.
    #[props(into)]
    pub fallback: Option<String>,
    /// Copy for the controls, as key and text, sent to the recorder script in this order. A key the
    /// script doesn't know is ignored; a repeated key keeps its last text.
    pub labels: Option<Vec<(String, String)>>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<fieldset>` or global attribute.
    #[props(extends = GlobalAttributes, extends = fieldset)]
    pub attributes: Vec<Attribute>,
}

/// Records a short voice note on request, previews it as a [`DotWave`](super::DotWave), trims it to
/// a WAV file, and submits it with the form through a native file input. Each change dispatches
/// `ui:voice-recorder-change` with `{ file, duration, peaks }` on the root.
///
/// Recording needs a browser or webview with microphone access, and it starts only when someone
/// presses the record button. Elsewhere, including Dioxus Native, the fallback text stays.
#[component]
pub fn VoiceRecorder(props: VoiceRecorderProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Voice));
    let class = compose([Some("ui-voice-recorder"), props.class.as_deref()]);
    let fallback = props
        .fallback
        .unwrap_or_else(|| VOICE_RECORDER_FALLBACK.to_string());

    rsx! {
        fieldset {
            aria_label: props.label,
            class,
            disabled: props.disabled,
            "data-labels": props.labels.as_deref().map(format_labels),
            "data-max-seconds": props.max_seconds.map(js_number),
            "data-name": props.name,
            "data-slot": "voice-recorder",
            "data-ui-dots-root": canvas,
            ..props.attributes,
            p { "data-voice-fallback": "", "{fallback}" }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{VOICE_RECORDER_FALLBACK, VoiceRecorder, format_labels};
    use dioxus::prelude::*;

    #[test]
    fn labels_serialize_like_json_stringify() {
        assert_eq!(format_labels(&[]), "{}");
        assert_eq!(
            format_labels(&[
                ("pause".into(), "Pausar".into()),
                ("record".into(), "Grabar \"ya\"\n".into()),
            ]),
            r#"{"pause":"Pausar","record":"Grabar \"ya\"\n"}"#
        );
    }

    #[test]
    fn the_server_renders_only_the_fallback() {
        let html = dioxus_ssr::render_element(
            rsx! { VoiceRecorder { label: "Voice note", name: "voice" } },
        );

        assert!(html.contains(r#"data-slot="voice-recorder""#), "{html}");
        assert!(html.contains(VOICE_RECORDER_FALLBACK), "{html}");
        assert!(!html.contains("<button"), "{html}");
        assert!(!html.contains("<audio"), "{html}");
        assert!(!html.contains("data-ui-dots-root"), "{html}");
    }

    #[test]
    fn options_reach_the_root() {
        let html = dioxus_ssr::render_element(rsx! {
            VoiceRecorder {
                disabled: true,
                fallback: "Escribe un mensaje.",
                label: "Nota de voz",
                labels: vec![("record".into(), "Grabar".into())],
                max_seconds: 12.5,
                name: "nota",
            }
        });

        for text in [
            "disabled",
            r#"data-max-seconds="12.5""#,
            r#"data-name="nota""#,
            "Escribe un mensaje.",
        ] {
            assert!(html.contains(text), "{text} is missing from {html}");
        }
        assert!(html.contains("data-labels="), "{html}");
        assert!(!html.contains(VOICE_RECORDER_FALLBACK), "{html}");
    }

    #[test]
    fn a_false_disabled_leaves_no_attribute() {
        let html = dioxus_ssr::render_element(
            rsx! { VoiceRecorder { disabled: false, label: "Note", name: "n" } },
        );

        assert!(!html.contains("disabled"), "{html}");
        assert!(!html.contains("data-labels"), "{html}");
        assert!(!html.contains("data-max-seconds"), "{html}");
    }
}
