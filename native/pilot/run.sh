#!/bin/sh
# Build and time every engine: ./run.sh > results.txt   (columns: engine mode boats ms-per-frame checksum)
set -e
cd "$(dirname "$0")"; mkdir -p build; export PATH="$HOME/.cargo/bin:$PATH"
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
WASM=build/rust/wasm32-unknown-unknown/release/pilot.wasm
clang++ -O3 -std=c++17 cpp/kernel.cpp -o build/cpp
swiftc -Ounchecked swift/kernel.swift -o build/swift 2>/dev/null
(cd rust && cargo build -q --release --target-dir ../build/rust && cargo build -q --release --lib --target wasm32-unknown-unknown --target-dir ../build/rust)
build/cpp; build/swift; build/rust/release/pilot
$JSC js/kernel.js js/run.js -- js
$JSC js/runwasm.js -- $WASM wasm
# no JIT: how an app's JavaScriptCore runs on the headset (an interpreter only)
$JSC --useJIT=false js/kernel.js js/run.js -- js-nojit
$JSC --useJIT=false --useWasmIPInt=true js/runwasm.js -- $WASM wasm-nojit 2>&1 || echo "wasm-nojit unavailable"
