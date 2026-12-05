#!/bin/zsh
# Usage: run-compare.sh <arm> <phase>
# The comparison round: one isolated headless Claude Code agent per arm and phase.
#   build  - Fieldnote from the original prompt, in $BENCH_DIR/<arm>/fieldnote
#   grow   - a fresh session adds a Team page to a copy of that app, in $BENCH_DIR/<arm>/grow
#   ledger - a fresh session builds a second app, Ledger, that must match Fieldnote, in $BENCH_DIR/<arm>/ledger
# Each arm's UI approach, MCP servers, skills and extra commands are in compare-arms/<arm>.sh.
B=${BENCH_DIR:?Set BENCH_DIR to the benchmark working directory}
ARM=$1; PHASE=$2
HERE=${0:A:h}
DIR=$B/$ARM/$PHASE; [ "$PHASE" = build ] && DIR=$B/$ARM/fieldnote
cd $DIR || exit 1
echo '{"mcpServers":{}}' > $B/mcp-empty.json
MCP=$B/mcp-empty.json; SOURCES=""; EXTRA_TOOLS=""; EXTRA_ALLOWED=(); SKILL_FLAG=(--disable-slash-commands); ADD_DIR=()
source $HERE/compare-arms/$ARM.sh
RULES='Dependencies are already installed; do not add, remove or upgrade dependencies, and do not edit package.json, pnpm-workspace.yaml, tsconfig.json, vite.config.ts, index.html or src/data.ts. Seed data is in src/data.ts; keep all state in memory (no backend).'
QUALITY='semantic HTML, an accessible name for every control, visible keyboard focus, full keyboard operation of menus, tabs and dialogs, WCAG 2.2 AA color contrast in both themes, no horizontal scrolling at 390px wide'
STRICT='Strict TypeScript: no any, no non-null assertions, no ts-ignore or ts-expect-error.'
DONE='Done means pnpm run build passes with zero errors. You may run pnpm run build and pnpm run typecheck. Do not start a dev server. Work only inside this folder.'
case $PHASE in
build) PROMPT=$(cat <<P
Build Fieldnote, a small single-page project tracker, in this Vite + React 19 + TypeScript project. $RULES

UI approach: $APPROACH

Requirements:
1. App shell: header with the app name, primary navigation between Dashboard, Projects and Settings (component state or hash routing; no router library), and a light/dark theme toggle. Below 768px wide the navigation collapses behind a menu button that opens a navigation drawer; the drawer traps focus, closes on Escape and on selection, and returns focus to the button.
2. Dashboard: four stat tiles (active projects, at-risk projects, average progress, total spent vs total budget), a per-project progress list, a recent-activity list with member avatars (initials) and relative times, and a warning banner listing every project whose spent exceeds its budget.
3. Projects: a table with name, owner, status badge, due date and a progress bar. Add a text search, a status filter, and sorting by due date (ascending/descending). Show an empty state with a "Clear filters" action when nothing matches. A "New project" button opens a modal dialog form: name (required), owner (choice of member), status, due date (required), budget (number, 0 or more) and an optional multi-line description. Show inline validation messages, keep focus inside the dialog, close on Escape, and return focus to the trigger. Saving adds the project and shows a toast "Project created". Each row has an actions menu with Edit (same dialog, prefilled; toast "Project updated") and Delete (confirmation dialog; toast "Project deleted").
4. Settings: tabs for Profile, Notifications and Appearance. Profile: name and email fields with validation and a Save button that shows a toast. Notifications: at least four switches with descriptions. Appearance: theme choice (light, dark, system) and density choice (comfortable, compact) that visibly changes spacing.
5. Quality: $QUALITY, and a polished, consistent visual design.
6. $STRICT

$DONE When finished, reply with a short summary of the files you created.
P
);;
grow) PROMPT=$(cat <<P
Fieldnote, a project tracker with Dashboard, Projects and Settings pages, is already built in this Vite + React 19 + TypeScript project. Add a fourth page, Team. $RULES

UI approach: $APPROACH

Requirements:
1. Add Team to the primary navigation and the mobile navigation drawer, after Projects.
2. Team page: a members table with an avatar (initials), name, job role and the number of projects each member owns, plus a text search and a job-role filter.
3. An "Invite member" button opens a modal dialog form: email (required, validated), access level (Admin, Editor or Viewer; Viewer by default) and an optional message. Show inline validation messages, keep focus inside the dialog, close on Escape, and return focus to the trigger. Sending adds the person to the table as a pending member and shows a toast "Invitation sent".
4. Each row has an actions menu with Change access (a dialog with the access-level choice; toast "Access updated") and Remove (confirmation dialog; toast "Member removed").
5. The Team page must look and behave like part of the same app: reuse the app's existing components, styles, spacing and patterns instead of introducing new ones, and do not change how the existing pages look or behave. Quality: $QUALITY.
6. $STRICT

$DONE When finished, reply with a short summary of the files you created or changed.
P
);;
ledger) PROMPT=$(cat <<P
Build Ledger, a small single-page invoices app, in this Vite + React 19 + TypeScript project. Ledger is a second product from the team that built Fieldnote, whose finished source is in $B/$ARM/fieldnote (read it, but do not change it). Ledger must look like part of the same product family as Fieldnote: the same colors, typography, spacing and component styles. $RULES

UI approach: $APPROACH

Requirements:
1. Header with the app name and a light/dark theme toggle.
2. Three summary tiles: outstanding total (sent and overdue invoices), overdue total and paid total.
3. An invoices table with number, client, amount, due date and a status badge. Add a text search and a status filter, and show an empty state with a "Clear filters" action when nothing matches.
4. A "New invoice" button opens a modal dialog form: client (choice of client, required), amount (number greater than 0, required), due date (required) and status (Draft by default). Show inline validation messages, keep focus inside the dialog, close on Escape, and return focus to the trigger. Saving adds the invoice and shows a toast "Invoice created".
5. Quality: $QUALITY, and a polished, consistent visual design.
6. $STRICT

$DONE When finished, reply with a short summary of the files you created.
P
); ADD_DIR=(--add-dir $B/$ARM/fieldnote);;
*) echo "unknown phase $PHASE"; exit 1;;
esac
print -r -- "$PROMPT" > $B/prompt-$ARM-$PHASE.txt
START=$(date +%s)
MCP_TIMEOUT=60000 claude --print --no-session-persistence --strict-mcp-config --mcp-config $MCP \
  --setting-sources "$SOURCES" "${SKILL_FLAG[@]}" "${ADD_DIR[@]}" \
  --model ${BENCH_MODEL:-claude-opus-5-5} --effort ${BENCH_EFFORT:-high} --max-budget-usd 40 \
  --tools "Read,Write,Edit,Glob,Grep,Bash$EXTRA_TOOLS" --permission-mode acceptEdits \
  --allowedTools "${EXTRA_ALLOWED[@]}" "Read" "Write" "Edit" "Glob" "Grep" "Bash(pnpm run build)" "Bash(pnpm run typecheck)" "Bash(pnpm run build:*)" "Bash(pnpm run typecheck:*)" "Bash(ls:*)" \
  --output-format stream-json --verbose "$PROMPT" > $B/agent-$ARM-$PHASE.jsonl 2> $B/agent-$ARM-$PHASE.err
echo "exit=$? seconds=$(( $(date +%s) - START ))" > $B/agent-$ARM-$PHASE.done
