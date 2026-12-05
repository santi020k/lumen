# Tools-required variant of the shadcn arm: the same setup and tooling, plus one instruction, identical across
# library arms, to load the skill and look up every component with the library's own tools instead of memory.
source $HERE/compare-arms/shadcn.sh
APPROACH="$APPROACH Load the shadcn skill before you start. In this session, get the documentation for every shadcn/ui component you use from the shadcn/ui MCP tools or skill before you write code with it, even if you already know shadcn/ui; do not write shadcn/ui APIs from memory."
