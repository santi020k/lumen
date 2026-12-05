#!/bin/zsh
# Usage: run-arm.sh <arm> ; runs one isolated headless Claude Code agent in $B/<arm>
B=${BENCH_DIR:?Set BENCH_DIR to the benchmark working directory}
ARM=$1
cd $B/$ARM || exit 1
echo '{"mcpServers":{}}' > $B/mcp-empty.json
# Per-arm context: vanilla and lumen get no skills or MCP; lumen-mcp gets the repo skills (.claude/skills) and the local Lumen MCP server.
MCP=$B/mcp-empty.json; SOURCES=""; EXTRA_TOOLS=""; EXTRA_ALLOWED=(); SKILL_FLAG=(--disable-slash-commands)
if [ "$ARM" = "lumen" ]; then
  APPROACH='Use the installed Lumen UI library, @santi020k/lumen-react, for every UI element it provides; write your own CSS only for page layout. Its documentation is the package README and type declarations in node_modules/@santi020k/lumen-react. Do not use any other UI library or CSS framework.'
elif [ "$ARM" = "lumen-mcp" ] || [ "$ARM" = "lumen-mcp-v2" ] || [ "$ARM" = "lumen-mcp-v3" ] || [ "$ARM" = "lumen-mcp-v4" ] || [ "$ARM" = "lumen-mcp-v5" ]; then
  APPROACH='Use the installed Lumen UI library, @santi020k/lumen-react, for every UI element it provides; write your own CSS only for page layout. Use the lumen-ui skill and the Lumen MCP tools for setup and component guidance. Do not use any other UI library or CSS framework.'
  MCP=$B/mcp-lumen.json; SOURCES="project"; EXTRA_TOOLS=",Skill"; EXTRA_ALLOWED=("Skill" "mcp__lumen__*"); SKILL_FLAG=()
  # v2 runs the improved MCP server and skill from the task worktree.
  [ "$ARM" = "lumen-mcp-v2" ] && MCP=$B/mcp-lumen-v2.json
  # v3 runs the MCP server and skill from release 6e92b4a59 (contract gaps closed).
  [ "$ARM" = "lumen-mcp-v3" ] && MCP=$B/mcp-lumen-v3.json
  # v4 adds the batch MCP call, per-component type files and the Lumen CLI, installed as a devDependency, for recipes.
  # v5 keeps the v4 prompt; its MCP server scopes its tools to the project, the skill is a router,
  # and each React type file inlines the lumen-core types it uses.
  if [ "$ARM" = "lumen-mcp-v4" ] || [ "$ARM" = "lumen-mcp-v5" ]; then
    MCP=$B/mcp-lumen-${ARM#lumen-mcp-}.json; EXTRA_ALLOWED+=("Bash(pnpm exec lumen:*)")
    APPROACH="$APPROACH The Lumen CLI is installed; you may run pnpm exec lumen."
  fi
elif [ "$ARM" = "lumen-docs-v2" ]; then
  APPROACH='Use the installed Lumen UI library, @santi020k/lumen-react, for every UI element it provides; write your own CSS only for page layout. Its documentation is in node_modules/@santi020k/lumen-react. Do not use any other UI library or CSS framework.'
else
  APPROACH='Do not use any UI component library, CSS framework, or headless/primitive library. Write every component and all CSS yourself (plain CSS files or CSS modules).'
fi
PROMPT=$(cat <<P
Build Fieldnote, a small single-page project tracker, in this Vite + React 19 + TypeScript project. Dependencies are already installed; do not add, remove or upgrade dependencies, and do not edit package.json, pnpm-workspace.yaml, tsconfig.json, vite.config.ts, index.html or src/data.ts. Seed data is in src/data.ts; keep all state in memory (no backend).

UI approach: $APPROACH

Requirements:
1. App shell: header with the app name, primary navigation between Dashboard, Projects and Settings (component state or hash routing; no router library), and a light/dark theme toggle. Below 768px wide the navigation collapses behind a menu button that opens a navigation drawer; the drawer traps focus, closes on Escape and on selection, and returns focus to the button.
2. Dashboard: four stat tiles (active projects, at-risk projects, average progress, total spent vs total budget), a per-project progress list, a recent-activity list with member avatars (initials) and relative times, and a warning banner listing every project whose spent exceeds its budget.
3. Projects: a table with name, owner, status badge, due date and a progress bar. Add a text search, a status filter, and sorting by due date (ascending/descending). Show an empty state with a "Clear filters" action when nothing matches. A "New project" button opens a modal dialog form: name (required), owner (choice of member), status, due date (required), budget (number, 0 or more) and an optional multi-line description. Show inline validation messages, keep focus inside the dialog, close on Escape, and return focus to the trigger. Saving adds the project and shows a toast "Project created". Each row has an actions menu with Edit (same dialog, prefilled; toast "Project updated") and Delete (confirmation dialog; toast "Project deleted").
4. Settings: tabs for Profile, Notifications and Appearance. Profile: name and email fields with validation and a Save button that shows a toast. Notifications: at least four switches with descriptions. Appearance: theme choice (light, dark, system) and density choice (comfortable, compact) that visibly changes spacing.
5. Quality: semantic HTML, an accessible name for every control, visible keyboard focus, full keyboard operation of menus, tabs and dialogs, WCAG 2.2 AA color contrast in both themes, no horizontal scrolling at 390px wide, and a polished, consistent visual design.
6. Strict TypeScript: no any, no non-null assertions, no ts-ignore or ts-expect-error.

Done means pnpm run build passes with zero errors. You may run pnpm run build and pnpm run typecheck. Do not start a dev server. Work only inside this folder. When finished, reply with a short summary of the files you created.
P
)
print -r -- "$PROMPT" > $B/prompt-$ARM.txt
START=$(date +%s)
claude --print --no-session-persistence --strict-mcp-config --mcp-config $MCP \
  --setting-sources "$SOURCES" "${SKILL_FLAG[@]}" \
  --model claude-opus-5-5 --effort high --max-budget-usd 40 \
 --tools "Read,Write,Edit,Glob,Grep,Bash$EXTRA_TOOLS" --permission-mode acceptEdits \
  --allowedTools "${EXTRA_ALLOWED[@]}" "Read" "Write" "Edit" "Glob" "Grep" "Bash(pnpm run build)" "Bash(pnpm run typecheck)" "Bash(pnpm run build:*)" "Bash(pnpm run typecheck:*)" "Bash(ls:*)" \
  --output-format stream-json --verbose "$PROMPT" > $B/agent-$ARM.jsonl 2> $B/agent-$ARM.err
echo "exit=$? seconds=$(( $(date +%s) - START ))" > $B/agent-$ARM.done
