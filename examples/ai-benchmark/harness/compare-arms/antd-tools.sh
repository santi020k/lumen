# Tools-required variant of the antd arm: the same setup and tooling, plus one instruction, identical across
# library arms, to load the skill and look up every component with the library's own tools instead of memory.
source $HERE/compare-arms/antd.sh
APPROACH="$APPROACH Load the antd skill before you start. In this session, get the documentation for every Ant Design component you use from the Ant Design MCP tools or skill before you write code with it, even if you already know Ant Design; do not write Ant Design APIs from memory."
