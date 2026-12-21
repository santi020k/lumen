# Lumen UI

Build an accessible interface, review an existing screen or plan a Lumen upgrade. Tell Claude
which framework and Lumen version your project uses. For example, ask it to design a React
settings form, check keyboard focus in an Astro dialog or explain what changes for a SwiftUI
app moving from Lumen 6 to 7.

The three skills use Lumen's public, read-only component catalog. Build and migration work
stays within the changes you request. Reviews report findings without editing your files.
Claude Code also offers a read-only reviewer for inspecting project files.

Claude sends catalog queries and tool arguments to [Lumen MCP](https://mcp.lumen.santi020k.com/mcp)
over HTTPS. The service returns public documentation and does not persist tool arguments or
responses. Keep private source, project paths, personal information and credentials out of queries.
No Lumen account is required.

See the [privacy policy](https://lumen.santi020k.com/privacy), [component catalog](https://lumen.santi020k.com/docs/components)
and [project repository](https://github.com/santi020k/lumen). Lumen UI uses the MIT license.
