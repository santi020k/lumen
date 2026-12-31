//! Compare the shared gallery in a browser and the headless Dioxus Native renderer.

#[path = "../../examples/shared/gallery_page.rs"]
mod gallery_page;
mod metrics;

use std::collections::BTreeMap;
use std::path::Path;
use std::process::Command;
use std::{env, fs};

use anyrender::ImageRenderer;
use anyrender_vello::VelloImageRenderer;
use blitz_dom::{Document, Point, net::Resource};
use blitz_traits::net::Bytes;
use blitz_traits::shell::{ColorScheme, Viewport};
use dioxus::prelude::*;
use dioxus_native_dom::{DioxusDocument, DocumentConfig};
use gallery_page::Gallery;
use image::RgbaImage;
use lumen_dioxus::{LUMEN_CSS, LumenStyles, LumenTheme};
use serde_json::json;

type CaptureResult<T> = std::result::Result<T, Box<dyn std::error::Error>>;

const WIDTH: u32 = 1280;
const HEIGHT: u32 = 1024;
const STILL: &str = "
    body { margin: 0; background: white; }
    *, *::before, *::after { animation: none !important; transition: none !important; }
    * { font-family: Inter, sans-serif !important; }
";

fn gallery() -> Element {
    rsx! { LumenTheme { Gallery {} } }
}

fn native_gallery() -> Element {
    rsx! {
        LumenStyles {}
        style { {STILL} }
        {gallery()}
    }
}

fn capture_native(output: &Path, targets: &BTreeMap<String, String>) -> CaptureResult<()> {
    let mut doc = DioxusDocument::new(
        VirtualDom::new(native_gallery),
        DocumentConfig {
            viewport: Some(Viewport::new(WIDTH, HEIGHT, 1.0, ColorScheme::Light)),
            ..Default::default()
        },
    );
    // Keep network access disabled. Both engines load the same local variable font.
    doc.initial_build();
    doc.load_resource(Resource::Font(Bytes::from_static(include_bytes!(
        "../../../../fonts/inter/Inter.ttf"
    ))));
    // Drain only work that is already ready. The clock stays paused for gallery timers.
    let mut passes = 0;
    while doc.poll(None) {
        passes += 1;
        if passes > 100 {
            return Err("Dioxus gallery did not settle".into());
        }
    }
    doc.resolve(0.0);
    if doc
        .query_selector("[data-ui-dioxus-native]")
        .ok()
        .flatten()
        .is_none()
    {
        return Err("Dioxus Native capability detection did not settle".into());
    }

    // A visible frame or tab list can mask a collapsed plot or selected panel.
    for selector in [
        ".ui-tabs [role=tabpanel]:not([hidden])",
        ".ui-bar-chart .ui-chart__plot",
        ".ui-line-chart .ui-chart__plot",
    ] {
        let node = doc
            .query_selector(selector)
            .ok()
            .flatten()
            .and_then(|id| doc.get_node(id))
            .ok_or_else(|| format!("Blitz could not find {selector}"))?;
        let size = node.final_layout.size;
        if size.width <= 0.0 || size.height <= 0.0 {
            return Err(format!("Blitz collapsed {selector} to {size:?}").into());
        }
    }

    let mut renderer = VelloImageRenderer::new(WIDTH, HEIGHT);
    for (name, selector) in targets {
        let node = doc
            .query_selector(selector)
            .ok()
            .flatten()
            .and_then(|id| doc.get_node(id))
            .ok_or_else(|| format!("Blitz could not find {name} ({selector})"))?;
        let pos = node.absolute_position(0.0, 0.0);
        let size = node.final_layout.size;
        let width = size.width.round() as u32;
        let height = size.height.round() as u32;
        if width == 0 || height == 0 || width > WIDTH || height > HEIGHT {
            return Err(format!("Blitz {name} has invalid bounds {width} x {height}").into());
        }
        // Align each renderer on the component's own top left. Earlier layout differences
        // must not shift every component below them in the comparison.
        doc.set_viewport_scroll(Point {
            x: f64::from(pos.x.round()),
            y: f64::from(pos.y.round()),
        });
        let mut pixels = Vec::new();
        renderer.render_to_vec(
            |scene| blitz_paint::paint_scene(scene, &doc, 1.0, WIDTH, HEIGHT),
            &mut pixels,
        );
        let frame = RgbaImage::from_raw(WIDTH, HEIGHT, pixels).ok_or("invalid Vello frame")?;
        image::imageops::crop_imm(&frame, 0, 0, width, height)
            .to_image()
            .save(output.join(format!("{name}-blitz.png")))?;
    }
    Ok(())
}

fn capture_browser(output: &Path) -> CaptureResult<()> {
    let html = dioxus_ssr::render_element(gallery());
    let source = format!(
        "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><style>{LUMEN_CSS}\n{STILL}</style></head><body><main id=\"main\">{html}</main></body></html>"
    );
    fs::write(output.join("gallery.html"), source)?;
    let status = Command::new("node")
        .arg(Path::new(env!("CARGO_MANIFEST_DIR")).join("browser.mjs"))
        .arg(output)
        .arg(WIDTH.to_string())
        .arg(HEIGHT.to_string())
        .status()?;
    if !status.success() {
        return Err(format!("Chromium gallery capture failed with {status}").into());
    }
    Ok(())
}

#[tokio::main(flavor = "current_thread", start_paused = true)]
async fn main() -> CaptureResult<()> {
    let targets: BTreeMap<String, String> = serde_json::from_str(include_str!("../targets.json"))?;
    let path = env::args_os()
        .nth(1)
        .ok_or("provide a new output directory")?;
    let output = Path::new(&path);
    let settings = match env::var("LUMEN_GALLERY_LIMITS") {
        Ok(value) => value,
        Err(env::VarError::NotPresent) => String::new(),
        Err(error) => return Err(error.into()),
    };
    let limits = metrics::limits(&targets, &settings)?;
    fs::create_dir(output)?;
    // Render SSR first, before Dioxus caches the scripting capability of the Native renderer.
    capture_browser(output)?;
    capture_native(output, &targets)?;

    let mut failed = false;
    let mut results = BTreeMap::new();
    for (name, selector) in targets {
        let read = |renderer| -> CaptureResult<RgbaImage> {
            let file = output.join(format!("{name}-{renderer}.png"));
            let image = image::open(file)?.into_rgba8();
            if image.pixels().all(|pixel| pixel == image.get_pixel(0, 0)) {
                return Err(format!("{renderer} rendered a blank {name}").into());
            }
            Ok(image)
        };
        let browser = read("chromium")?;
        let native = read("blitz")?;
        let result = metrics::difference(&browser, &native);
        result.diff.save(output.join(format!("{name}-diff.png")))?;
        let limit = limits.as_ref().map(|values| values[&name]);
        let ratio = f64::from(result.changed) / f64::from(result.total);
        let passed = limit.map(|max| ratio <= max);
        failed |= passed == Some(false);
        println!(
            "{name}: {ratio:.6} ({}/{} pixels)",
            result.changed, result.total
        );
        results.insert(
            name,
            json!({
                "selector": selector,
                "chromium": browser.dimensions(),
                "blitz": native.dimensions(),
                "changed": result.changed,
                "total": result.total,
                "ratio": ratio,
                "limit": limit,
                "passed": passed,
            }),
        );
    }
    let report = json!({
        "viewport": [WIDTH, HEIGHT],
        "checked": limits.is_some(),
        "results": results,
    });
    fs::write(
        output.join("report.json"),
        serde_json::to_vec_pretty(&report)?,
    )?;
    if failed {
        return Err("one or more components exceeded their reviewed limits".into());
    }
    Ok(())
}
