#!/bin/sh
# Every boat's polar table from the physics (tests/polar-table.js), a CSV each, several boats at once:
#   tests/polar-tables.sh <folder to write in> [--best] [--fail] [boat ...]
# With --fail it ends in an error if any boat has moved from her stored polar. JOBS=n sets how many run at once.
cd "$(dirname "$0")/.." || exit 1
OUT="${1:?which folder to write in?}"; shift; mkdir -p "$OUT" || exit 1
FLAGS=; while [ "${1#--}" != "$1" ]; do FLAGS="$FLAGS $1"; shift; done
[ $# -gt 0 ] || set -- $(tests/run.sh polar-names.js)
JOBS="${JOBS:-$(getconf _NPROCESSORS_ONLN 2>/dev/null || echo 4)}"
export OUT FLAGS
printf '%s\n' "$@" | xargs -P "$JOBS" -I{} sh -c 'f="$OUT/$(basename "$1").csv"; tests/run.sh polar-table.js "$1" $FLAGS > "$f" 2> "$f.err" && rm "$f.err" || { cat "$f.err" >&2; exit 1; }' sh {}
status=$?
for b in "$@"; do tail -n 1 "$OUT/$(basename "$b").csv" | sed 's/^# //'; done
exit $status
