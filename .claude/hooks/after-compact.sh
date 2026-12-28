#!/usr/bin/env bash
# SessionStart (compact) hook: remind Claude to run the brain update right after a compaction.

cat <<'EOF'
Context was just compacted. Before anything else, run the project-brain skill (brain update) using the compaction summary and .brain/pending.md, then empty .brain/pending.md and continue the task.
EOF

exit 0
