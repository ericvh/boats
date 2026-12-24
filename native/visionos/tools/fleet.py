"""The fleets of boats from other repositories that the app is built with, for bundle.py, export.py and convert.py.

A fleet is a folder with a fleet.json (boat-template/AGENTS.md). By default it is the checkout of ayc-boats beside this
repository's, if there is one; FLEET in the environment names others instead, as paths with ":" between them, or none if
it is empty. Without a fleet the app has this repository's own boats, as before.
"""
import json, os, re, sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]


def roots():
    """The fleets' folders."""
    named = os.environ.get('FLEET')
    if named is None:
        beside = REPO.parent / 'ayc-boats'
        return [beside] if (beside / 'fleet.json').exists() else []
    found = [Path(p).expanduser().resolve() for p in named.split(':') if p]
    for p in found:
        if not (p / 'fleet.json').exists(): sys.exit(f'FLEET: no fleet.json in {p}')
    return found


def fleets(ours=()):
    """Every fleet's boats: { id, name, dir (absolute), root (absolute) }. ours: ids they may not take."""
    out, taken = [], set(ours)
    for root in roots():
        for b in json.loads((root / 'fleet.json').read_text())['boats']:
            where = (root / b.get('dir', b['id'])).resolve()
            if not re.fullmatch(r'[a-z0-9]+', b['id']) or not where.is_relative_to(root): sys.exit(f'{root}/fleet.json: cannot take "{b["id"]}"')
            if b['id'] in taken: sys.exit(f'{root}/fleet.json: there is already a boat "{b["id"]}"')
            taken.add(b['id'])
            out.append({'id': b['id'], 'name': b['name'], 'dir': where, 'root': root})
    return out
