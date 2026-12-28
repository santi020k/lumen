//! An agent workbench built from every `lumen-gpui-ce` widget. It streams a simulated reply, so it
//! needs no model or network access.
//!
//! ```sh
//! CARGO_TARGET_DIR=/tmp/lumen-gpui-ce-target cargo run --example workbench --manifest-path packages/gpui-ce/Cargo.toml
//! ```
//!
//! Pass a preset slug and `light` or `dark` to start in another theme, for example
//! `-- paper light`.

use std::time::Duration;

use gpui::{
    AppContext as _, AsyncApp, Bounds, ClipboardItem, Context, Entity, InteractiveElement as _,
    IntoElement, ParentElement as _, Pixels, QuitMode, Render, SharedString,
    StatefulInteractiveElement as _, Styled as _, Task, TitlebarOptions, Window, WindowBounds,
    WindowOptions, div, px, size,
};
use lumen_gpui_ce::prelude::*;
use lumen_gpui_theme::icons::lucide;

const FIRST_PROMPT: &str = "Why did the release build fail?";

/// Local sample questions for the simulated release review.
const SAMPLE_PROMPTS: [&str; 3] = [
    FIRST_PROMPT,
    "Which checks are still pending?",
    "Summarize today's merges.",
];

/// Below this window width the sidebar becomes a top bar.
const COMPACT_WIDTH: f32 = 760.0;

fn is_compact(width: Pixels) -> bool {
    width < px(COMPACT_WIDTH)
}

const REPLY: &str = "The Compose ABI check failed. Yesterday's token rename moved \
LumenColors.brandSoft, so the committed API dump no longer matches the code.\n\n\
Run ./gradlew :lumen-compose:apiDump, commit the new lumen-compose.api, and push again. \
Nothing else in the release changed.";

struct Workbench {
    composer: Entity<PromptComposer>,
    prompt: SharedString,
    reply: String,
    reply_status: StreamMessageStatus,
    reasoning: ReasoningDisclosure,
    tool_open: bool,
    approval: ApprovalCardStatus,
    stream: Option<Task<()>>,
}

impl Workbench {
    fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        let composer =
            cx.new(|cx| PromptComposer::new("Ask the release agent…", cx).max_length(500));
        cx.subscribe_in(
            &composer,
            window,
            |workbench, _, event, _, cx| match event {
                PromptComposerEvent::Submit(detail) => {
                    workbench.start(detail.text.clone().into(), cx);
                }
                PromptComposerEvent::Stop => workbench.stop(cx),
                PromptComposerEvent::Change => {}
            },
        )
        .detach();
        composer.update(cx, |composer, cx| composer.focus(window, cx));

        let mut workbench = Self {
            composer,
            prompt: SharedString::default(),
            reply: String::new(),
            reply_status: StreamMessageStatus::Idle,
            reasoning: ReasoningDisclosure::new(None),
            tool_open: true,
            approval: ApprovalCardStatus::Pending,
            stream: None,
        };
        workbench.start(FIRST_PROMPT.into(), cx);
        workbench
    }

    /// Streams the canned reply word by word, as a model response would arrive.
    fn start(&mut self, prompt: SharedString, cx: &mut Context<Self>) {
        let reply = match prompt.as_ref() {
            "Which checks are still pending?" => {
                "The Compose retry is waiting for an updated API dump. All other checks finished."
            }
            "Summarize today's merges." => {
                "Two changes landed today. The first renamed a theme token. The second updated the gallery examples."
            }
            _ => REPLY,
        };
        self.prompt = prompt;
        self.reply.clear();
        self.reply_status = StreamMessageStatus::Streaming;
        self.reasoning = ReasoningDisclosure::new(None);
        self.reasoning.set_status(StreamMessageStatus::Streaming);
        self.approval = ApprovalCardStatus::Pending;
        self.composer
            .update(cx, |composer, cx| composer.set_pending(true, cx));
        self.stream = Some(cx.spawn(async move |view, cx| {
            for word in reply.split_inclusive(' ') {
                cx.background_executor()
                    .timer(Duration::from_millis(45))
                    .await;
                let appended = view.update(cx, |workbench, cx| {
                    workbench.reply.push_str(word);
                    cx.notify();
                });
                if appended.is_err() {
                    return;
                }
            }
            view.update(cx, |workbench, cx| {
                workbench.finish(StreamMessageStatus::Complete, cx);
            })
            .ok();
        }));
        cx.notify();
    }

    fn stop(&mut self, cx: &mut Context<Self>) {
        // Dropping the task cancels the stream.
        drop(self.stream.take());
        self.finish(StreamMessageStatus::Canceled, cx);
    }

    fn finish(&mut self, status: StreamMessageStatus, cx: &mut Context<Self>) {
        self.reply_status = status;
        self.reasoning.set_status(status);
        self.composer
            .update(cx, |composer, cx| composer.set_pending(false, cx));
        cx.notify();
    }
}

impl Workbench {
    fn agent_title(&self) -> impl IntoElement {
        div()
            .flex()
            .items_center()
            .gap_2()
            .font_weight(gpui::FontWeight::SEMIBOLD)
            .child(DotStatus::new("agent").size(DotStatusSize::Sm).status(
                match self.reply_status {
                    StreamMessageStatus::Complete => DotStatusState::Success,
                    StreamMessageStatus::Canceled => DotStatusState::Error,
                    _ => DotStatusState::Pending,
                },
            ))
            .child("Release agent")
    }

    fn section_label(label: &'static str, cx: &Context<Self>) -> impl IntoElement {
        let theme = cx.theme();

        div()
            .text_size(px(theme.typography.font_size_base - 2.))
            .text_color(theme.colors.ink_muted)
            .child(label)
    }

    /// One button per sample question. They wait while a reply streams.
    fn sample_prompts(&self, cx: &Context<Self>) -> Vec<Button> {
        let streaming = self.reply_status.is_streaming();

        SAMPLE_PROMPTS
            .iter()
            .enumerate()
            .map(|(index, &prompt)| {
                Button::new(SharedString::from(format!("sample-prompt-{index}")))
                    .variant(if prompt == self.prompt.as_ref() {
                        ButtonVariant::Secondary
                    } else {
                        ButtonVariant::Ghost
                    })
                    .small()
                    .label(prompt)
                    .disabled(streaming)
                    .on_click(cx.listener(move |workbench, _, _, cx| {
                        workbench.start(prompt.into(), cx);
                    }))
            })
            .collect()
    }

    fn sidebar(&self, cx: &Context<Self>) -> impl IntoElement {
        let theme = cx.theme();

        div()
            .id("sidebar")
            .flex()
            .flex_col()
            .w(px(232.))
            .h_full()
            .flex_none()
            .gap_3()
            .p_4()
            .overflow_y_scroll()
            .bg(theme.colors.surface_muted)
            .border_r_1()
            .border_color(theme.colors.line)
            .child(self.agent_title())
            .child(Self::section_label("Theme", cx))
            .child(LumenThemePicker::new("theme").vertical())
            .child(Self::section_label("Try a question", cx))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .items_start()
                    .gap_1()
                    .children(self.sample_prompts(cx)),
            )
    }

    /// The narrow layout: the title, then scrolling rows of themes and sample questions.
    fn top_bar(&self, cx: &Context<Self>) -> impl IntoElement {
        let theme = cx.theme();

        div()
            .flex()
            .flex_col()
            .w_full()
            .flex_none()
            .gap_2()
            .px_4()
            .py_3()
            .bg(theme.colors.surface_muted)
            .border_b_1()
            .border_color(theme.colors.line)
            .child(self.agent_title())
            .child(
                div()
                    .id("theme-strip")
                    .w_full()
                    .overflow_x_scroll()
                    .child(LumenThemePicker::new("theme")),
            )
            .child(
                div()
                    .id("prompt-strip")
                    .flex()
                    .w_full()
                    .gap_1()
                    .overflow_x_scroll()
                    .children(
                        self.sample_prompts(cx)
                            .into_iter()
                            .map(|button| div().flex_none().child(button)),
                    ),
            )
    }

    /// How the reply goes, in dots. The dots of one word fly to the next.
    fn heading(&self) -> impl IntoElement {
        let word = match self.reply_status {
            StreamMessageStatus::Complete => "Done",
            StreamMessageStatus::Canceled => "Stopped",
            _ => "Working",
        };

        DotField::new("heading")
            .min_h(px(136.))
            .flex_none()
            .items_center()
            .justify_center()
            .child(DotShape::text("word", word).size(px(56.)))
    }

    fn stats() -> impl IntoElement {
        div()
            .flex()
            .flex_wrap()
            .gap_3()
            .child(
                div().flex_1().min_w(px(180.)).child(
                    Stat::new("Checks", "41 of 42")
                        .icon(LumenIcon::from_svg(&lucide::CIRCLE_CHECK))
                        .trend("1 failing", StatTrendTone::Danger),
                ),
            )
            .child(
                div().flex_1().min_w(px(180.)).child(
                    Stat::new("Build time", "6m 12s")
                        .icon(LumenIcon::from_svg(&lucide::TIMER))
                        .trend("−48s", StatTrendTone::Success),
                ),
            )
            .child(
                div().flex_1().min_w(px(180.)).child(
                    Stat::new("Agent tokens", "18.4k")
                        .icon(LumenIcon::from_svg(&lucide::BOT))
                        .variant(StatVariant::Accent)
                        .trend("this session", StatTrendTone::Neutral),
                ),
            )
    }

    /// The agent's work on the question: its reasoning, the tool it ran, and the request it makes.
    fn activity(&self, cx: &Context<Self>) -> impl IntoElement {
        let theme = cx.theme();
        let streaming = self.reply_status.is_streaming();

        div()
            .flex()
            .flex_col()
            .gap_4()
            .child(
                Reasoning::new(
                    "reasoning",
                    if streaming {
                        "Thinking"
                    } else {
                        "Thought for 4 seconds"
                    },
                )
                .disclosure(&self.reasoning)
                .on_toggle(cx.listener(|workbench, _: &bool, _, cx| {
                    workbench.reasoning.toggle();
                    cx.notify();
                }))
                .child(
                    "Read the failed job, matched its error to yesterday's token rename, and \
                     checked that no other module still uses the old name.",
                ),
            )
            .child(
                ToolActivity::new("ci", "gh run view --log-failed")
                    .status(ToolActivityStatus::Success)
                    .open(self.tool_open)
                    .on_toggle(cx.listener(|workbench, open: &bool, _, cx| {
                        workbench.tool_open = *open;
                        cx.notify();
                    }))
                    .child(
                        "> Task :lumen-compose:apiCheck FAILED\nAPI check failed for \
                         lumen-compose: LumenColors.brandSoft moved.",
                    ),
            )
            .child(
                StreamMessage::new("reply")
                    .label("Release agent")
                    .status(self.reply_status)
                    .action(
                        Button::new("copy")
                            .ghost()
                            .small()
                            .icon(LumenIcon::from_svg(&lucide::COPY))
                            .accessible_label("Copy the reply")
                            .disabled(self.reply.is_empty())
                            .on_click(cx.listener(|workbench, _, _, cx| {
                                cx.write_to_clipboard(ClipboardItem::new_string(
                                    workbench.reply.clone(),
                                ));
                            })),
                    )
                    .source(
                        div()
                            .text_size(px(theme.typography.font_size_base - 2.))
                            .text_color(theme.colors.ink_muted)
                            .child("From the release workflow log"),
                    )
                    .child(self.reply.clone()),
            )
            .child(
                // The request stays in dots until the agent finishes its reply.
                DotSurface::new("request")
                    .status(if streaming {
                        DotSurfaceStatus::Pending
                    } else {
                        DotSurfaceStatus::Ready
                    })
                    .child(
                        ApprovalCard::new("push", "Refresh the API dump and push", "req-api-dump")
                            .status(self.approval)
                            .on_response(cx.listener(
                                |workbench, detail: &ApprovalCardResponseDetail, _, cx| {
                                    // A real application authorizes and runs the request here.
                                    workbench.approval = detail.response.resulting_status();
                                    cx.notify();
                                },
                            ))
                            .child(
                                "./gradlew :lumen-compose:apiDump, then commit and push \
                                 release/v6.0.0",
                            ),
                    ),
            )
    }
}

impl Render for Workbench {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let compact = is_compact(window.viewport_size().width);
        let theme = cx.theme();

        let question = div().flex().justify_end().child(
            div()
                .max_w(px(520.))
                .min_w_0()
                .px_4()
                .py_2()
                .rounded(theme.card_radius())
                .bg(theme.colors.surface_strong)
                .child(self.prompt.clone()),
        );

        let transcript = div()
            .id("transcript")
            .flex()
            .flex_col()
            .flex_1()
            .min_h_0()
            .overflow_y_scroll()
            .gap_4()
            .p(px(if compact { 16. } else { 24. }))
            .child(self.heading())
            .child(Self::stats())
            .child(question)
            .child(self.activity(cx));

        let navigation = if compact {
            self.top_bar(cx).into_any_element()
        } else {
            self.sidebar(cx).into_any_element()
        };
        let main = div()
            .flex()
            .flex_col()
            .flex_1()
            .min_w_0()
            .min_h_0()
            .child(transcript)
            .child(
                div()
                    .p(px(if compact { 12. } else { 16. }))
                    .border_t_1()
                    .border_color(theme.colors.line)
                    .child(self.composer.clone()),
            );
        let root = lumen_gpui_ce::root(cx).flex();
        let (root, main) = if compact {
            (root.flex_col(), main.w_full())
        } else {
            (root, main.h_full())
        };

        root.child(navigation).child(main)
    }
}

/// The preset and scheme from the command line: an optional preset slug, then `light` or `dark`.
fn options() -> LumenGpuiOptions {
    let mut options = LumenGpuiOptions::new(LumenPreset::Studio).scheme(LumenScheme::Dark);

    for argument in std::env::args().skip(1) {
        match argument.as_str() {
            "light" => options = options.scheme(LumenScheme::Light),
            "dark" => options = options.scheme(LumenScheme::Dark),
            slug => match LumenPreset::from_slug(slug) {
                Some(preset) => options.preset = preset,
                None => eprintln!("Ignoring {slug:?}: expected a preset slug, light, or dark."),
            },
        }
    }

    options
}

fn main() {
    let options = options();

    gpui_platform::application()
        .with_assets(LumenAssets)
        .with_quit_mode(QuitMode::LastWindowClosed)
        .run(move |cx| {
            lumen_gpui_ce::init_with(options, cx);
            // gpui-ce 0.3.0 on macOS deadlocks when `run` opens a window directly, so open it from
            // a task.
            cx.spawn(async |cx: &mut AsyncApp| {
                cx.update(|cx| {
                    let bounds = Bounds::centered(None, size(px(1080.), px(780.)), cx);
                    cx.open_window(
                        WindowOptions {
                            window_bounds: Some(WindowBounds::Windowed(bounds)),
                            window_min_size: Some(size(px(360.), px(520.))),
                            titlebar: Some(TitlebarOptions {
                                title: Some("Lumen gpui-ce workbench".into()),
                                ..TitlebarOptions::default()
                            }),
                            ..WindowOptions::default()
                        },
                        |window, cx| cx.new(|cx| Workbench::new(window, cx)),
                    )
                    .expect("the workbench window opens");
                    cx.activate(true);
                });
            })
            .detach();
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn narrow_windows_use_the_top_bar() {
        assert!(is_compact(px(COMPACT_WIDTH - 1.)));
        assert!(!is_compact(px(COMPACT_WIDTH)));
        assert!(!is_compact(px(1080.)));
    }

    #[test]
    fn sample_prompts_start_with_the_first_prompt_and_are_unique() {
        assert_eq!(SAMPLE_PROMPTS[0], FIRST_PROMPT);
        for (index, prompt) in SAMPLE_PROMPTS.iter().enumerate() {
            assert!(!prompt.trim().is_empty());
            assert!(!SAMPLE_PROMPTS[index + 1..].contains(prompt));
        }
    }
}
