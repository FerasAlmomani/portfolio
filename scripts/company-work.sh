#!/bin/zsh
# Turns the company work section of the portfolio on or off, then publishes.
#   ./scripts/company-work.sh show            add it to the site
#   ./scripts/company-work.sh hide            remove it from the site
#   ./scripts/company-work.sh show --local    build in this clone only, no commit or push
# The content is kept outside the repository in ~/.career-kit/company-work-private.
set -euo pipefail
export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:$PATH"
SRC="${COMPANY_DIR:-$HOME/.career-kit/company-work-private}"
mode="${1:-}"; here="$(cd "$(dirname "$0")/.." && pwd)"; job="$HOME/.career-kit/portfolio"
[[ "$mode" == show || "$mode" == hide ]] || { echo "usage: $0 show|hide [--local]"; exit 1; }
[ -f "$SRC/company.json" ] && [ -d "$SRC/shots" ] || { echo "missing private copy: $SRC"; exit 1; }

if [[ "${2:-}" == --local ]]; then cd "$here"; else cd "$job"; git pull --rebase --autostash -q; fi
if [ "$mode" = show ]; then
  cp "$SRC/company.json" data/company.json
  cp "$SRC"/shots/*.webp assets/shots/
else
  rm -f data/company.json
  for f in "$SRC"/shots/*.webp; do rm -f "assets/shots/${f:t}"; done
fi
if [[ "${2:-}" == --local ]]; then
  node scripts/update-stats.mjs && node cv/build.mjs && node scripts/build-site.mjs
else
  FORCE=1 ./scripts/auto-update.sh
  tail -5 "$HOME/Library/Logs/feras-portfolio-update.log"
  [ "$here" = "$job" ] || git -C "$here" pull --ff-only -q || echo "note: run git pull in $here"
fi
echo "company work: $mode"
