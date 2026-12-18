#!/bin/zsh
# Refreshes GitHub stats, rebuilds the CV (PDF/DOCX) and publishes the portfolio.
# Runs daily via launchd (see scripts/launchd/) or manually: ./scripts/auto-update.sh
set -euo pipefail
export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:$PATH"
cd "$(dirname "$0")/.."
LOG="$HOME/Library/Logs/feras-portfolio-update.log"
{
  echo "---- $(date '+%F %T')"
  git pull --rebase --autostash -q || true
  node scripts/update-stats.mjs
  node cv/build.mjs
  git add data/stats.json data/profile.json cv/ assets/
  if git diff --cached --quiet; then
    echo "no changes"
  else
    git commit -qm "chore: auto-update stats and CV ($(date +%F))"
    git push -q && echo "published"
  fi
} >> "$LOG" 2>&1
