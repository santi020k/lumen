package com.santi020k.lumen

import android.icu.text.MeasureFormat
import android.icu.util.Measure
import android.icu.util.MeasureUnit
import android.os.Build
import androidx.annotation.RequiresApi
import java.util.Locale

/** API 23 keeps the documented English labels; callers can supply formatUnit on every API level. */
internal fun lumenTimerLocalizedUnitText(value: Long, unit: LumenTimerUnit, spoken: Boolean, locale: Locale): String =
    if (Build.VERSION.SDK_INT >= 24) localizedTimerMeasure(value, unit, spoken, locale)
    else lumenTimerUnitText(value, unit, spoken, locale)

@RequiresApi(24)
private fun localizedTimerMeasure(value: Long, unit: LumenTimerUnit, spoken: Boolean, locale: Locale): String {
    val measureUnit = when (unit) {
        LumenTimerUnit.Days -> MeasureUnit.DAY
        LumenTimerUnit.Hours -> MeasureUnit.HOUR
        LumenTimerUnit.Minutes -> MeasureUnit.MINUTE
        LumenTimerUnit.Seconds -> MeasureUnit.SECOND
    }
    val width = if (spoken) MeasureFormat.FormatWidth.WIDE else MeasureFormat.FormatWidth.NARROW
    return MeasureFormat.getInstance(locale, width).formatMeasures(Measure(value, measureUnit))
}
