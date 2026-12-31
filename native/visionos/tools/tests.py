#!/usr/bin/env python3
"""Run the web simulator's own checks (tests/) on the app's bundle of its physics, in JavaScriptCore.

tests/run.sh runs them on src/sail as it is, as modules. Here each check is given the modules out of the bundle that
tools/bundle.py makes for the app, translated and in a plain script as the app runs them; what a check needs that the app
does not have is translated and added after. So a fault in the translation, or in how the app's engine takes it, shows up
in the same checks as a fault in the physics would. This repository's own boats only: a fleet has checks of its own.

    python3 -I native/visionos/tools/tests.py                      # all of them, a few at a time
    python3 -I native/visionos/tools/tests.py physics.test.js      # one, with everything it says

Without a Mac's JavaScriptCore it uses node, which checks the translation but not the engine.
"""
import os, re, subprocess, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))        # python3 -I leaves it out
from bundle import JSC, REPO, engine, gather, key, roll, wrap

TESTS = REPO / 'tests'
# what tests/run.sh is for, of the parts the app is made of. The rest check the page or the polar tools (which are command lines
# too, and wait for files at their top level, as a plain script cannot), or take minutes to print a table
ALL = ['physics.test.js', 'ball.check.js', 'broach.check.js', 'coral.check.js', 'crew.check.js', 'moor.check.js', 'pickup.check.js', 'plan.check.js', 'phrf.check.js',
       'race.check.js', 'meet.check.js', 'wake.check.js', 'waves.check.js', 'gusts.check.js', 'wet.check.js', 'storm.check.js', 'stars.check.js', 'polars.check.js', 'coursecard.check.js']
BAD = re.compile(r'\bFAIL(ED|S)?\b|^\s*✗|\b[1-9]\d* failed\b', re.M)


def script(name, text, had):
    """The bundle with check `name` after it."""
    mods = gather((TESTS / name).resolve(), had=had)
    test = mods.pop()
    out = [text]
    out += [wrap(p, m) for p, m in mods]
    m = test[1]
    head = [f'const {{ {", ".join(n if n == a else f"{n}: {a}" for n, a in names)} }} = __m["{key(dep)}"];' for dep, names in m['imports']]
    out += ['(async () => {', *head, m['body'], "})().then(() => print('--done--'), (e) => { print('--threw-- ' + e + '\\n' + (e && e.stack)); });"]
    return '\n'.join(out)


def run(name, text, had, where, with_):
    f = Path(where) / name
    f.write_text(script(name, text, had))
    cmd = [*with_, str(f)]
    t0 = time.time()
    try: r = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
    except subprocess.TimeoutExpired: return name, False, 'took more than 15 minutes', 900
    said = (r.stdout + r.stderr).strip()
    return name, r.returncode == 0 and '--done--' in said and not BAD.search(said), said.replace('--done--', '').strip(), time.time() - t0


def main():
    names = sys.argv[1:] or ALL
    text, had = roll()
    print(f'{len(names)} checks on the bundled physics, in {"JavaScriptCore" if JSC.exists() else "node"}', flush=True)
    bad = 0
    with tempfile.TemporaryDirectory() as where, ThreadPoolExecutor(max_workers=max(1, min(4, os.cpu_count() or 1))) as pool:
        with_ = engine(where)      # once, before any check starts: it writes node's few lines to a file, and a check starting while another wrote them again read an empty file and said nothing
        for name, ok, said, took in pool.map(lambda n: run(n, text, had, where, with_), names):
            bad += not ok
            if len(names) == 1: print(said)
            lines = [l for l in said.splitlines() if BAD.search(l) or '--threw--' in l] or said.splitlines()[-6:]
            print(f'{"ok  " if ok else "FAIL"} {name} ({took:.0f} s): {said.splitlines()[-1][:150] if said and ok else ""}', flush=True)
            if not ok: print('\n'.join('     ' + l[:400] for l in lines[:20]), flush=True)
            if not ok and os.environ.get('GITHUB_ACTIONS'): print(f'::error title=Vision Pro physics, {name}::' + ' | '.join(l.strip()[:300] for l in lines[:4]), flush=True)      # where the pull request shows it
    if bad: sys.exit(f'error: tests.py: {bad} of {len(names)} checks fail on the bundled physics')


if __name__ == '__main__':
    main()
