package com.santi020k.lumen

import androidx.compose.ui.graphics.ImageBitmap
import kotlin.math.ceil
import kotlin.math.pow

/** Opaque #RGB or #RRGGBB colors. A local logo requests high error correction. */
class LumenQRCodeStyle(
    val shape: String = "square",
    val corners: String? = null,
    val color: String = "#000000",
    val background: String = "#ffffff",
    val cornerColor: String? = null,
    val gradientColor: String? = null,
    val gradient: String = "linear",
    val logo: ImageBitmap? = null,
    val logoSize: Double = 0.2
)

private fun rgb(value: String?): Int? {
    if (value == null || value.length !in listOf(4, 7) || !value.startsWith('#')) return null
    val digits = value.drop(1)
    if (digits.any { it !in "0123456789abcdefABCDEF" }) return null
    return (if (digits.length == 3) digits.map { "$it$it" }.joinToString("") else digits).toInt(16)
}

private fun luminance(rgb: Int): Double {
    fun channel(shift: Int): Double {
        val c = ((rgb shr shift) and 255) / 255.0
        return if (c <= 0.04045) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4)
    }
    return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0)
}

internal class QRColors(style: LumenQRCodeStyle) {
    val background = rgb(style.background)?.takeIf { (luminance(it) + 0.05) / 0.05 >= 3 } ?: 0xffffff
    private fun readable(value: String?) = rgb(value)?.takeIf {
        (luminance(background) + 0.05) / (luminance(it) + 0.05) >= 3
    }
    val ink = readable(style.color) ?: 0
    val accent = readable(style.cornerColor)
    val end = readable(style.gradientColor)
}

// Integer paths match packages/core/src/qr-code.ts. Keep the encoder matrix untouched.
internal class QRDrawing(matrix: List<List<Boolean>>, quiet: Int, shape: String, corners: String?, logoSize: Double?) {
    private val n = matrix.size
    private val cells = Array(n) { matrix[it].toBooleanArray() }
    val side = n * 40
    val logo: Int
    val modules: String
    val markers: String
    private val path = StringBuilder()
    private val kind = corners?.takeIf { it in listOf("square", "circle", "leaf", "rounded") } ?: when (shape) {
        "dots" -> "circle"
        "leaf" -> "leaf"
        "bars", "rounded", "fluid" -> "rounded"
        else -> "square"
    }

    init {
        val size = n - quiet * 2
        val share = logoSize?.takeIf { it.isFinite() }?.coerceIn(0.1, 0.22) ?: 0.2
        val span = if (logoSize == null) 0 else ceil(size * share + 1).toInt() or 1
        logo = (span - 1).coerceAtLeast(0) * 40
        val start = (n - span) / 2
        val end = start + span
        for (y in start until end) cells[y].fill(false, start, end)
        fun marker(x: Int, y: Int, width: Int, sharp: Int) {
            if (span > 0 && x < end && y < end && x + width > start && y + width > start) return
            for (row in y until y + width) cells[row].fill(false, x, x + width)
            val radii = when (kind) {
                "circle" -> listOf(width * 20, width * 20 - 40, width * 20 - 80)
                "leaf" -> if (width == 7) listOf(80, 44, 28) else listOf(56, 24, 12)
                "rounded" -> if (width == 7) listOf(88, 52, 32) else listOf(56, 24, 12)
                else -> listOf(0, 0, 0)
            }
            radii.forEachIndexed { i, r ->
                val w = (width - i * 2) * 40
                rect((x + i) * 40, (y + i) * 40, w, w, r, if (kind == "leaf") 1 shl sharp else 0)
            }
        }
        marker(quiet, quiet, 7, 2)
        marker(n - quiet - 7, quiet, 7, 3)
        marker(quiet, n - quiet - 7, 7, 1)
        val version = (size - 17) / 4
        if (version > 1) {
            val count = version / 7 + 2
            val step = if (version == 32) 26 else 2 * ceil((version * 2.0 + 2) / (count - 1)).toInt()
            val centers = List(count) { if (it == 0) 6 else size - 7 - (count - 1 - it) * step }
            for (y in centers) for (x in centers) {
                if ((x == 6 && (y == 6 || y == size - 7)) || (y == 6 && x == size - 7)) continue
                marker(x + quiet - 2, y + quiet - 2, 5, 0)
            }
        }
        markers = path.toString()
        path.clear()
        when (shape) {
            "bars" -> for (x in 0 until n) {
                var y = 0
                while (y < n) {
                    val first = y
                    while (y < n && cells[y][x]) y++
                    if (y > first) rect(x * 40 + 2, first * 40 + 1, 36, (y - first) * 40 - 2, 18)
                    y++
                }
            }
            "dots", "leaf", "rounded" -> for (y in 0 until n) for (x in 0 until n) {
                if (!cells[y][x]) continue
                when (shape) {
                    "dots" -> rect(x * 40, y * 40, 40, 40, 20)
                    "leaf" -> rect(x * 40 + 1, y * 40 + 1, 38, 38, 18, 10)
                    else -> rect(x * 40 + 1, y * 40 + 1, 38, 38, 12)
                }
            }
            else -> outline(if (shape == "fluid") 20 else 0)
        }
        modules = path.toString()
    }

    private fun rect(x: Int, y: Int, w: Int, h: Int, radius: Int, sharp: Int = 0) {
        fun r(i: Int) = if (sharp and (1 shl i) == 0) radius else 0
        fun arc(r: Int, dx: Int, dy: Int) {
            if (r > 0) path.append("a$r $r 0 0 1 ${dx * r} ${dy * r}")
        }
        path.append("M${x + r(0)} ${y}h${w - r(0) - r(1)}")
        arc(r(1), 1, 1)
        path.append("v${h - r(1) - r(2)}")
        arc(r(2), -1, 1)
        path.append("h${r(2) + r(3) - w}")
        arc(r(3), -1, -1)
        path.append("v${r(3) + r(0) - h}")
        arc(r(0), 1, -1)
        path.append('z')
    }

    private fun outline(r: Int) {
        val seen = BooleanArray(n * n)
        fun dark(x: Int, y: Int) = x in 0 until n && y in 0 until n && cells[y][x]
        for (j in 0 until n) for (i in 0 until n) {
            if (!dark(i, j) || dark(i, j - 1) || seen[j * n + i]) continue
            path.append("M${i * 40 + r} ${j * 40}")
            var x = i
            var y = j
            var dx = 1
            var dy = 0
            var length = 0
            do {
                if (dx == 1) seen[y * n + x] = true
                x += dx
                y += dy
                length++
                val cw = !dark(if (dx == 1 || dy == -1) x else x - 1, if (dx == 1 || dy == 1) y else y - 1)
                if (cw || dark(if (dx == 1 || dy == 1) x else x - 1, if (dx == -1 || dy == 1) y else y - 1)) {
                    val d = length * 40 - 2 * r
                    if (d > 0) path.append(if (dy == 0) "h${dx * d}" else "v${dy * d}")
                    val turn = if (cw) 1 else -1
                    val nx = -dy * turn
                    val ny = dx * turn
                    if (r > 0) path.append("a$r $r 0 0 ${if (cw) 1 else 0} ${(dx + nx) * r} ${(dy + ny) * r}")
                    dx = nx
                    dy = ny
                    length = 0
                }
            } while (x != i || y != j || dx != 1)
            path.append('z')
        }
    }
}
