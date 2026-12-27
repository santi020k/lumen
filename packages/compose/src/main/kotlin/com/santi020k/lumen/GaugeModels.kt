package com.santi020k.lumen

internal data class LumenGaugeArc(val start: Float, val end: Float, val filledEnd: Float)

/** Matches web Meter's 2..24 segment range; gaps mask proportional fill rather than rounding it. */
internal fun lumenGaugeArcs(fraction: Float, segments: Int?): List<LumenGaugeArc> {
    val value = if (fraction.isFinite()) fraction.coerceIn(0f, 1f) else 0f
    if (segments == null || segments !in 2..24) return listOf(LumenGaugeArc(0f, 1f, value))
    return List(segments) { index ->
        val start = index.toFloat() / segments + 0.005f
        val end = (index + 1f) / segments - 0.005f
        LumenGaugeArc(start, end, value.coerceIn(start, end))
    }
}

/** Ring diameter in dp, with a proportional stroke. */
enum class LumenGaugeSize(internal val diameter: Int) { Compact(72), Standard(108), Large(144) }
