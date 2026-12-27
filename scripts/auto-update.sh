#!/bin/zsh
# Refreshes GitHub stats, rebuilds the CV (PDF/DOCX) and publishes the portfolio.
# Runs daily via launchd (see scripts/launchd/) or manually: ./scripts/auto-update.sh
set -euo pipefail
export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:$PATH"
cd "$(dirname "$0")/.."
LOG="$HOME/Library/Logs/feras-portfolio-update.log"
{
  echo "---- $(date '+%F %T')"
  # right after wake or login the network may not be up yet
  for i in {1..20}; do curl -sfo /dev/null --max-time 5 https://api.github.com && break; sleep 15; done
  git pull --rebase --autostash -q || true
  for d in ../profile ../root-site; do [ -d "$d/.git" ] && git -C "$d" pull --rebase --autostash -q || true; done
  [ -d node_modules ] || npm ci --silent
  node scripts/update-stats.mjs
  # stats.json carries a date stamp; only rebuild when the numbers or profile changed
  if git diff --quiet -I'"updated"' -- data/ && [ -z "$(git ls-files --others --exclude-standard data/)" ] && [ "${FORCE:-0}" != 1 ]; then
    git checkout -q -- data/stats.json; echo "no changes"; exit 0
  fi
  node cv/build.mjs
  node scripts/build-site.mjs
  git add data/ cv/ assets/ index.html sitemap.xml robots.txt llms.txt
  if git diff --cached --quiet; then
    echo "no changes"
  else
    git commit -qm "chore: auto-update stats and CV ($(date +%F))"
    git push -q && echo "published"
  fi
  # refresh the stats table on the GitHub profile README
  node scripts/update-profile-readme.mjs
  if [ -d ../profile/.git ] && ! git -C ../profile diff --quiet; then
    git -C ../profile commit -qam "chore: update stats ($(date +%F))" && git -C ../profile push -q && echo "profile updated"
  fi
  # keep the root site's llms.txt (ferasalmomani.github.io/llms.txt) in step
  if [ -d ../root-site/.git ] && ! cmp -s llms.txt ../root-site/llms.txt; then
    cp llms.txt ../root-site/llms.txt
    git -C ../root-site commit -qam "chore: refresh llms.txt ($(date +%F))" && git -C ../root-site push -q && echo "root site updated"
  fi
} >> "$LOG" 2>&1
