#!/bin/sh
# Runs the physics checks with whatever JavaScript engine is to hand (macOS ships one).
cd "$(dirname "$0")/.."
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
T="tests/${1:-physics.test.js}"; [ $# -gt 0 ] && shift
if [ -x "$JSC" ]; then exec "$JSC" -m "$T" -- "$@"; fi
exec node --experimental-default-type=module "$T" "$@"
