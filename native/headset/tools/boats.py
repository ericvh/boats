#!/usr/bin/env python3
"""Put the boats and the physics where the headset app bundles them: app/boats/.

The boats are the Vision Pro app's own exports (native/visionos/tools/export.py writes build/glb/<id>.glb with her moving
parts kept apart), and the physics is its bundle of src/sail (native/visionos/tools/bundle.py), so both apps sail the same
boats on the same code. Godot reads a .glb as it is, so nothing is converted: each is copied as <id>.boat, a name Godot's
editor does not try to import, with <id>.json beside it (her name, places to stand, moving parts, screens and size).

    python3 -I native/visionos/tools/export.py     # then open the page it names, as for the Vision Pro app
    python3 -I native/headset/tools/boats.py       # every boat exported; or name some: boats.py mono25 perfcat52
"""
import json, shutil, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
VISION = REPO / 'native' / 'visionos'
EXPORTED = VISION / 'build' / 'glb'
OUT = HERE.parent / 'app' / 'boats'
sys.path.insert(0, str(VISION / 'tools'))        # python3 -I leaves it out
import convert        # its names() and places(): the same reading of the README and of each boat's PLACES


def main():
    wanted = sys.argv[1:]
    glbs = sorted(g for g in EXPORTED.glob('*.glb') if not wanted or g.stem in wanted)
    if not glbs: sys.exit(f'error: boats.py: no boats in {EXPORTED}: run native/visionos/tools/export.py first')
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*'):
        if old.suffix in ('.boat', '.json') and not wanted: old.unlink()
    titles, index = convert.names(), []
    for glb in glbs:
        boat = glb.stem
        info = {'id': boat, 'name': titles.get(boat, boat), 'places': convert.places(boat)}
        stand = EXPORTED / f'{boat}.places.json'
        if stand.exists():
            stand = json.loads(stand.read_text())
            if isinstance(stand, dict): info['name'] = stand['name']        # a fleet's boat brings her own name
        for key in ('parts', 'screens', 'hull'):
            f = EXPORTED / f'{boat}.{key}.json'
            if f.exists(): info[key] = json.loads(f.read_text())
        shutil.copy(glb, OUT / f'{boat}.boat')
        (OUT / f'{boat}.json').write_text(json.dumps(info, ensure_ascii=False) + '\n')
        index.append({'id': boat, 'name': info['name']})
        print(f'{boat:16} {glb.stat().st_size / 1e6:5.1f} MB  {len(info["places"]):2} places  {info["name"]}')
    if not wanted: (OUT / 'index.json').write_text(json.dumps(index, ensure_ascii=False) + '\n')
    # the physics: the Vision Pro app's bundle of src/sail as it is now, and the checks that are run on it there
    subprocess.run([sys.executable, '-I', str(VISION / 'tools' / 'bundle.py')], check=True)
    shutil.copy(VISION / 'BoatWalk' / 'Boats' / 'physics.js', OUT / 'physics.js')
    for check in ('check.js', 'menu.check.js'): shutil.copy(VISION / 'tools' / check, OUT / check)
    print(f'{len(index) or len(glbs)} boats and the physics are in {OUT.relative_to(REPO)}')


if __name__ == '__main__':
    main()
