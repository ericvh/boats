#!/usr/bin/env python3
"""Make a version of the site that has one fleet's boats and no others.

  python3 tools/club.py SITE FLEET FOLDER [PLACE]

SITE is the folder about to be published. FLEET is a repository of boats with a fleet.json (boat-template/AGENTS.md).
SITE/FOLDER/ gets both pages, for that fleet alone. They run the same scripts as the site's own pages, from SITE/src and
SITE/vendor: their import maps only swap the list of boats, src/boats/registry.js, for one of the fleet. Run it before
tools/stamp.py. serve.py makes the same pages up as they are asked for.

PLACE is where the simulator starts there: a name from PLACES in src/sail/terrain.js. Without it, the made-up islands.
"""
import html as entities
import json
import re
import shutil
import sys
from pathlib import Path

PAGES = ("index.html", "sail.html")


def read(fleet):
    """The fleet: its fleet.json, checked as far as what is written into scripts and paths here."""
    out = json.loads((Path(fleet) / "fleet.json").read_text())
    for b in out["boats"]:
        if not re.fullmatch(r"[a-z][a-z0-9-]{1,31}", b["id"]):
            raise SystemExit(f"{fleet}/fleet.json: bad id {b['id']!r}")
    for f in files(out):
        if not re.fullmatch(r"[\w./-]+\.js", f) or f.startswith("/") or ".." in f.split("/"):
            raise SystemExit(f"{fleet}/fleet.json: bad file {f!r}")
    return out


def folder(boat):
    return boat.get("dir", boat["id"]).rstrip("/")


def files(fleet):
    """Every script of the fleet, by its path in the repository."""
    return [*fleet.get("shared", []), *(f"{folder(b)}/{f}" for b in fleet["boats"] for f in dict.fromkeys(["index.js", *b.get("files", [])]))]


def registry(fleet, start=None):
    """The list of boats, in place of src/boats/registry.js. A boat's model is built from her index.js when she is chosen;
    what she sails on is wanted for all of them at once."""
    lines = [f"// The boats of {json.dumps(fleet['name'])}, made by tools/club.py from its fleet.json."]
    for i, b in enumerate(fleet["boats"]):
        for name, short in (("SAILING", "S"), ("POLARS", "P")):
            if f"{name.lower()}.js" in b.get("files", []):
                lines.append(f"import {{ {name} as {short}{i} }} from './fleet/{folder(b)}/{name.lower()}.js';")
    lines += ["", "export const IMPORTS = false;", f"export const START = {json.dumps(start)};", "export const BOATS = ["]
    for i, b in enumerate(fleet["boats"]):
        has = lambda f: f in b.get("files", [])
        lines.append(f"  {{ id: {json.dumps(b['id'])}, name: {json.dumps(b['name'])}, sailing: {f'S{i}' if has('sailing.js') else 'null'}, "
                     f"polars: {f'P{i}' if has('polars.js') else 'null'}, load: () => import('./fleet/{folder(b)}/index.js') }},")
    return "\n".join([*lines, "];", ""])


def page(html, fleet):
    """One of the site's pages, as it is in a folder of the site, with the fleet's list of boats."""
    def once(pattern, new, text):
        text, n = re.subn(pattern, new, text, flags=re.S)
        if n != 1:
            raise SystemExit(f"tools/club.py: expected one {pattern}, found {n}")
        return text

    def imports(m):
        up = {name: f".{to}" for name, to in json.loads(m[2])["imports"].items()}      # ./src/ is ../src/ from there
        return m[1] + json.dumps({"imports": {**up, "../src/boats/registry.js": "./registry.js"}}) + m[3]

    html = once(r"<title>(.*?)</title>", lambda m: f"<title>{m[1]}: {entities.escape(fleet['name'])}</title>", html)
    html = once(r'(<script type="importmap">)(.*?)(</script>)', imports, html)
    return once(r'(<script type="module" src=")\./', lambda m: f"{m[1]}../", html)


def main(site, source, name, start=None):
    site, source, fleet = Path(site), Path(source), read(source)
    if start and f"['{start}', " not in (site / "src/sail/terrain.js").read_text():
        raise SystemExit(f"tools/club.py: no place called {start!r} in src/sail/terrain.js")
    out = site / name
    out.mkdir()
    for p in PAGES:
        (out / p).write_text(page((site / p).read_text(), fleet))
    shutil.copy(site / "visits.html", out)
    (out / "registry.js").write_text(registry(fleet, start))
    for f in files(fleet):
        to = out / "fleet" / f
        to.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(source / f, to)
    print(f"{name}/: {len(fleet['boats'])} boats of {fleet['name']}")


if __name__ == "__main__":
    if len(sys.argv) not in (4, 5):
        raise SystemExit(__doc__)
    main(*sys.argv[1:])
