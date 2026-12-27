//! Number rules of `@santi020k/lumen-core` that several components share.

/// `Math.round(value * scale) / scale` in JavaScript: halves round toward positive infinity, while
/// [`f64::round`] rounds them away from zero. `-0` becomes `0`, as JavaScript prints it.
pub(crate) fn round_to(value: f64, scale: f64) -> f64 {
    let scaled = value * scale;
    let floor = scaled.floor();
    let rounded = if scaled - floor >= 0.5 {
        floor + 1.0
    } else {
        floor
    };

    if rounded == 0.0 { 0.0 } else { rounded / scale }
}
