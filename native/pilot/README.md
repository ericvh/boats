# Physics pilot

How fast would the sailing physics be in JavaScript, Swift, C++, Rust and WebAssembly, at today's fidelity and at higher fidelity?

Each language runs the same three kernels, line for line, and they reach the same answer: all seven engines' checksums agree to 12 digits.

- **base**: today's fidelity. A 12-component sea sampled at 8 points on the hull, table lift and drag, a polynomial hull, and 3-DOF motion (heave, pitch, roll).
- **spectral**: the same boat on a 1,024-component sea sampled at 64 points on the hull.
- **vlm**: base plus a 12 × 8 vortex-lattice sail solved every step (a 96 × 96 influence matrix, solved by Gaussian elimination).

The kernels are stand-ins with today's cost, not the sim itself: the coefficients are made up.

    ./run.sh > results.txt

It needs `clang++`, `swiftc` and Rust with `rustup target add wasm32-unknown-unknown`. WebAssembly and JavaScript run in the JavaScriptCore shell. `js-nojit` and `wasm-nojit` turn the JIT off, which is roughly how JavaScriptCore runs inside an app on the headset.

## Results, M-series Mac, milliseconds per frame (budget at 90 Hz: 11 ms)

| ms per frame | c++ | swift | rust | js | wasm | js-nojit | wasm-nojit |
|---|---|---|---|---|---|---|---|
| base, 1 boat | 0.0005 | 0.0004 | 0.0004 | 0.0028 | 0.0022 | 0.0083 | 0.0215 |
| base, 10 boats | 0.005 | 0.0042 | 0.0039 | 0.0074 | 0.01 | 0.0818 | 0.229 |
| base, 20 boats | 0.0098 | 0.0093 | 0.008 | 0.0102 | 0.0171 | 0.162 | 0.462 |
| spectral, 1 boat | 0.213 | 0.197 | 0.19 | 0.26 | 0.393 | 4.44 | 12.9 |
| spectral, 10 boats | 2.71 | 2.73 | 2.74 | 3.88 | 5.27 | 44.7 | 134 |
| spectral, 20 boats | 5.52 | 5.53 | 5.56 | 7.88 | 10.7 | 89.3 | 270 |
| vlm, 1 boat | 0.104 | 0.115 | 0.121 | 0.451 | 0.298 | 17.7 | 8.22 |
| vlm, 10 boats | 1.07 | 1.16 | 1.21 | 3.71 | 2.98 | 179 | 83.3 |
| vlm, 20 boats | 2.12 | 2.35 | 2.37 | 7.21 | 5.88 | 358 | 166 |

## What it says

- **C++, Swift and Rust run within about 10% of each other.** Pick by fit, not speed: Swift is already the app's language, and Rust or C++ can also be compiled for the web.
- **JIT JavaScript is close on the trigonometry-heavy sea (about 1.4× slower) and 3–4× slower on the linear solve.** The web sim can afford higher fidelity on a JIT browser.
- **WebAssembly in JavaScriptCore was no faster than JIT JavaScript here** (2× slower on the sea, about 1.2× faster on the solve). Browsers with faster wasm tiers may differ; that is untested.
- **The headset is the problem, not the language.** With the JIT off, JavaScript is 20–50× slower than native code: today's fidelity still fits (0.16 ms for 20 boats), but one boat on a spectral sea (4 ms) or with a vortex-lattice sail (18 ms) does not.
- So, natively: keep JavaScript for rules and crew, and move any higher-fidelity force model into Swift (or a Rust or C++ core that also builds for the web).

Not measured: the headset itself (#38), Safari's or Chrome's WebAssembly, and SIMD or multithreading, which would help the native engines most.
