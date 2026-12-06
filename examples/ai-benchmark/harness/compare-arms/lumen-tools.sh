# Tools-required variant of the lumen arm: the same setup and tooling, plus one instruction, identical across
# library arms, to load the skill and look up every component with the library's own tools instead of memory.
source $HERE/compare-arms/lumen.sh
APPROACH="$APPROACH Load the lumen-ui skill before you start. In this session, get the documentation for every Lumen component you use from the Lumen MCP tools or skill before you write code with it, even if you already know Lumen; do not write Lumen APIs from memory."
