"""Generate static Inter subsets for the Figma listing renderer.

Run with Python 3.11+ and FontTools 4.69.1. Satori cannot read the canonical
variable font, so instantiate the three weights used by the listing artwork.
"""

# cspell:words fontTools FontTools instancer unicodes Subsetter recalc fvar wght

from pathlib import Path
from shutil import copyfile

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[3]
source = root / "fonts/inter/Inter.ttf"
destination = root / "apps/figma-plugin/community/assets/source/fonts"
destination.mkdir(parents=True, exist_ok=True)

for name, weight in [("Regular", 400), ("Semibold", 600), ("Bold", 700)]:
    variable = TTFont(source, recalcTimestamp=False)
    axes = {axis.axisTag: axis.defaultValue for axis in variable["fvar"].axes}
    axes["wght"] = weight
    static = instantiateVariableFont(variable, axes, inplace=True)
    options = subset.Options()
    options.recalc_timestamp = False
    selection = subset.Subsetter(options)
    selection.populate(unicodes=subset.parse_unicodes("U+0000-00FF,U+2000-206F,U+2190-2199"))
    selection.subset(static)
    static.save(destination / f"Inter-{name}.ttf")

copyfile(root / "fonts/inter/OFL.txt", destination / "OFL.txt")
