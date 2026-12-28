#!/usr/bin/env bash
# PreCompact hook: queue a brain-update reminder before context is compacted.
# Never prints secrets or file contents (git status --short prints only paths/status codes).

PROJECT_DIR="${CLAUDE_PROJECT_DIR:-.}"
BRAIN_DIR="$PROJECT_DIR/.brain"
PENDING="$BRAIN_DIR/pending.md"

mkdir -p "$BRAIN_DIR" 2>/dev/null
{
  echo "- $(date '+%Y-%m-%d %H:%M:%S') Compacted; brain update pending"
  (cd "$PROJECT_DIR" 2>/dev/null && git status --short)
} >> "$PENDING" 2>/dev/null

cat <<'EOF'
In the summary, list every file changed this session, decisions made and why, new commands, and open TODOs, so a brain update can be done from it.
EOF

exit 0
