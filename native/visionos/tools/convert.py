#!/usr/bin/env python3
"""Turn the boats into what the visionOS app bundles.

It takes each boat from build/glb/<id>.glb, which export.py writes with her moving parts (boom, wheels,
boards…) kept as named pieces, or failing that from the walkthrough's snapshot in models/<id>.glb,
where everything is merged and the boom can't swing.

Then it runs bundle.py, which rolls the web simulator's physics into BoatWalk/Boats/physics.js.

For each boat it writes BoatWalk/Boats/<id>.usdz (the model, textures packed in, checked for
RealityKit) and BoatWalk/Boats/<id>.json (her name and the places to stand, read from the same
PLACES list the web walkthrough uses). It uses only Apple's USD tools that ship with macOS:
usdcat reads the .glb, usdextract pulls out its textures, usdzip packs the result.

    python3 -I native/visionos/tools/convert.py            # every boat in build/glb/ or models/
    python3 -I native/visionos/tools/convert.py mono25     # just these
"""
import json, re, shutil, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
MODELS = REPO / 'models'
EXPORTED = HERE.parent / 'build' / 'glb'
OUT = HERE.parent / 'BoatWalk' / 'Boats'
NUM = r'(-?\d+(?:\.\d+)?)'


def names():
    """Boat names from the table in the README: | `id` | Name | ..."""
    out = {}
    for line in (REPO / 'README.md').read_text().splitlines():
        m = re.match(r'\|\s*`([a-z0-9]+)`\s*\|\s*([^|]+?)\s*\|', line)
        if m: out[m.group(1)] = m.group(2)
    return out


def places(boat):
    """Her places to stand as export.html saved them; or, without those, the PLACES list in src/boats/<id>/index.js: t to starboard, s forward of the stern, y rough floor, heading clockwise from the bow."""
    saved = EXPORTED / f'{boat}.places.json'
    if saved.exists():
        saved = json.loads(saved.read_text())
        return saved['places'] if isinstance(saved, dict) else saved      # a fleet's boat has her name there too
    src = REPO / 'src' / 'boats' / boat / 'index.js'
    if not src.exists(): return []
    m = re.search(r'PLACES\s*=\s*\[(.*?)\];', src.read_text(), re.S)
    if not m: return []
    out = []
    for e in re.finditer(r'\{([^{}]*)\}', m.group(1)):
        body = e.group(1)
        get = lambda k, pat: (re.search(rf'\b{k}\s*:\s*{pat}', body) or [None, None])[1]
        pid, label = get('id', r"'([^']*)'"), get('label', r"'([^']*)'")
        t, s = get('t', NUM), get('s', NUM)
        if not (pid and label): continue
        # a height that is one of her code's constants can't be read here, and a guess puts you on the wrong deck
        for k in ('t', 's', 'y', 'heading'):
            if re.search(rf'\b{k}\s*:', body) and get(k, NUM + r'\s*(?:,|$)') is None:
                sys.exit(f'{boat}: the {k} of her place "{pid}" is not a plain number; run export.py and export her again')
        out.append({'id': pid, 'label': label, 't': float(t), 's': float(s),
                    'y': float(get('y', NUM) or 1.2), 'heading': float(get('heading', NUM) or 0)})
    return out


def run(*args, cwd):
    r = subprocess.run(args, cwd=cwd, capture_output=True, text=True)
    if r.returncode: sys.exit(f'{args[0]} failed:\n{r.stdout}{r.stderr}')
    return r.stdout


def convert(glb, name):
    boat = glb.stem
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        run('usdcat', str(glb), '-o', 'boat.usda', cwd=work)
        run('usdextract', '-o', 'tex', str(glb), cwd=work)
        # usdcat points textures inside the .glb (@/path/boat.glb[name.png]@); point them at the extracted files
        usda = (work / 'boat.usda').read_text()
        usda = re.sub(r'@[^@\[]*\.glb\[([^\]]+)\]@', r'@tex/\1@', usda)
        (work / 'boat.usda').write_text(usda)
        run('usdzip', '--arkitAsset', 'boat.usda', 'boat.usdz', cwd=work)
        check = run('usdchecker', '--arkit', 'boat.usdz', cwd=work)
        if 'Success' not in check: sys.exit(f'{boat}: usdchecker says\n{check}')
        shutil.copy(work / 'boat.usdz', OUT / f'{boat}.usdz')
    info = {'id': boat, 'name': name, 'places': places(boat)}
    stand = EXPORTED / f'{boat}.places.json'               # a fleet's boat (tools/fleet.py): her name and places, from export.html
    if glb.parent == EXPORTED and stand.exists():
        stand = json.loads(stand.read_text())
        if isinstance(stand, dict): info['name'] = stand['name']
        if isinstance(stand, dict) and stand.get('base'): info['base'] = stand['base']      # a boat of your own: the one she is made from
    parts = EXPORTED / f'{boat}.parts.json'                # the moving pieces' data, from export.html
    if glb.parent == EXPORTED and parts.exists(): info['parts'] = json.loads(parts.read_text())
    screens = EXPORTED / f'{boat}.screens.json'            # her instrument screens, from export.html
    if glb.parent == EXPORTED and screens.exists(): info['screens'] = json.loads(screens.read_text())
    hull = EXPORTED / f'{boat}.hull.json'                  # her length overall and beam, from export.html
    if glb.parent == EXPORTED and hull.exists(): info['hull'] = json.loads(hull.read_text())
    (OUT / f'{boat}.json').write_text(json.dumps(info, indent=1, ensure_ascii=False) + '\n')
    size = (OUT / f'{boat}.usdz').stat().st_size / 1e6
    print(f'{boat:16} {size:5.1f} MB  {len(info["places"]):2} places  {info["name"]}  (from {glb.parent.relative_to(REPO)})')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = sys.argv[1:]
    found = {g.stem: g for g in MODELS.glob('*.glb')} | {g.stem: g for g in EXPORTED.glob('*.glb')}
    glbs = [found[k] for k in sorted(found)]
    if wanted: glbs = [g for g in glbs if g.stem in wanted]
    if not glbs: sys.exit(f'No models found in {EXPORTED} or {MODELS}')
    titles = names()
    for glb in glbs: convert(glb, titles.get(glb.stem, glb.stem))        # a fleet's boat brings her own name
    # and the sailing physics, from the web simulator's own modules
    subprocess.run([sys.executable, '-I', str(HERE / 'bundle.py')], check=True)


if __name__ == '__main__':
    main()
