//! Optional Lucide SVG icon assets generated from `icons/lumen.icons.json`.
//!
//! Enable the `icons` feature in `Cargo.toml` to use static icon constants (such as
//! [`lucide::CHECK`]) or load SVG bytes by path from a GPUI `AssetSource` via
//! [`load_asset_path`].

/// Generated Lucide interface icon constants (ISC license).
#[rustfmt::skip]
#[allow(missing_docs)]
#[cfg_attr(not(feature = "icons"), path = "widget_lucide.rs")]
pub mod lucide;

/// Prefix used by [`IconSvg::asset_path`] and [`load_asset_path`].
pub const ICON_ASSET_PREFIX: &str = "icons/lumen/";

/// One Lucide vector icon ready to serialize as a standalone SVG for GPUI's `svg()` element.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct IconSvg {
    /// Canonical kebab-case name, such as `search`.
    pub name: &'static str,
    /// SVG `viewBox` width in user units.
    pub width: u32,
    /// SVG `viewBox` height in user units.
    pub height: u32,
    /// Inner SVG elements (`<path .../>`, `<circle .../>`, etc.).
    pub inner_svg: &'static str,
}

impl IconSvg {
    /// Renders a complete standalone SVG document matching Lucide's default stroke contract.
    pub fn to_svg_string(&self) -> String {
        format!(
            "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{w}\" height=\"{h}\" viewBox=\"0 0 {w} {h}\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">{inner}</svg>",
            w = self.width,
            h = self.height,
            inner = self.inner_svg,
        )
    }

    /// Renders a complete standalone SVG document as UTF-8 bytes for GPUI's `AssetSource::load`.
    pub fn to_svg_bytes(&self) -> Vec<u8> {
        self.to_svg_string().into_bytes()
    }

    /// Canonical GPUI asset path for this icon, such as `"icons/lumen/search.svg"`.
    pub fn asset_path(&self) -> String {
        format!("{ICON_ASSET_PREFIX}{}.svg", self.name)
    }
}

fn to_kebab_case(value: &str) -> String {
    let mut out = String::with_capacity(value.len() + 4);
    let mut previous: Option<char> = None;

    for character in value.trim().chars() {
        if character.is_ascii_uppercase()
            && previous.is_some_and(|p| p.is_ascii_lowercase() || p.is_ascii_digit())
        {
            out.push('-');
        }

        if character.is_whitespace() || character == '_' {
            if !out.ends_with('-') {
                out.push('-');
            }
        } else {
            out.push(character.to_ascii_lowercase());
        }

        previous = Some(character);
    }

    out
}

/// Resolves a Lucide icon by canonical kebab-case, snake-case, or `PascalCase` name.
pub fn icon(name: &str) -> Option<&'static IconSvg> {
    let normalized = to_kebab_case(name);
    lucide::INDEX
        .binary_search_by(|(entry, _)| (*entry).cmp(normalized.as_str()))
        .ok()
        .map(|position| lucide::INDEX[position].1)
}

/// Resolves a GPUI `AssetSource` path (such as `"icons/lumen/search.svg"`) into SVG bytes.
///
/// Returns `None` for any path outside `icons/lumen/*.svg` or for unknown icon names so an
/// application's `AssetSource` can fall through to its own assets cleanly.
pub fn load_asset_path(path: &str) -> Option<Vec<u8>> {
    let name = path.strip_prefix(ICON_ASSET_PREFIX)?.strip_suffix(".svg")?;
    icon(name).map(IconSvg::to_svg_bytes)
}

/// Returns every resolvable Lucide icon name in sorted order.
pub fn icon_names() -> impl Iterator<Item = &'static str> {
    lucide::INDEX.iter().map(|(name, _)| *name)
}
