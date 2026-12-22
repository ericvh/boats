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

It only accepts files on localhost, under build/glb.
"""
import argparse, functools, http.server, re
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
OUT = HERE.parent / 'build' / 'glb'


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')          # always the boats' current code
        super().end_headers()

    def do_PUT(self):
        m = re.fullmatch(r'/save/([a-z0-9]+(?:\.glb|\.parts\.json|\.screens\.json|\.places\.json|\.hull\.json))', self.path)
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
    a = p.parse_args()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', a.port), functools.partial(Handler, directory=str(REPO)))
    print(f'http://localhost:{a.port}/native/visionos/tools/export.html  (saving to {OUT})', flush=True)
    server.serve_forever()


if __name__ == '__main__':
    main()
