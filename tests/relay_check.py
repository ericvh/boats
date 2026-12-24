#!/usr/bin/env python3
"""The relay in serve.py, spoken to as a browser would: python3 tests/relay_check.py

Starts serve.py on a spare port, joins three sailors to a room over real WebSockets and
checks what each is told. tests/net.check.js checks the other end, and relay/worker.js.
"""
import base64
import os
import socket
import struct
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PORT = 8797
bad = 0


def ok(what, passed, more=""):
    global bad
    print(f"{'ok  ' if passed else 'FAIL'} {what}{': ' + more if more else ''}")
    bad += not passed


class Sailor:
    def __init__(self, room, origin=f"http://127.0.0.1:{PORT}"):
        self.s = socket.create_connection(("127.0.0.1", PORT), timeout=3)
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall(f"GET /relay/{room} HTTP/1.1\r\nHost: 127.0.0.1:{PORT}\r\nOrigin: {origin}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n".encode())
        self.buf = b""
        while b"\r\n\r\n" not in self.buf:
            got = self.s.recv(4096)
            if not got:
                break
            self.buf += got
        self.status, _, self.buf = self.buf.partition(b"\r\n\r\n")

    def send(self, data):
        op, data = (1, data.encode()) if isinstance(data, str) else (2, data)
        mask, n = os.urandom(4), len(data)
        head = bytes([0x80 | op, 0x80 | n]) if n < 126 else bytes([0x80 | op, 0x80 | 126]) + struct.pack(">H", n)
        self.s.sendall(head + mask + bytes(b ^ mask[i & 3] for i, b in enumerate(data)))

    def read(self, wait=2.0):
        """The next message: text, bytes, ('closed', code), or None if nothing comes."""
        self.s.settimeout(wait)
        try:
            while True:
                if len(self.buf) >= 2:
                    n, at = self.buf[1] & 0x7F, 2
                    if n == 126 and len(self.buf) >= 4:
                        n, at = struct.unpack(">H", self.buf[2:4])[0], 4
                    if n < 126 or at == 4:
                        if len(self.buf) >= at + n:
                            op, data, self.buf = self.buf[0] & 0x0F, self.buf[at:at + n], self.buf[at + n:]
                            return data.decode() if op == 1 else ("closed", struct.unpack(">H", data[:2])[0]) if op == 8 else data
                got = self.s.recv(65536)
                if not got:
                    return ("closed", 0)
                self.buf += got
        except (socket.timeout, TimeoutError):
            return None


server = subprocess.Popen([sys.executable, str(ROOT / "serve.py"), "--port", str(PORT)], stdout=subprocess.PIPE, text=True)
try:
    server.stdout.readline()
    a = Sailor("abcd2345")
    hi = (a.read() or "").split(" ")
    ok("the first in is told so", a.status.startswith(b"HTTP/1.1 101") and hi[:2] == ["hi", "1"] and hi[3] == "1" and abs(int(hi[2]) - time.time() * 1000) < 2000, " ".join(hi))
    b = Sailor("abcd2345")
    hi_b = b.read()                     # she is in the room once she is greeted, not when the line opens: so one at a time
    c = Sailor("abcd2345")
    ok("the others are named", (hi_b or "").split(" ")[3:] == ["1", "1"] and (c.read() or "").split(" ")[3:] == ["1", "1,2"] and a.read() == "in 2" and a.read() == "in 3" and b.read() == "in 3")
    a.send("ping 12345")
    pong = (a.read() or "").split(" ")
    ok("the time, on asking", pong[:2] == ["pong", "12345"] and abs(int(pong[2]) - time.time() * 1000) < 2000 and b.read(0.2) is None)
    b.send('{"k":"me","name":"Bea"}')
    ok("text is passed on, with who said it", a.read() == '2 {"k":"me","name":"Bea"}' and c.read() == '2 {"k":"me","name":"Bea"}' and b.read(0.2) is None)
    b.send('to 3 {"k":"rtc"}')
    ok("a word to one goes to nobody else", c.read() == '2 {"k":"rtc"}' and a.read(0.2) is None)
    a.send("turn")
    ok("the servers for voice, on asking", a.read() == 'turn {"iceServers":[]}' and b.read(0.2) is None)
    pose = bytes(range(224))
    c.send(pose)
    ok("so is a pose", a.read() == bytes([3]) + pose and b.read() == bytes([3]) + pose)
    t0 = time.time()
    for i in range(50):
        a.send(pose)
    got = [b.read() for _ in range(50)]
    ok("fifty poses, promptly and in order", all(g == bytes([1]) + pose for g in got) and time.time() - t0 < 1, f"{(time.time() - t0) * 1000:.0f} ms")
    for _ in range(50):
        c.read()
    other = Sailor("wxyz6789")
    ok("another room hears nothing", (other.read() or "").startswith("hi 1 ") and other.read(0.3) is None)
    a.s.close()
    ok("the host goes, and the next is host", b.read() == "out 1 2" and c.read() == "out 1 2")
    d = Sailor("abcd2345")
    ok("a number is used again", (d.read() or "").split(" ")[1::2] == ["1", "2"])
    ok("only this server's own pages", Sailor("abcd2345", "https://evil.example").status.startswith(b"HTTP/1.0 403"))
    crowd, greeted = [], []
    for _ in range(11):
        crowd.append(Sailor("full2345"))
        greeted.append(crowd[-1].read())
    ok("ten is the most", all(str(g).startswith("hi ") for g in greeted[:10]) and greeted[10] == ("closed", 4001))
    c.send("x" * 20000)
    ok("too big a message ends it", c.read() == "in 1" and c.read() == ("closed", 4002) and b.read() == "in 1" and b.read() == "out 3 2")
    http = socket.create_connection(("127.0.0.1", PORT), timeout=3)
    http.sendall(b"GET /sail.html HTTP/1.0\r\n\r\n")
    ok("and it still serves the pages", http.recv(64).startswith(b"HTTP/1.0 200"))
finally:
    server.terminate()
print(f"{bad} FAILED" if bad else "all ok")
sys.exit(1 if bad else 0)
