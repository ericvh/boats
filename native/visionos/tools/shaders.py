#!/usr/bin/env python3
"""Compile the app's Metal kernels, which it otherwise compiles only as it starts (SeaKernel.swift, LifeKernel.swift, Wake.swift, Gusts.swift keep
them as text, so that building the app needs no Metal toolchain): a slip in one would not stop the build, and the sea would
simply be flat, or have no wakes or gusts, on the headset. Run on a Mac by the Vision Pro workflow; where there is no Metal
compiler it says so and passes.

    python3 tools/shaders.py
"""
import pathlib, re, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).resolve().parent.parent / 'BoatWalk'
# What each file puts before its source when it compiles it: any numbers of the right kind will do here.
DEFINES = {
    'SeaKernel.swift': {'WAKE_NEAR': 'float(128.0)', 'WAKE_FAR': 'float(640.0)', 'GUSTS_ACROSS': 'float(1120.0)'},
    'Wake.swift': {'PAST': '256', 'ANGLES': '48', 'SPEEDS': '12', 'SPEED': 'float(1.0)', 'WIDEST': 'float(1.4)', 'STEP': 'float(0.03)', 'SLICK': 'float(0.06)'},
    'Gusts.swift': {'NOISE_N': '128'},
    'LifeKernel.swift': {'WAKE_NEAR': 'float(128.0)', 'WAKE_FAR': 'float(640.0)', 'TILE': 'float(12.0)', 'MURK': 'float(80.0)'},
    'Heavens.swift': {'STAR_GAIN': 'float(4.0)'},
}


def main():
    found = [(f, m.group(1)) for f in sorted(HERE.glob('*.swift')) for m in re.finditer(r'#"""\n(#include <metal_stdlib>.*?)"""#', f.read_text(), re.S)]
    # SeaKernel and LifeKernel put OddWater.swift's text in where theirs says ODD, as they do in the app
    odd = re.search(r'static let metal = #"""\n(.*?)"""#', (HERE / 'OddWater.swift').read_text(), re.S).group(1)
    found = [(f, text.replace('// ODD\n', odd)) for f, text in found]
    if not found: sys.exit('shaders.py: found no Metal source in ' + str(HERE))
    try:
        ok = subprocess.run(['xcrun', 'metal', '--version'], capture_output=True, text=True).returncode == 0
    except OSError:
        ok = False
    if not ok:
        print(f'::notice title=Metal kernels::not compiled: no Metal compiler here ({len(found)} kernels in {", ".join(sorted({f.name for f, _ in found}))})')
        return
    bad = 0
    with tempfile.TemporaryDirectory() as tmp:
        for f, source in found:
            if f.name not in DEFINES: sys.exit(f'shaders.py: {f.name} has Metal source; say in DEFINES what it puts before it')
            text = ''.join(f'#define {k} {v}\n' for k, v in DEFINES[f.name].items()) + source
            path = pathlib.Path(tmp) / (f.stem + '.metal'); path.write_text(text)
            r = subprocess.run(['xcrun', 'metal', '-c', str(path), '-o', str(path.with_suffix('.air'))], capture_output=True, text=True)
            if r.returncode:
                bad += 1
                for line in [l for l in r.stderr.splitlines() if 'error' in l][:4]: print(f'::error title=Metal kernels, {f.name}::{line[-500:]}')
                print(r.stderr[-3000:])
    if bad: sys.exit(f'shaders.py: {bad} of {len(found)} would not compile')
    print(f'::notice title=Metal kernels::{len(found)} compile ({", ".join(f.name for f, _ in found)})')


main()
