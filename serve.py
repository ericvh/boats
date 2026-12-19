#!/usr/bin/env python3
"""Serve the boat walkthrough.

  python3 serve.py            desktop preview at http://localhost:8790
  python3 serve.py --https    also reachable from a headset on the same Wi-Fi,
                              at https://<this-mac's-address>:8443

Headset browsers only allow VR on secure (https) pages, so --https creates a
self-signed certificate the first time it runs. The headset will warn that the
certificate is not trusted; choose to visit the site anyway.

If the usual port is busy, the next free one is used; open the address it prints.
"""
import argparse
import errno
import http.server
import io
import json
import socket
import ssl
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CERT_DIR = ROOT / ".cert"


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


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        # never serve dot-files (the certificate's private key lives in .cert/)
        if any(part.startswith(".") for part in self.path.split("?")[0].split("/") if part):
            self.send_error(404)
            return None
        if self.path.split("?")[0] == "/build.json":
            return self.send_build()
        return super().send_head()

    def send_build(self):
        """What is being served, for the version the pages show: the commit, and when a file last changed."""
        body = json.dumps(working_copy()).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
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
