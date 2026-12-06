# Tools-required variant of the mantine arm: the same setup and tooling, plus one instruction, identical across
# library arms, to load the skill and look up every component with the library's own tools instead of memory.
source $HERE/compare-arms/mantine.sh
APPROACH="$APPROACH Load the Mantine skills that apply before you start. In this session, get the documentation for every Mantine component you use from the Mantine MCP tools or skill before you write code with it, even if you already know Mantine; do not write Mantine APIs from memory."
