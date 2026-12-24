#!/usr/bin/env python3
"""Does the TURN server for voice work? TURN_SECRET=... python3 relay/turn/check.py [host]

Asks for a place on it as a browser would, by UDP 3478 and by TLS on 443, sends a word from one to the other
through it, and tries to reach a private address, which it must refuse. Run it from outside the house.
--udp, --tls: other ports. --ca: a certificate authority to trust besides the usual ones.
"""
import argparse
import base64
import hashlib
import hmac
import os
import socket
import ssl
import struct
import sys
import time

MAGIC = 0x2112A442
bad = 0


def ok(what, passed, more=""):
    global bad
    print(f"{'ok  ' if passed else 'FAIL'} {what}{': ' + more if more else ''}")
    bad += not passed


def attr(kind, value):
    return struct.pack(">HH", kind, len(value)) + value + b"\0" * (-len(value) % 4)


def address(ip, port):
    return struct.pack(">BBHI", 0, 1, port ^ (MAGIC >> 16), struct.unpack(">I", socket.inet_aton(ip))[0] ^ MAGIC)


def plain(value):
    _, _, port, ip = struct.unpack(">BBHI", value[:8])
    return socket.inet_ntoa(struct.pack(">I", ip ^ MAGIC)), port ^ (MAGIC >> 16)


class Place:
    """One allocation on the server, over a connected socket."""

    def __init__(self, sock, secret):
        self.sock, self.stream, self.buf, self.auth = sock, sock.type == socket.SOCK_STREAM, b"", None
        self.name = f"{int(time.time()) + 600}:check"
        self.word = base64.b64encode(hmac.new(secret.encode(), self.name.encode(), hashlib.sha1).digest()).decode()
        want = attr(0x0019, bytes([17, 0, 0, 0]))                    # UDP out of the far side
        kind, got = self.ask(0x003, want)
        if kind == 0x113 and 0x0014 in got:                          # as it should: told the realm and a nonce, ask again with a name
            self.realm, self.nonce = got[0x0014], got[0x0015]
            self.auth = hashlib.md5(f"{self.name}:{self.realm.decode()}:{self.word}".encode()).digest()
            kind, got = self.ask(0x003, want)
        if kind != 0x103:
            raise OSError(f"refused: {self.why(got)}")
        self.at = plain(got[0x0016])

    @staticmethod
    def why(got):
        e = got.get(0x0009, b"\0\0\0\0")
        return f"{e[2] * 100 + e[3]} {e[4:].decode(errors='replace')}"

    def send(self, kind, body, sign=True):
        ident = os.urandom(12)
        if self.auth and sign:
            body += attr(0x0006, self.name.encode()) + attr(0x0014, self.realm) + attr(0x0015, self.nonce)
            head = struct.pack(">HHI", kind, len(body) + 24, MAGIC) + ident
            body += attr(0x0008, hmac.new(self.auth, head + body, hashlib.sha1).digest())
        self.sock.sendall(struct.pack(">HHI", kind, len(body), MAGIC) + ident + body)
        return ident

    def read(self):
        while not (len(self.buf) >= 20 and len(self.buf) >= 20 + struct.unpack(">H", self.buf[2:4])[0]):
            more = self.sock.recv(4096)
            if not more:
                raise OSError("it hung up")
            self.buf += more
        kind, n, _ = struct.unpack(">HHI", self.buf[:8])
        ident, body, self.buf = self.buf[8:20], self.buf[20:20 + n], self.buf[20 + n:]
        got = {}
        while len(body) >= 4:
            k, n = struct.unpack(">HH", body[:4])
            got.setdefault(k, body[4:4 + n])
            body = body[4 + n + (-n % 4):]
        return kind, ident, got

    def ask(self, kind, body):
        for _ in range(1 if self.stream else 3):                     # UDP may lose one
            ident = self.send(kind, body)
            try:
                while True:
                    k, who, got = self.read()
                    if who == ident:
                        return k, got
            except TimeoutError:
                continue
        raise OSError("no answer")

    def let(self, ip):
        """Leave to hear from and talk to an address."""
        return self.ask(0x008, attr(0x0012, address(ip, 9)))


ask = argparse.ArgumentParser()
ask.add_argument("host", nargs="?", default="turn.ageddon.com")
ask.add_argument("--udp", type=int, default=3478)
ask.add_argument("--tls", type=int, default=443)
ask.add_argument("--ca")
ask = ask.parse_args()
secret = os.environ.get("TURN_SECRET") or sys.exit("Set TURN_SECRET to the secret the relay and coturn share.")


def by_udp():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    s.settimeout(3)
    s.connect((ask.host, ask.udp))
    return s


def by_tls():
    trust = ssl.create_default_context()
    if ask.ca:
        trust.load_verify_locations(ask.ca)
    return trust.wrap_socket(socket.create_connection((ask.host, ask.tls), timeout=5), server_hostname=ask.host)


places = {}
for what, way in ((f"UDP {ask.udp}", by_udp), (f"TLS {ask.tls}", by_tls)):
    try:
        places[what] = Place(way(), secret)
        ok(f"a place by {what}", True, "seen by others at {}:{}".format(*places[what].at))
    except OSError as e:
        ok(f"a place by {what}", False, str(e))
if places:
    a, b = list(places.values())[0], list(places.values())[-1]
    if a is b:
        a = Place(by_udp() if "UDP" in list(places)[0] else by_tls(), secret)
    try:
        a.let(b.at[0]), b.let(a.at[0])
        a.send(0x016, attr(0x0012, address(*b.at)) + attr(0x0013, b"ahoy"), sign=False)
        kind, _, got = b.read()
        ok("a word from one to the other", kind == 0x017 and got.get(0x0013) == b"ahoy")
    except OSError as e:
        ok("a word from one to the other", False, str(e))
    for ip in ("10.43.0.1", "192.168.1.1", "127.0.0.1"):
        kind, got = b.let(ip)
        ok(f"it will not reach {ip}", kind == 0x118, Place.why(got) if kind == 0x118 else "it would")
print(f"{bad} FAILED" if bad else "all ok")
sys.exit(1 if bad else 0)
