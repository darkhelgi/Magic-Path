#!/usr/bin/env bash
# Собирает сайт в dist/site. Одна и та же сборка для обоих адресов: GitHub Pages (.github/workflows/pages.yml)
# и Cloudflare Pages (команда сборки там: bash tools/site.sh, папка: dist/site).
set -euo pipefail
cd "$(dirname "$0")/.."
PY=$(command -v python3 || command -v python)

"$PY" tools/build.py --site
test -s dist/site/index.html
test -s dist/site/404.html
! grep -q '@@INLINE\|@@MODULES' dist/site/index.html
test "$(ls dist/site/m | wc -l)" -gt 50

# у кого игра открыта со вчера, та ещё просит части прежних версий: пять последних выпусков остаются на сайте
if [ "$(git rev-parse --is-shallow-repository)" = true ]; then
  git fetch -q --depth=60 origin "$(git rev-parse HEAD)" || echo 'история не скачалась: прежних частей на сайте не будет'
fi
old=$(mktemp -d)
for c in $(git rev-list --first-parent --skip=1 -n 5 HEAD); do
  git show "$c:tools/build.py" 2>/dev/null | grep -q -- '--site' || continue
  git worktree add -f "$old/site" "$c" >/dev/null 2>&1 || continue
  (cd "$old/site" && "$PY" tools/build.py --site >/dev/null) && cp -n "$old"/site/dist/site/m/* dist/site/m/ || true
  git worktree remove --force "$old/site"
done
rm -rf "$old"

# Cloudflare Pages не берёт файлы больше 25 МиБ
big=$(find dist/site -type f -size +25M)
[ -z "$big" ] || { echo "больше 25 МиБ: $big"; exit 1; }
du -sh dist/site
