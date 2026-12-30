#!/usr/bin/env python3
"""Roll sim/sim.js and the src/sail modules it imports into one plain script for JavaScriptCore.

JavaScriptCore's public API runs scripts, not ES modules, so each module goes inside a function of its
own and its imports come from the modules before it. It handles only the forms these modules use:
`import { a, b as c } from './x.js'`, `import * as X from './x.js'`, `export const|let|function|class name` and `export { a, b as c };`. Anything else stops it,
so it never ships a half-translated module. A boat's data may also be `export default` and `import D from`.

The fleets in tools/fleet.py (a checkout of ayc-boats beside this one) go in too: each boat's sailing.js and
polars.js, with the shared modules they import, handed to src/sail/adopt.js as the web page does with imports.

The menus come from src/sail/controls.js, which names a few things from modules that draw with three.js or need a web
page; sim/web-only.js stands in for those (STAND_INS).

Then it runs tools/check.js, tools/menu.check.js, tools/life.check.js, tools/hazards.check.js and tools/place.check.js on the bundle in JavaScriptCore (in node, where there is no Mac):
every boat must put to sea and sail, every menu button can be pressed, and a real place is fetched (from a stand-in) and sailed in.
tools/tests.py runs the web simulator's own checks on the bundle; that takes minutes, so the build does not.
The Xcode build runs this before it copies the app's resources (see project.yml), so the app always
carries the physics src/sail has now; physics.js is rewritten only when it changes.

    python3 -I native/visionos/tools/bundle.py        # writes BoatWalk/Boats/physics.js
"""
import json, re, shutil, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))        # python3 -I leaves it out
from fleet import fleets

NATIVE = HERE.parent
REPO = NATIVE.parents[1]
ENTRY = NATIVE / 'sim' / 'sim.js'
OUT = NATIVE / 'BoatWalk' / 'Boats' / 'physics.js'
CHECK = HERE / 'check.js'
STAND_INS = {(REPO / 'src' / p).resolve(): (NATIVE / 'sim' / 'web-only.js').resolve() for p in ('sail/look.js', 'sail/rig.js', 'sail/sea.js', 'sail/sky.js', 'xrui.js', 'feedback.js', 'harbor.js')}
MENUS = HERE / 'menu.check.js'
LIFE = HERE / 'life.check.js'
ODD = HERE / 'hazards.check.js'
PLACES = (HERE / 'standin.js', HERE / 'place.check.js')        # real places, with the map services stood in for
ADOPTED = NATIVE / 'sim' / 'adopted.js'        # made up here, never written
BLOCKS = (NATIVE / 'sim' / 'blocks.js').resolve()        # the same: the tall buildings of the places that have landmarks (src/sail/landmarks/<id>.json)
OURS = {p.name for p in (REPO / 'src' / 'boats').iterdir() if p.is_dir()}
THREE = REPO / 'vendor' / 'three' / 'three.module.min.js'        # what the page's import map calls 'three': the views of the hazards are made with it (sim/props.js)
JSC = Path('/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc')

IMPORT = re.compile(r"^import\s*\{([^}]*)\}\s*from\s*'([^']+)';?[ \t]*$", re.M)
STAR = re.compile(r"^import\s*\*\s*as\s+([A-Za-z_$][\w$]*)\s+from\s*'([^']+)';?[ \t]*$", re.M)         # import * as THREE from 'three';
DEFAULT = re.compile(r"^import\s+([A-Za-z_$][\w$]*)\s+from\s*'([^']+)';?[ \t]*$", re.M)
NAMED = re.compile(r'^export\s*\{([^}]*)\};?[ \t]*$', re.M)          # export { a, b as c };
EXPORT = re.compile(r'^export\s+(?:async\s+)?(const|let|function\*?|class)\s+([A-Za-z_$][\w$]*)', re.M)


def more_names(src, i):
    """The names after the first in `const a = 1, b = 2;`: walk to the statement's end, taking each name after a comma at depth 0."""
    depth, names, quote = 0, [], None
    while i < len(src):
        ch = src[i]
        if quote:
            if ch == '\\': i += 1
            elif ch == quote: quote = None
        elif ch in '\'"`': quote = ch
        elif src.startswith('//', i): i = src.find('\n', i) - 1
        elif src.startswith('/*', i): i = src.find('*/', i) + 1
        elif ch in '([{': depth += 1
        elif ch in ')]}': depth -= 1
        elif depth == 0 and ch == ';': break
        elif depth == 0 and ch == '\n' and re.match(r'\s*(export|import|const|let|var|function|class|if|for|while|return)\b', src[i + 1:]): break   # no semicolon
        elif depth == 0 and ch == ',':
            m = re.match(r'\s*([A-Za-z_$][\w$]*)\s*=(?!=)', src[i + 1:])
            if m: names.append(m.group(1))
        i += 1
    return names


def library(path):
    """three.js as it is published, small and on a few long lines: all of it up to its one list of exports, and that list."""
    src = path.read_text()
    at = src.rfind('export{')
    if at < 0 or not src.rstrip().endswith('};'): sys.exit(f'{path}: cannot find its list of exports')
    exports = []
    for part in filter(None, (q.strip() for q in src[at + 7:src.rindex('}')].split(','))):
        a = re.fullmatch(r'([\w$]+)(?:\s+as\s+([\w$]+))?', part)
        if not a: sys.exit(f'{path}: cannot read export "{part}"')
        exports.append(a.group(1) if not a.group(2) else f'{a.group(2)}: {a.group(1)}')
    return {'path': path, 'imports': [], 'exports': exports, 'names': [e.split(':')[0] for e in exports], 'body': src[:at]}


def read(path, src=None):
    if path == THREE: return library(path)
    if src is None and path == BLOCKS: src = blocks()
    src = path.read_text() if src is None else src
    src = re.sub(r'^import\b.*$', lambda m: re.sub(r";[ \t]*(?=import\s*[{\w$])", ';\n', m.group(0)), src, flags=re.M)      # several imports on a line
    where = lambda name: THREE if name == 'three' else STAND_INS.get(at := (path.parent / name).resolve(), at)
    imports = [(where(m.group(2)), [('__default', m.group(1))]) for m in DEFAULT.finditer(src)]
    imports += [(where(m.group(2)), [('*', m.group(1))]) for m in STAR.finditer(src)]
    for m in IMPORT.finditer(src):
        names = []
        for part in m.group(1).split(','):
            part = part.strip()
            if not part: continue
            a = re.fullmatch(r'([\w$]+)(?:\s+as\s+([\w$]+))?', part)
            if not a: sys.exit(f'{path}: cannot read import "{part}"')
            names.append((a.group(1), a.group(2) or a.group(1)))
        imports.append((where(m.group(2)), names))
    body = STAR.sub('', DEFAULT.sub('', IMPORT.sub('', src)))
    exports, renamed = [], []
    for m in NAMED.finditer(body):
        for part in filter(None, (q.strip() for q in m.group(1).split(','))):
            a = re.fullmatch(r'([\w$]+)(?:\s+as\s+([\w$]+))?', part)
            if not a: sys.exit(f'{path}: cannot read export "{part}"')
            renamed.append((a.group(1), a.group(2) or a.group(1)))
    body = NAMED.sub('', body)
    if re.search(r'^export default\b', body, re.M):
        body = re.sub(r'^export default\b', 'const __default =', body, count=1, flags=re.M)
        exports.append('__default')
    for m in EXPORT.finditer(body):
        exports.append(m.group(2))
        if m.group(1) in ('const', 'let'): exports += more_names(body, m.end())
    body = EXPORT.sub(lambda m: m.group(0)[len('export '):].lstrip(), body)
    left = re.search(r'^\s*(import|export)\b.*', body, re.M)
    if left: sys.exit(f'{path}: cannot translate "{left.group(0).strip()}"')
    exports += [n if n == a else f'{a}: {n}' for n, a in renamed]
    return {'path': path, 'imports': imports, 'exports': exports, 'names': [e.split(':')[0] for e in exports], 'body': body}


def blocks():
    """A module with each place's tall buildings, which the web page fetches as it needs them (landmarks-view.js)."""
    files = sorted((REPO / 'src' / 'sail' / 'landmarks').glob('*.json'))
    return 'export const BLOCKS = {\n' + ''.join(f'  {json.dumps(f.stem)}: {json.dumps(json.loads(f.read_text()).get("blocks") or [], separators=(",", ":"))},\n' for f in files) + '};\n'


def adopted(guests):
    """A module that hands the simulator each fleet boat's specification and polars."""
    out = [f"import {{ adopt }} from '{REPO / 'src/sail/adopt.js'}';"]
    for b in guests:
        out += [f"import {{ SAILING as S_{b['id']} }} from '{b['dir'] / 'sailing.js'}';", f"import {{ POLARS as P_{b['id']} }} from '{b['dir'] / 'polars.js'}';"]
    return '\n'.join(out + [f"adopt('{b['id']}', S_{b['id']}, P_{b['id']});" for b in guests]) + '\n'


def key(p):
    """A module's name in the bundle: its path in this repository, or beside it."""
    return str(p.relative_to(REPO)) if p.is_relative_to(REPO) else f'{p.relative_to(REPO.parent)}' if p.is_relative_to(REPO.parent) else str(p)


def gather(entry, guests=(), had=()):
    """The modules `entry` needs that are not among `had`, each after those it imports: [(path, module), ...]."""
    mods, order = {}, []

    def visit(path, trail=(), src=None):
        if path in trail: sys.exit('import cycle: ' + ' -> '.join(p.name for p in (*trail, path)))
        if path in mods: return
        mods[path] = read(path, src)
        for dep, _ in mods[path]['imports']: visit(dep, (*trail, path))
        order.append(path)

    if guests: visit(ADOPTED, src=adopted(guests))
    visit(entry)
    for m in mods.values():
        for dep, names in m['imports']:
            missing = [n for n, _ in names if n != '*' and n not in mods[dep]['names']]
            if missing: sys.exit(f'{m["path"].name} imports {missing} from {dep.name}, which does not export them')
    return [(p, mods[p]) for p in order if p not in had]


def wrap(p, m):
    """A module as a function of its own, its exports kept in __m under its name."""
    head = [f'const {names[0][1]} = __m[{json.dumps(key(dep))}];' if names[0][0] == '*' else f'const {{ {", ".join(n if n == a else f"{n}: {a}" for n, a in names)} }} = __m[{json.dumps(key(dep))}];' for dep, names in m['imports']]
    return '\n'.join([f'__m[{json.dumps(key(p))}] = (() => {{', *head, m['body'].rstrip(), f'return {{ {", ".join(m["exports"])} }};', '})();'])


def roll(guests=()):
    """The whole bundle, and the modules in it."""
    mods = gather(ENTRY.resolve(), guests)
    out = ['// Made by native/visionos/tools/bundle.py from ' + ', '.join(key(p) for p, _ in mods) + '. Do not edit.',
           "'use strict';", 'const __m = {};', *(wrap(p, m) for p, m in mods), f'globalThis.Sim = __m[{json.dumps(key(ENTRY.resolve()))}];']
    return '\n'.join(out) + '\n', [p for p, _ in mods]


def main():
    guests = fleets(OURS)
    text, order = roll(guests)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    same = OUT.exists() and OUT.read_text() == text
    if not same: OUT.write_text(text)
    if guests: print(f'with {len(guests)} boats from {", ".join(sorted({str(b["root"]) for b in guests}))}')
    print(f'physics.js: {len(order)} modules, {len(text) / 1e3:.0f} kB' + (', unchanged' if same else ''))
    check()


HOST = "globalThis.print = (...a) => console.log(...a); require('v8').setFlagsFromString('--allow-natives-syntax'); globalThis.drainMicrotasks = new Function('%PerformMicrotaskCheckpoint()'); const fs = require('fs'), vm = require('vm'), files = process.argv.slice(2); process.argv.length = 2; for (const f of files) vm.runInThisContext(fs.readFileSync(f, 'utf8'), f);"


def engine(where):
    """The command that runs plain scripts one after another, as the app's engine does: a Mac's JavaScriptCore, or node where there is none
    (which checks the translation, not the engine). where: a folder to keep node's few lines in. None if there is neither.
    Either has drainMicrotasks(), which lets promises run in the middle of a script (place.check.js)."""
    if JSC.exists(): return [str(JSC)]
    if not shutil.which('node'): return None
    host = Path(where) / 'host.cjs'
    host.write_text(HOST)
    return ['node', str(host)]


def check():
    """Sail every boat on the bundle, press every button of the menus and call every animal; if it won't, say why and stop."""
    with tempfile.TemporaryDirectory() as where:
        run_with = engine(where)
        if not run_with:
            print('warning: no JavaScriptCore shell or node here, so the bundle is not checked')
            return
        for test in ((CHECK,), (MENUS,), (LIFE,), (ODD,), PLACES):
            run = subprocess.run([*run_with, str(OUT), *map(str, test)], capture_output=True, text=True, timeout=300)
            said = (run.stdout + run.stderr).strip()
            if run.returncode != 0 or 'checked' not in said: sys.exit(f'the bundled physics fails tools/{test[-1].name}:\n{said}')
            print(said)


if __name__ == '__main__':
    try:
        main()
    except SystemExit as e:
        if isinstance(e.code, str): sys.exit(f'error: bundle.py: {e.code}')        # "error:" so Xcode shows it as one
        raise
