#!/usr/bin/env python3
"""Export every boat as a .glb with her moving parts kept apart, for convert.py.

The snapshots in models/ are the walkthrough's: each boat merged into one mesh per material, so her
boom can't swing. This serves the repo and tools/export.html, which builds each boat the way the
sailing simulator does (Kit.split: the boom, wheels, boards and so on as named pieces) and saves her
here, to native/visionos/build/glb/<id>.glb, which convert.py then prefers to models/<id>.glb, with
<id>.parts.json: each moving piece's own data (a wheel's centre, radius and tilt; a rudder's stock),
<id>.places.json: the places to stand, their heights worked out (some are the boat's own constants),
<id>.screens.json: her instrument screens (K.screen), for the app to put live pages on, and
<id>.hull.json: her length overall and beam, for her figures.

    python3 -I native/visionos/tools/export.py      then open http://localhost:8795/native/visionos/tools/export.html

A fleet's boats (tools/fleet.py) are exported with this repository's own, with <id>.places.json: the places to stand in her.

Boats of your own: download each from the web page's customizer ("Download", a .boat.json file) and put the files in
native/visionos/mine/ (or --mine <folder>). Each is built from her base with her finish and added parts, the hull and bottom
in her colours, and saved as my<name>.glb with the rest; in the app she sails on her base's figures.

It only accepts files on localhost, under build/glb.
"""
import argparse, functools, http.server, json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))        # python3 -I leaves it out
from fleet import fleets, roots

REPO = HERE.parents[2]
OUT = HERE.parent / 'build' / 'glb'
MINE = HERE.parent / 'mine'


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')          # always the boats' current code
        super().end_headers()

    def do_GET(self):
        if self.path == '/mine.json':
            data = json.dumps([f.read_text() for f in sorted(MINE.glob('*.boat.json'))] if MINE.is_dir() else []).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            return self.wfile.write(data)
        if self.path != '/fleet.json': return super().do_GET()
        n = {str(r): i for i, r in enumerate(roots())}
        data = json.dumps([{'id': b['id'], 'name': b['name'], 'url': f'/fleet/{n[str(b["root"])]}/{b["dir"].relative_to(b["root"])}/index.js'} for b in fleets()]).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def translate_path(self, path):
        """/fleet/<n>/... is in the fleet's folder; the base class keeps the rest of the path inside whichever folder it is."""
        m, home = re.match(r'/fleet/(\d+)(/.*)', path), self.directory
        if not m or int(m.group(1)) >= len(roots()): return super().translate_path(path)
        try:
            self.directory = str(roots()[int(m.group(1))])
            return super().translate_path(m.group(2))
        finally: self.directory = home

    def do_PUT(self):
        m = re.fullmatch(r'/save/([a-z0-9]+(?:\.glb|\.parts\.json|\.screens\.json|\.hull\.json|\.places\.json))', self.path)
        if not m:
            return self.send_error(404)
        size = int(self.headers.get('Content-Length', 0))
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / m.group(1)).write_bytes(self.rfile.read(size))
        self.send_response(204)
        self.end_headers()

    def log_message(self, fmt, *args):
        if self.command == 'PUT': super().log_message(fmt, *args)


def main():
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('--port', type=int, default=8795)
    p.add_argument('--mine', type=Path, help='a folder of .boat.json files from the web customizer (default: native/visionos/mine)')
    a = p.parse_args()
    global MINE
    if a.mine: MINE = a.mine.resolve()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', a.port), functools.partial(Handler, directory=str(REPO)))
    print(f'http://localhost:{a.port}/native/visionos/tools/export.html  (saving to {OUT})', flush=True)
    server.serve_forever()


if __name__ == '__main__':
    main()
