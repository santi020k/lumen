"""Write static default instances of variable fonts for the DevEco Previewer snapshot only.

Usage: instantiate-static-fonts.py <variable.ttf> <static.ttf> [<variable.ttf> <static.ttf> ...]
"""

# cspell:words fvar instancer recalc

import sys

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


def main(arguments):
    if not arguments or len(arguments) % 2:
        raise SystemExit(__doc__)

    for source, target in zip(arguments[::2], arguments[1::2]):
        font = TTFont(source, recalcTimestamp=False)

        if "fvar" in font:
            # None pins each axis to its default, matching the font's unregistered default weight.
            font = instantiateVariableFont(font, {axis.axisTag: None for axis in font["fvar"].axes})

            if "fvar" in font:
                raise SystemExit(f"{source} is still variable after instancing")

        font.save(target)


if __name__ == "__main__":
    main(sys.argv[1:])
