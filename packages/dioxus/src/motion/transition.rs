//! Shared-element names, following lumen-core's `normalizeLumenTransitionName`.

use dioxus::core::{Attribute, AttributeValue};

/// Match JavaScript's trim and UTF-16 length, including astral characters. Reject long names
/// instead of truncating them so two distinct items cannot silently acquire the same name.
fn normalize_name(value: &str) -> Option<String> {
    let trimmed =
        value.trim_matches(|ch: char| (ch.is_whitespace() && ch != '\u{85}') || ch == '\u{feff}');

    if trimmed.is_empty() || trimmed.encode_utf16().take(129).count() > 128 {
        return None;
    }

    let mut ident: String = trimmed
        .chars()
        .map(|ch| {
            if !ch.is_ascii() || ch.is_ascii_alphanumeric() || matches!(ch, '-' | '_') {
                ch
            } else {
                '-'
            }
        })
        .collect();

    if matches!(
        ident.as_bytes(),
        [b'0'..=b'9', ..] | [b'-'] | [b'-', b'0'..=b'9', ..]
    ) {
        ident.insert_str(0, "ui-");
    }

    match ident.to_ascii_lowercase().as_str() {
        "auto" | "default" | "inherit" | "initial" | "match-element" | "none" | "revert"
        | "revert-layer" | "unset" => None,
        _ => Some(ident),
    }
}

/// Leave a caller's explicit declarations last. When there is no raw style string, use
/// Dioxus's style namespace so other CSS properties still share a single SSR attribute.
pub(crate) fn transition_attributes(
    mut attributes: Vec<Attribute>,
    name: Option<&str>,
) -> Vec<Attribute> {
    let Some(ident) = name.and_then(normalize_name) else {
        return attributes;
    };

    if let Some(style) = attributes
        .iter_mut()
        .find(|attr| attr.name == "style" && attr.namespace.is_none())
    {
        let mut value = format!("view-transition-name: {ident}; view-transition-class: ui-shared");
        if let AttributeValue::Text(own) = &style.value
            && !own.trim().is_empty()
        {
            value.push_str("; ");
            value.push_str(own);
        }
        style.value = AttributeValue::Text(value);
    } else {
        attributes.extend([
            Attribute::new("view-transition-name", ident, Some("style"), false),
            Attribute::new("view-transition-class", "ui-shared", Some("style"), false),
        ]);
    }

    attributes
}

#[cfg(test)]
mod tests {
    use super::normalize_name;

    #[test]
    fn css_identifiers_match_the_shared_transition_contract() {
        for (input, expected) in [
            ("  product/42  ", "product-42"),
            ("42", "ui-42"),
            ("-2", "ui--2"),
            ("-", "ui--"),
            ("--id", "--id"),
            ("\u{feff}商品🌿", "商品🌿"),
            ("name; color:red", "name--color-red"),
        ] {
            assert_eq!(normalize_name(input).as_deref(), Some(expected));
        }
        for input in ["", "  ", "None", "match-element", "INHERIT", "revert-layer"] {
            assert_eq!(normalize_name(input), None);
        }
    }

    #[test]
    fn long_names_are_rejected_without_truncating_utf16() {
        let limit = "🌿".repeat(64);
        assert_eq!(normalize_name(&limit), Some(limit.clone()));
        assert_eq!(normalize_name(&format!("{limit}x")), None);
        assert_eq!(normalize_name(&"/".repeat(100_000)), None);
    }
}
