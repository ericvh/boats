#!/bin/sh
# Runs the physics checks with whatever JavaScript engine is to hand (macOS ships one).
cd "$(dirname "$0")/.."
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
if [ -x "$JSC" ]; then exec "$JSC" -m "tests/${1:-physics.test.js}"; fi
exec node --experimental-default-type=module "tests/${1:-physics.test.js}"
