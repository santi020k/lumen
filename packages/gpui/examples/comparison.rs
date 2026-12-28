//! Review successive revisions. Run without arguments for sample content or pass two or more
//! local image paths in order. The same controls work for either kind of media.

use std::path::PathBuf;

use gpui_kit::component::{ActiveTheme as _, h_flex, v_flex};
use gpui_kit::{
    AnyElement, App, AppContext as _, Bounds, Context, IntoElement, ObjectFit, ParentElement as _,
    Render, SharedString, Styled as _, StyledImage as _, TaskExt as _, TitlebarOptions, Window,
    WindowBounds, WindowOptions, div, img, px, size,
};
use lumen_gpui::prelude::*;

const MODES: [(&str, &str, ImageComparisonMode); 5] = [
    ("before", "Before", ImageComparisonMode::Before),
    ("reveal", "Reveal", ImageComparisonMode::Reveal),
    ("overlay", "Opacity", ImageComparisonMode::Overlay),
    ("split", "Side by side", ImageComparisonMode::SideBySide),
    ("after", "After", ImageComparisonMode::After),
];

enum Revision {
    Image(PathBuf),
    Sample(&'static str, StatVariant, StatTone),
}

impl Revision {
    fn label(&self) -> String {
        match self {
            Self::Image(path) => path
                .file_name()
                .unwrap_or_default()
                .to_string_lossy()
                .into_owned(),
            Self::Sample(name, ..) => (*name).to_owned(),
        }
    }

    fn media(&self, cx: &App) -> AnyElement {
        match self {
            Self::Image(path) => img(path.clone())
                .size_full()
                .object_fit(ObjectFit::Contain)
                .with_fallback(|| {
                    Empty::new()
                        .title("Could not load image")
                        .into_any_element()
                })
                .into_any_element(),
            Self::Sample(_, variant, tone) => h_flex()
                .size_full()
                .bg(cx.theme().muted)
                .justify_center()
                .child(
                    div().w(px(300.)).max_w_full().p_4().child(
                        Stat::new("Build time", "3m 24s")
                            .description("Last successful run")
                            .variant(*variant)
                            .tone(*tone),
                    ),
                )
                .into_any_element(),
        }
    }
}

struct Review {
    revisions: Vec<Revision>,
    index: usize,
    mode: ImageComparisonMode,
    percent: f64,
}

impl Render for Review {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let before = &self.revisions[self.index];
        let after = &self.revisions[self.index + 1];
        let title = format!("{} → {}", before.label(), after.label());
        let selected = MODES
            .iter()
            .find(|entry| entry.2 == self.mode)
            .map_or("reveal", |entry| entry.0);
        let modes = Segmented::new("mode")
            .aria_label("Comparison mode")
            .size(ControlSize::Sm)
            .compact(window.viewport_size().width < px(680.))
            .options(MODES.map(|(id, label, _)| SelectOption::new(id, label)))
            .value(selected)
            .on_value_change(cx.listener(|view, key: &SharedString, _, cx| {
                if let Some((_, _, mode)) = MODES.iter().find(|entry| entry.0 == key.as_ref()) {
                    view.mode = *mode;
                    cx.notify();
                }
            }));
        let steps = StepNavigation::new("pair", self.index, self.revisions.len() - 1)
            .aria_label("Revision pairs")
            .labels("Previous pair", "Next pair")
            .on_change(cx.listener(|view, index: &usize, _, cx| {
                view.index = *index;
                cx.notify();
            }));
        let comparison = ImageComparison::new("comparison", before.media(cx), after.media(cx))
            .aria_label(title.clone())
            .mode(self.mode)
            .value(self.percent)
            .on_value_change(cx.listener(|view, percent: &f64, _, cx| {
                view.percent = *percent;
                cx.notify();
            }));
        let hint = match self.mode {
            ImageComparisonMode::Reveal | ImageComparisonMode::Overlay => {
                format!(
                    "{}% After  ·  Drag or use arrow keys  ·  Double-click to reset",
                    self.percent
                )
            }
            ImageComparisonMode::Before => before.label(),
            ImageComparisonMode::After => after.label(),
            _ => "Before and after".to_owned(),
        };
        let theme = cx.theme();
        v_flex()
            .size_full()
            .bg(theme.background)
            .text_color(theme.foreground)
            .p_4()
            .gap_3()
            .child(
                h_flex()
                    .flex_wrap()
                    .justify_between()
                    .gap_2()
                    .child(modes)
                    .child(steps),
            )
            .child(div().text_sm().truncate().child(title))
            .child(div().flex_1().min_h_0().w_full().child(comparison))
            .child(
                div()
                    .text_xs()
                    .text_color(theme.muted_foreground)
                    .child(hint),
            )
    }
}

fn main() {
    let mut revisions: Vec<_> = std::env::args_os()
        .skip(1)
        .map(|path| Revision::Image(path.into()))
        .collect();
    if revisions.is_empty() {
        revisions = vec![
            Revision::Sample("Baseline", StatVariant::Bare, StatTone::Default),
            Revision::Sample("Border", StatVariant::Default, StatTone::Default),
            Revision::Sample("Highlight", StatVariant::Accent, StatTone::Brand),
        ];
    } else if revisions.len() < 2 {
        eprintln!("Pass at least two image paths to compare.");
        return;
    }

    gpui_kit::application()
        .with_assets(LumenAssets)
        .run(move |cx| {
            lumen_gpui::init_with(LumenGpuiOptions::new(LumenPreset::Studio), cx);
            let bounds = Bounds::centered(None, size(px(960.), px(640.)), cx);
            gpui_kit::open_window(
                WindowOptions {
                    window_bounds: Some(WindowBounds::Windowed(bounds)),
                    titlebar: Some(TitlebarOptions {
                        title: Some("Compare revisions".into()),
                        ..TitlebarOptions::default()
                    }),
                    ..WindowOptions::default()
                },
                cx,
                move |_, cx| {
                    cx.new(|_| Review {
                        revisions,
                        index: 0,
                        mode: ImageComparisonMode::Reveal,
                        percent: 50.0,
                    })
                },
            )
            .detach_and_log_err(cx);
            cx.activate(true);
        });
}
