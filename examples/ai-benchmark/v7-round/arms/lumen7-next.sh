# Lumen 7 with the lumen_get_components changes made after runs r1-r3 measured the lumen7 arm: a text result holds
# about 60,000 characters instead of 40,000, and names past 30 come back in deferred instead of failing the request.
# Everything else matches lumen7: the same package tarballs, the same skills and the same catalog data. Set
# LUMEN7_NEXT_SNAPSHOT to a folder laid out like LUMEN7_SNAPSHOT (mcp/ and skills/) that holds the newer server.
source $HERE/arms/lumen7.sh
MCP=$BENCH_ROOT/mcp-lumen7-next.json
LUMEN7_SNAPSHOT=${LUMEN7_NEXT_SNAPSHOT:?Set LUMEN7_NEXT_SNAPSHOT to the frozen newer MCP server and skills}
