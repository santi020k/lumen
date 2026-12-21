package com.santi020k.lumen

import androidx.annotation.DrawableRes

/**
 * A vector drawable that Lumen components draw as an icon, tinted where it is shown.
 *
 * Take catalog icons from `LumenIcons` in the `lumen-compose-icons` artifact, such as
 * `LumenIcons.Search`, or pass an app drawable ID to `LumenIconResource(drawableId)`. Each
 * reference points at one drawable, so R8 and resource shrinking keep only the icons an app uses.
 */
@JvmInline
value class LumenIconResource(@param:DrawableRes val id: Int)
