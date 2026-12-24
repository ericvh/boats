#!/usr/bin/env python3
"""Serve the boat walkthrough.

  python3 serve.py            desktop preview at http://localhost:8790
  python3 serve.py --https    also reachable from a headset on the same Wi-Fi,
                              at https://<this-mac's-address>:8443

Headset browsers only allow VR on secure (https) pages, so --https creates a
self-signed certificate the first time it runs. The headset will warn that the
certificate is not trusted; choose to visit the site anyway.

If the usual port is busy, the next free one is used; open the address it prints.

With a checkout of ericvh/ayc-boats beside this repository's, http://localhost:8790/ayc/
is the version of the site with those boats alone (tools/club.py).

It is also the relay for sailing together (see relay/worker.js for the published
one): browsers that open the simulator from this server can share a room.
"""
import argparse
import base64
import collections
import errno
import hashlib
import http.server
import io
import json
import re
import select
import socket
import ssl
import struct
import subprocess
import threading
import time
from pathlib import Path

from tools import club

ROOT = Path(__file__).resolve().parent
CERT_DIR = ROOT / ".cert"
CLUB, FLEET = "/ayc/", ROOT.parent / "ayc-boats"      # a fleet's version of the site, and the repository its boats are in
CLUB_START = "Lake Travis"      # where the simulator starts there, as in .github/workflows/publish.yml


PUBLISHED = ("index.html", "sail.html", "src", "vendor", "boat-template")


def working_copy():
    def git(*args):
        try:
            return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()
        except (OSError, subprocess.CalledProcessError):      # no git, or a copy without its history
            return ""
    files = [f for p in PUBLISHED for f in [ROOT / p, *(ROOT / p).rglob("*")] if f.is_file()]
    return {
        "commit": git("rev-parse", "--short=7", "HEAD") or "no commit",
        "changed": bool(git("status", "--porcelain", "--", *PUBLISHED)),
        "time": int(max(f.stat().st_mtime for f in files)),
    }


# ---------------------------------------------------------------- the relay
# Sailing together: what one browser in a room sends, the others get, with the sender's number in front.
# It keeps nothing and knows nothing about sailing. relay/worker.js is the same thing for the published site;
# src/sail/net.js is the other end. Text: "hi <you> <now ms> <host> <others,>" on joining, "in <id>", "out <id> <host>",
# "ping <x>" answered "pong <x> <now ms>", "to <id> <text>" passed on to that one alone, "turn" answered with the servers voices need
# (none: on one network browsers find each other), anything else passed on to all, as "<from> <text>". Binary: passed on behind one byte, <from>.

MOST, BIG, BURST, RATE, WAITING = 10, 16384, 120, 60, 400      # boats in a room; bytes in a message; messages at once, and a second; most waiting to go out
ROOM = re.compile(r"^/relay/([A-Za-z0-9]{4,16})$")
TO = re.compile(rb"to (\d{1,2}) ")
rooms, rooms_lock = {}, threading.Lock()


class Sailor:
    def __init__(self, sock):
        self.sock, self.id, self.since, self.out, self.lock = sock, 0, time.monotonic(), collections.deque(), threading.Lock()
        self.wake, self.woken = socket.socketpair()
        self.woken.setblocking(False)

    def post(self, op, data):
        """Queue a frame for this sailor; its own thread sends it."""
        with self.lock:
            self.out.append((op, data if isinstance(data, bytes) else data.encode()))
        try:
            self.wake.send(b"!")
        except OSError:
            pass


def host_of(room):
    return min(room, key=lambda s: s.since).id if room else 0


def frame(op, data):
    n = len(data)
    head = bytes([0x80 | op, n]) if n < 126 else bytes([0x80 | op, 126]) + struct.pack(">H", n) if n < 65536 else bytes([0x80 | op, 127]) + struct.pack(">Q", n)
    return head + data


def frames(buf):
    """Take the whole frames off the front of what has arrived: (opcode, payload), or None for one this relay will not take."""
    while len(buf) >= 2:
        fin, op, masked, n, at = buf[0] & 0x80, buf[0] & 0x0F, buf[1] & 0x80, buf[1] & 0x7F, 2
        if n == 126:
            if len(buf) < 4:
                return
            n, at = struct.unpack(">H", buf[2:4])[0], 4
        elif n == 127:
            if len(buf) < 10:
                return
            n, at = struct.unpack(">Q", buf[2:10])[0], 10
        if not fin or not masked or n > BIG:
            yield None
            return
        if len(buf) < at + 4 + n:
            return
        mask, data = buf[at:at + 4], bytearray(buf[at + 4:at + 4 + n])
        for i in range(n):
            data[i] ^= mask[i & 3]
        del buf[:at + 4 + n]
        yield op, bytes(data)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        room = ROOM.match(self.path.split("?")[0])
        if room and self.headers.get("Upgrade", "").lower() == "websocket":
            return self.relay(room.group(1))
        super().do_GET()

    def relay(self, name):
        key, origin = self.headers.get("Sec-WebSocket-Key"), self.headers.get("Origin", "")
        if not key or origin.split("://")[-1] != self.headers.get("Host"):      # only pages this server served
            return self.send_error(403)
        self.close_connection = True
        accept = base64.b64encode(hashlib.sha1((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
        sock = self.connection
        sock.sendall(f"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {accept}\r\n\r\n".encode())
        me = Sailor(sock)
        with rooms_lock:
            room = rooms.setdefault(name, [])
            if len(room) >= MOST:
                sock.sendall(frame(8, struct.pack(">H", 4001) + b"full"))
                me.wake.close()
                me.woken.close()
                return
            me.id = min(set(range(1, MOST + 1)) - {s.id for s in room})
            others = list(room)
            room.append(me)
            me.post(1, f"hi {me.id} {int(time.time() * 1000)} {host_of(room)} {','.join(str(s.id) for s in others)}")
        for s in others:
            s.post(1, f"in {me.id}")
        try:
            self.converse(me, room)
        except (OSError, ssl.SSLError):
            pass
        finally:
            with rooms_lock:
                room.remove(me)
                left = list(room)
                if not room and rooms.get(name) is room:
                    del rooms[name]
            for s in left:
                s.post(1, f"out {me.id} {host_of(left)}")
            me.wake.close()
            me.woken.close()

    def converse(self, me, room):
        sock, buf, allowance, last = me.sock, bytearray(), BURST, time.monotonic()
        while True:
            if not (getattr(sock, "pending", None) and sock.pending()):
                select.select([sock, me.woken], [], [], 30)
            try:
                me.woken.recv(4096)
            except OSError:
                pass
            with me.lock:
                going = list(me.out)
                me.out.clear()
            if len(going) > WAITING:                             # too slow to keep up
                return
            if going:
                sock.sendall(b"".join(frame(op, data) for op, data in going))
            if not ((getattr(sock, "pending", None) and sock.pending()) or select.select([sock], [], [], 0)[0]):
                continue
            got = sock.recv(65536)
            if not got:
                return
            buf += got
            for f in frames(buf):
                now = time.monotonic()
                allowance, last = min(BURST, allowance + (now - last) * RATE) - 1, now
                if f is None or allowance < 0:
                    sock.sendall(frame(8, struct.pack(">H", 4002) + b"too much"))
                    return
                op, data = f
                if op == 8:
                    sock.sendall(frame(8, data[:2]))
                    return
                if op == 9:
                    me.post(10, data)
                elif op == 1 and data.startswith(b"ping "):
                    me.post(1, b"pong " + data[5:] + b" " + str(int(time.time() * 1000)).encode())
                elif op == 1 and data == b"turn":
                    me.post(1, b'turn {"iceServers":[]}')
                elif op in (1, 2):
                    with rooms_lock:
                        others = [s for s in room if s is not me]
                    one = TO.match(data) if op == 1 else None
                    if one:
                        others, data = [s for s in others if s.id == int(one.group(1))], data[one.end():]
                    out = str(me.id).encode() + b" " + data if op == 1 else bytes([me.id]) + data
                    for s in others:
                        s.post(op, out)

    def send_head(self):
        # never serve dot-files (the certificate's private key lives in .cert/)
        if any(part.startswith(".") for part in self.path.split("?")[0].split("/") if part):
            self.send_error(404)
            return None
        path = self.path.split("?")[0]
        if path in ("/build.json", f"{CLUB}build.json"):
            return self.send_build()
        if path == CLUB.rstrip("/"):
            self.send_response(302)
            self.send_header("Location", CLUB)
            self.end_headers()
            return None
        if path.startswith(CLUB) and (FLEET / "fleet.json").exists():
            return self.send_club(path[len(CLUB):] or "index.html")
        return super().send_head()

    def send_club(self, name):
        """A file of the fleet's version of the site, made up as tools/club.py would for publishing."""
        fleet = club.read(FLEET)
        if name in club.PAGES:
            return self.send_text("text/html; charset=utf-8", club.page((ROOT / name).read_text(), fleet))
        if name == "registry.js":
            return self.send_text("text/javascript", club.registry(fleet, CLUB_START))
        if name == "visits.html":
            return self.send_text("text/html; charset=utf-8", (ROOT / name).read_text())
        if name.startswith("fleet/") and name[len("fleet/"):] in club.files(fleet):
            return self.send_text("text/javascript", (FLEET / name[len("fleet/"):]).read_text())
        self.send_error(404)
        return None

    def send_build(self):
        """What is being served, for the version the pages show: the commit, and when a file last changed."""
        return self.send_text("application/json", json.dumps(working_copy()))

    def send_text(self, kind, text):
        body = text.encode()
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        return io.BytesIO(body)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


def lan_address():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))  # no packets are sent; this just picks the outbound interface
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def ensure_certificate(ip):
    cert, key, stamp = CERT_DIR / "cert.pem", CERT_DIR / "key.pem", CERT_DIR / "address"
    if cert.exists() and key.exists() and stamp.exists() and stamp.read_text() == ip:
        return cert, key
    CERT_DIR.mkdir(exist_ok=True)
    subprocess.run(
        ["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "365",
         "-keyout", str(key), "-out", str(cert), "-subj", "/CN=Boat Walkthrough",
         "-addext", f"subjectAltName=IP:{ip},IP:127.0.0.1,DNS:localhost"],
        check=True, capture_output=True,
    )
    key.chmod(0o600)
    stamp.write_text(ip)
    return cert, key


def open_server(host, default_port, chosen_port):
    """Listen on chosen_port if one was given, else on the first free port from default_port up."""
    ports = [chosen_port] if chosen_port else range(default_port, default_port + 20)
    for port in ports:
        try:
            server = http.server.ThreadingHTTPServer((host, port), Handler)
        except OSError as e:
            if e.errno != errno.EADDRINUSE:
                raise
            continue
        if port != ports[0]:
            print(f"Port {ports[0]} is already in use (maybe by another copy of this server), so using {port}.", flush=True)
        return server, port
    if chosen_port:
        raise SystemExit(f"Port {chosen_port} is already in use. Leave out --port to pick a free one.")
    raise SystemExit(f"Ports {ports[0]}-{ports[-1]} are all in use. Choose another with --port.")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--https", action="store_true", help="serve over https on the local network (for headsets)")
    ap.add_argument("--port", type=int, help="port (default 8790, or 8443 with --https)")
    args = ap.parse_args()

    if args.https:
        ip = lan_address()
        cert, key = ensure_certificate(ip)
        server, port = open_server("0.0.0.0", 8443, args.port)
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain(cert, key)
        server.socket = ctx.wrap_socket(server.socket, server_side=True)
        print(f"On the headset, open:  https://{ip}:{port}/", flush=True)
        print("(accept the certificate warning, then press Enter VR)", flush=True)
    else:
        server, port = open_server("127.0.0.1", 8790, args.port)
        print(f"Open http://localhost:{port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
