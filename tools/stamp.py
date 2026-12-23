#!/usr/bin/env python3
"""Mark a copy of the site with its version, ready to publish.

  python3 tools/stamp.py SITE NUMBER [COMMIT]

SITE is the folder about to be published, and is changed in place. The version goes into each page
(<meta name="build">) and into SITE/build.json, which the pages read to see whether a newer one is out.

Browsers keep every file for a while, each on its own, so a page could otherwise run some scripts from the
last version and some from this one. Here each page's import map gives every script an address that ends in a
hash of its contents (kit.js?v=1a2b...): the version a page shows is then that of all its scripts, and
scripts that have not changed need not be fetched again.

A version of the site for one fleet (tools/club.py), in a folder of its own, is marked in the same way.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

PAGES = ("index.html", "sail.html")


def git(*args):
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout.strip()


def replace_once(pattern, new, text, what):
    text, n = re.subn(pattern, lambda m: new(m) if callable(new) else new, text, flags=re.S)
    if n != 1:
        raise SystemExit(f"{what}: expected one, found {n}")
    return text


def main(site, number, commit="HEAD"):
    site = Path(site)
    build = {"number": int(number), "commit": git("rev-parse", "--short=7", commit), "time": int(git("log", "-1", "--format=%ct", commit))}

    def scripts(folder):
        """Every script a page in this folder may ask for, by its path from there: the address it is to have."""
        tops = [site / "src", site / "vendor"] + ([folder] if folder != site else [])
        out = {}
        for f in (f for top in tops for f in sorted(top.rglob("*.js"))):
            path = os.path.relpath(f, folder).replace(os.sep, "/")
            path = path if path.startswith("../") else f"./{path}"
            out[path] = f"{path}?v={hashlib.sha256(f.read_bytes()).hexdigest()[:10]}"
        return out

    def import_map(m, versioned):
        imports = json.loads(m[2])["imports"]
        out = dict(versioned)
        for name, to in imports.items():
            out[name] = to if name.endswith("/") else versioned[to]
            if name.endswith("/"):      # a whole folder under another name, such as "boats/": the same files by that name too
                out.update({name + path[len(to):]: v for path, v in versioned.items() if path.startswith(to)})
        return m[1] + json.dumps({"imports": out}, separators=(",", ":")) + m[3]

    folders = [site] + sorted(p.parent for p in site.glob("*/sail.html"))
    for folder, name in ((d, p) for d in folders for p in PAGES):
        file, versioned = folder / name, scripts(folder)
        page, html = file.relative_to(site), file.read_text()
        html = replace_once(r'<meta name="build" content="">', f'<meta name="build" content="{build["number"]} {build["commit"]} {build["time"]}">', html, f"{page}: build tag")
        html = replace_once(r'(<script type="importmap">)(.*?)(</script>)', lambda m: import_map(m, versioned), html, f"{page}: import map")
        html = replace_once(r'(<script type="module" src=")([^"]+)(")', lambda m: m[1] + versioned[m[2]] + m[3], html, f"{page}: main script")
        file.write_text(html)
    for folder in folders:
        (folder / "build.json").write_text(json.dumps(build) + "\n")
        print(f"Version {build['number']} ({build['commit']}), {len(scripts(folder))} scripts{'' if folder == site else f' for {folder.name}/'}")


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        raise SystemExit(__doc__)
    main(*sys.argv[1:])
