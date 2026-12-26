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
    IntoElement, ParentElement as _, QuitMode, Render, SharedString,
    StatefulInteractiveElement as _, Styled as _, Task, TitlebarOptions, Window, WindowBounds,
    WindowOptions, div, px, size,
};
use lumen_gpui_ce::prelude::*;
use lumen_gpui_theme::icons::lucide;

const FIRST_PROMPT: &str = "Why did the release build fail?";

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
        self.prompt = prompt;
        self.reply.clear();
        self.reply_status = StreamMessageStatus::Streaming;
        self.reasoning = ReasoningDisclosure::new(None);
        self.reasoning.set_status(StreamMessageStatus::Streaming);
        self.approval = ApprovalCardStatus::Pending;
        self.composer
            .update(cx, |composer, cx| composer.set_pending(true, cx));
        self.stream = Some(cx.spawn(async move |view, cx| {
            for word in REPLY.split_inclusive(' ') {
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
    fn sidebar(&self, cx: &Context<Self>) -> impl IntoElement {
        let theme = cx.theme();
        let base = theme.typography.font_size_base;

        div()
            .flex()
            .flex_col()
            .w(px(232.))
            .h_full()
            .flex_none()
            .gap_3()
            .p_4()
            .bg(theme.colors.surface_muted)
            .border_r_1()
            .border_color(theme.colors.line)
            .child(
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
                    .child("Release agent"),
            )
            .child(
                div()
                    .text_size(px(base - 2.))
                    .text_color(theme.colors.ink_muted)
                    .child("Theme"),
            )
            .child(LumenThemePicker::new("theme").vertical())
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
            .gap_3()
            .child(
                div().flex_1().child(
                    Stat::new("Checks", "41 of 42")
                        .icon(LumenIcon::from_svg(&lucide::CIRCLE_CHECK))
                        .trend("1 failing", StatTrendTone::Danger),
                ),
            )
            .child(
                div().flex_1().child(
                    Stat::new("Build time", "6m 12s")
                        .icon(LumenIcon::from_svg(&lucide::TIMER))
                        .trend("−48s", StatTrendTone::Success),
                ),
            )
            .child(
                div().flex_1().child(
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
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let theme = cx.theme();

        let question = div().flex().justify_end().child(
            div()
                .max_w(px(520.))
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
            .p_6()
            .child(self.heading())
            .child(Self::stats())
            .child(question)
            .child(self.activity(cx));

        lumen_gpui_ce::root(cx)
            .flex()
            .child(self.sidebar(cx))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .flex_1()
                    .min_w_0()
                    .h_full()
                    .child(transcript)
                    .child(
                        div()
                            .p_4()
                            .border_t_1()
                            .border_color(theme.colors.line)
                            .child(self.composer.clone()),
                    ),
            )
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
