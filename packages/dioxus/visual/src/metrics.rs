use std::collections::BTreeMap;

use image::{Rgba, RgbaImage};

use super::CaptureResult;

pub fn limits(
    targets: &BTreeMap<String, String>,
    source: &str,
) -> CaptureResult<Option<BTreeMap<String, f64>>> {
    if targets.is_empty() {
        return Err("no gallery targets".into());
    }
    if source.is_empty() {
        return Ok(None);
    }
    let limits: BTreeMap<String, f64> = serde_json::from_str(source)?;
    if !limits.keys().eq(targets.keys()) || limits.values().any(|n| !(0.0..1.0).contains(n)) {
        return Err("provide one maximum changed-pixel ratio in [0, 1) for every target".into());
    }
    Ok(Some(limits))
}

pub struct Difference {
    pub changed: u32,
    pub total: u32,
    pub diff: RgbaImage,
}

/// Compare the union of the two rectangles. Pixels in only one capture count as differences.
/// Never stretch either image or dilute the score with padding outside both rectangles.
pub fn difference(a: &RgbaImage, b: &RgbaImage) -> Difference {
    let width = a.width().max(b.width());
    let height = a.height().max(b.height());
    let mut changed = 0;
    let mut total = 0;
    let diff = RgbaImage::from_fn(width, height, |x, y| {
        match (a.get_pixel_checked(x, y), b.get_pixel_checked(x, y)) {
            (None, None) => return Rgba([0, 0, 0, 0]),
            (Some(left), Some(right)) if left == right => {
                total += 1;
                return Rgba([255, 255, 255, 255]);
            }
            _ => {}
        }
        changed += 1;
        total += 1;
        Rgba([210, 0, 70, 255])
    });
    Difference {
        changed,
        total,
        diff,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dimensions_and_single_channel_changes_are_visible() {
        let mut a = RgbaImage::new(2, 1);
        let b = RgbaImage::new(1, 2);
        let result = difference(&a, &b);
        assert_eq!((result.changed, result.total), (2, 3));
        assert_eq!(result.diff.get_pixel(1, 1)[3], 0);
        assert_eq!(difference(&a, &a).changed, 0);
        a.put_pixel(0, 0, Rgba([0, 0, 0, 1]));
        assert_eq!(difference(&a, &b).changed, 3);
    }

    #[test]
    fn limits_are_explicit_complete_and_bounded() {
        let targets = BTreeMap::from([("Button".to_owned(), ".ui-button".to_owned())]);
        assert!(limits(&targets, "").unwrap().is_none());
        assert!(limits(&targets, r#"{"Button":0}"#).unwrap().is_some());
        for invalid in ["{}", r#"{"Tabs":0}"#, r#"{"Button":1}"#, r#"{"Button":-1}"#] {
            assert!(limits(&targets, invalid).is_err());
        }
    }
}
