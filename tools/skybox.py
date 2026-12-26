#!/usr/bin/env python3
"""Paint the simulator's skyboxes (src/sail/skybox.js): python3 tools/skybox.py [name ...]. Needs numpy and Pillow.

Each picture is the upper half of an equirectangular panorama: north at its middle, east to the right of it, the
bottom row exactly at the waterline and the top row straight up. The land is a made-up height map seen from the
water, lit by a sun whose place skybox.js repeats, in the colours sky.js has for a sun that high. The sun's own disc
is left out: the simulator draws it.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

W, H, OUT = 6144, 1536, Path(__file__).resolve().parent.parent / "src/sail/skybox"
F = np.float32


def smooth(a, b, x):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def noise(x, y, seed):
    """Smooth noise, about -1 to 1, one bump a unit."""
    n = 256
    g = np.random.default_rng(seed).uniform(-1, 1, n * n).astype(F)
    i, j = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    s, t = (x - i).astype(F), (y - j).astype(F)
    s, t = s * s * (3 - 2 * s), t * t * (3 - 2 * t)
    a, b, c, d = i & 255, (i + 1) & 255, (j & 255) * n, ((j + 1) & 255) * n
    top, low = g[c + a], g[d + a]
    top = top + (g[c + b] - top) * s
    return top + (low + (g[d + b] - low) * s - top) * t


def fbm(x, y, octaves, seed, gain=0.5, ridged=False):
    out, amp, tot = 0, 1.0, 0
    for o in range(octaves):
        c, s = np.cos(o * 1.1), np.sin(o * 1.1)
        k = 2.03 ** o
        v = noise((x * c - y * s) * k + o * 17.3, (x * s + y * c) * k + o * 9.1, seed + o)
        out = out + amp * ((1 - np.abs(v) * 2) if ridged else v)
        tot += amp
        amp *= gain
    return out / tot


SCENES = {
    # A lake in low wooded hills, a fair afternoon.
    "hills": dict(sun=(222, 38), horizon=(0.503, 0.651, 0.761), zenith=(0.106, 0.325, 0.668), glow=(0.025, 0.021, 0.013), light=(1, 0.89, 0.735), power=0.95, ambient=0.36, haze=19000, seed=11, cover=0.5),
    # A fjord between mountains, the sun low over its mouth.
    "fjord": dict(sun=(262, 7), horizon=(0.505, 0.47, 0.47), zenith=(0.072, 0.21, 0.475), glow=(0.62, 0.32, 0.12), light=(1, 0.66, 0.38), power=0.62, ambient=0.25, haze=30000, seed=41, cover=0.36),
    # The Amalfi coast from the sea, after its likeness and not from a survey: limestone mountains to the north, villages stacked in the ravines, open sea to the south.
    "amalfi": dict(sun=(228, 33), horizon=(0.53, 0.655, 0.745), zenith=(0.104, 0.322, 0.665), glow=(0.028, 0.023, 0.014), light=(1, 0.885, 0.725), power=0.98, ambient=0.34, haze=24000, seed=23, cover=0.40, near=560, rings=2100),
}
# Villages of the Amalfi picture: east of the boat, how wide, how high up the slope they climb (metres), and where the church stands (or None)
TOWNS = [(-1500, 300, 150, None), (-330, 330, 190, (-300, 38)), (900, 210, 120, (880, 30)), (2300, 330, 170, None)]


def coast(x, y):
    """The Amalfi picture's bare land: height, and how far in from the shore."""
    shore = 900 + 170 * fbm(x / 1100, 0 * x + 3.3, 4, 81) - 330 * np.exp(-((x + 2500) / 520) ** 2) - 260 * np.exp(-((x - 1560) / 260) ** 2) + 0.05 * np.abs(x)
    dell = sum(np.exp(-((x - (e + 0.12 * (y - shore))) / (w * 0.62)) ** 2) for e, w, _, _ in TOWNS)      # the ravines the villages lie in
    shore = shore + 95 * np.minimum(dell, 1)
    inland = y - shore
    cliff = 38 + 72 * (0.5 + 0.5 * fbm(x / 260, y / 420, 4, 83))
    face = smooth(0, 55, inland + 16 * noise(x / 23, y / 40, 84)) * cliff
    ridge = fbm(x / 1900 + 4, y / 1900, 8, 85, 0.5, True)
    high = smooth(-150, 2300, inland) * (430 + 900 * np.clip(ridge + 0.3, 0, 2)) + 0.16 * np.clip(inland, 0, 1500)
    crag = 26 * fbm(x / 90, y / 90, 4, 87, 0.55, True) * smooth(30, 200, inland)
    bare = (face + high + crag) * (1 - 0.80 * np.minimum(dell, 1) * (1 - smooth(120, 900, inland))) + np.minimum(dell, 1) * np.clip(inland, 0, 420) * 0.36
    return np.where(inland < 0, -5, np.maximum(0, bare) + np.minimum(inland * 0.2, 2.5)), inland


def houses(x, y):
    """The buildings of the villages: where there is one, the height of its roof, a number 0 to 1 of its own, whether it is the church's dome, and whether another part of the church."""
    wide, deep = 10.5, 9.0
    j = np.floor(y / deep)
    off = (j % 2) * wide * 0.5
    i = np.floor((x + off) / wide)
    cx, cy = (i + 0.5) * wide - off, (j + 0.5) * deep
    own = np.abs(np.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1
    two = np.abs(np.sin(i * 269.5 + j * 183.3) * 43758.5453) % 1
    base, inland = coast(cx.astype(F), cy.astype(F))
    thick = 0
    for e, w, up, _ in TOWNS:
        thick = np.maximum(thick, np.exp(-((cx - e - 0.12 * inland) / w) ** 4) * (1 - smooth(0.5 * up, 1.15 * up, base)))
    some = 0.02 * (base < 330) * (base > 40)            # and a villa here and there
    here = (own < np.maximum(thick * 0.86, some)) & (inland > 16)
    gap = (np.abs(x - cx) < wide * (0.36 + 0.13 * two)) & (np.abs(y - cy) < deep * 0.44)
    roof = np.where(here & gap, base + 5.5 + 3.1 * np.floor(two * 3.0), -9)
    dome, tall = np.zeros(x.shape, bool), np.zeros(x.shape, bool)
    for e, _, _, church in TOWNS:
        if church:
            px = np.float32(church[0])
            line = np.arange(700, 1500, 4, dtype=F)
            py = line[np.argmax(coast(np.full_like(line, px), line)[1] > 75)]
            floor = float(coast(np.array([px]), np.array([py], F))[0][0])
            d = np.hypot(x - px, y - py)
            nave = (np.abs(x - px) < 13) & (np.abs(y - py) < 15)
            tower = (np.abs(x - px - 23) < 3.6) & (np.abs(y - py) < 3.6)
            roof = np.where(d < 34, -9, roof)
            roof = np.where(nave, floor + 15, roof)
            cap = d < 9.5
            roof = np.where(cap, floor + 19 + np.sqrt(np.maximum(0, 90.3 - d * d)) * 1.15, roof)
            roof = np.where(tower, floor + 33, roof)
            dome |= cap
            tall |= nave | tower
    return roof, own, two, dome, tall


def ground(name, x, y, r, az):
    """Height of the land in metres; x east, y north, r from the boat, az the bearing."""
    d = lambda b: (az - b + 180) % 360 - 180          # noqa: E731, bearings from b
    if name == "hills":
        shore = 1500 + 420 * noise(np.sin(np.radians(az)) * 3 + 5, np.cos(np.radians(az)) * 3 + 5, 3) + 2600 * np.exp(-(d(20) / 24) ** 2) + 1700 * np.exp(-(d(205) / 20) ** 2)
        inland = r - shore
        h = smooth(0, 1700, inland) * (120 + 230 * fbm(x / 1700, y / 1700, 4, 5)) + smooth(2500, 9000, inland) * (260 + 520 * fbm(x / 4200, y / 4200, 4, 9))
        h = h + 7 * fbm(x / 160, y / 160, 3, 21) * smooth(0, 200, inland)
        wood = smooth(-0.35, 0.05, fbm(x / 420, y / 420, 3, 31) + 0.1) * smooth(12, 60, inland)
        crowns = (0.5 + 0.5 * noise(x / 8, y / 8, 51)) * (0.75 + 0.5 * noise(x / 27, y / 27, 52))
        tree = wood * (4 + 9 * crowns)
        return np.where(inland < 0, -5, np.maximum(0, h) + np.minimum(inland * 0.12, 3)) + tree, wood, crowns
    if name == "amalfi":
        h, inland = coast(x, y)
        far = smooth(15000, 19000, r) * (np.exp(-(d(247) / 5.5) ** 2) * (330 + 260 * fbm(x / 1800, y / 1800, 4, 91)) * (1 - smooth(20000, 23000, r)) + np.exp(-(d(118) / 17) ** 2) * (620 + 700 * fbm(x / 5200, y / 5200, 5, 92)))      # an island to the west, the far side of the gulf to the east
        h = np.maximum(h, np.where(far > 25, far, -5))
        wood = smooth(-0.15, 0.2, fbm(x / 210, y / 210, 4, 93) + 0.12) * smooth(45, 95, inland) * (1 - 0.6 * smooth(600, 1000, h))
        crowns = (0.5 + 0.5 * noise(x / 6, y / 6, 51)) * (0.75 + 0.5 * noise(x / 21, y / 21, 52))
        roof = houses(x, y)[0]
        wood = np.where(roof > -9, 0, wood)
        return np.maximum(h + wood * (2 + 6 * crowns), roof), wood, crowns
    gap = np.maximum(np.exp(-(d(264) / 15) ** 2), 0.8 * np.exp(-(d(72) / 13) ** 2))
    shore = 2300 + 500 * noise(np.sin(np.radians(az)) * 4 + 5, np.cos(np.radians(az)) * 4 + 5, 3) + 9500 * gap
    inland = r - shore
    ridge = fbm(x / 5200, y / 5200, 8, 61, 0.48, True)
    h = smooth(-200, 5200, inland) * (520 + 1500 * np.clip(ridge + 0.32, 0, 2)) + smooth(0, 900, inland) * 90 * (1 + fbm(x / 700, y / 700, 4, 64))
    wood = (1 - smooth(260, 520, h + 130 * fbm(x / 500, y / 500, 3, 66))) * smooth(15, 90, inland)
    crowns = (0.5 + 0.5 * noise(x / 9, y / 9, 51)) * (0.75 + 0.5 * noise(x / 30, y / 30, 52))
    return np.where(inland < 0, -5, np.maximum(0, h) + np.minimum(inland * 0.15, 4)) + wood * (4 + 11 * crowns), wood, crowns


def paint(name):
    S = SCENES[name]
    col = lambda k: np.array(S[k], F)                 # noqa: E731
    az = ((np.arange(W) + 0.5) / W * 360 - 180).astype(F)
    el = ((H - np.arange(H) - 0.5) / H * np.pi / 2).astype(F)
    saz, sel = np.radians(S["sun"])
    sun = np.array([np.sin(saz) * np.cos(sel), np.cos(saz) * np.cos(sel), np.sin(sel)], F)        # east, north, up

    # the sky, as skyBase in sky.js
    A, E = np.radians(az)[None, :], el[:, None]
    dx, dy, dz = np.sin(A) * np.cos(E), np.cos(A) * np.cos(E), np.sin(E) + 0 * A

    def sky(dz, along):
        return (col("horizon") + (col("zenith") - col("horizon")) * (np.maximum(dz, 0) ** 0.45)[..., None]
                + col("glow") * ((np.maximum(along, 0) ** 2.5 * 0.75 + 0.08) * np.exp(-np.maximum(dz, 0) * 6))[..., None])
    along = np.cos(A - saz) + 0 * E
    img = sky(dz, along)

    # clouds on a level sheet, thicker away from the sun's side of each
    px, py = dx / (dz + 0.09), dy / (dz + 0.09)
    low = name == "fjord"
    sx, sy = (0.55, 1.5) if low else (1.25, 1.25)
    c, s = np.cos(saz), np.sin(saz)
    qx, qy = (px * c - py * s) * sx, (px * s + py * c) * sy

    def thick(ox, oy):
        big = fbm(qx + ox + 3, qy + oy + 8, 2, S["seed"])
        return big * 0.75 + fbm((qx + ox) * 2.6, (qy + oy) * 2.6, 6, S["seed"] + 7, 0.55) * 0.8
    base = thick(0, 0)
    t = 0.62 - S["cover"]
    k = smooth(t, t + (0.55 if low else 0.3), base) * smooth(0.015, 0.12, dz)
    step = (0, 0.11) if low else (0, 0.09)
    shade = np.clip(0.42 + (thick(*step) - base) * 1.15 + (base - t) * (0.45 if low else 0.6), 0, 1)
    litc = col("light") * (0.62 if low else 0.92) + col("horizon") * (0.3 if low else 0.32) + col("glow") * 0.25
    shd = col("horizon") * 0.62 + col("zenith") * 0.2
    cloud = litc + (shd - litc) * shade[..., None]
    cosun = np.clip(dx * sun[0] + dy * sun[1] + dz * sun[2], 0, 1)
    cloud = cloud + col("light") * (cosun ** 14 * (1 - k) * 0.5)[..., None]
    k = k * smooth(0.0, 0.035, 1 - cosun)            # none in front of the sun, whose disc the simulator draws
    img += (cloud - img) * (k * 0.95)[..., None]

    # the land: heights on rings round the boat, the nearest that reaches up to each pixel's line of sight is seen
    r = np.geomspace(S.get("near", 1000), 34000, S.get("rings", 1500)).astype(F)
    a = np.radians(az)
    rr, aa = r[:, None], a[None, :]
    x, y = rr * np.sin(aa), rr * np.cos(aa)
    h, wood, crowns = ground(name, x, y, rr + 0 * aa, az[None, :] + 0 * rr)
    h = h.astype(F)
    slope = h / rr
    reach = np.maximum.accumulate(slope, axis=0)
    dry = np.maximum(h, 0)
    hr = np.gradient(dry, axis=0) / np.gradient(r)[:, None]
    ha = (np.roll(dry, -1, 1) - np.roll(dry, 1, 1)) / (2 * rr * (2 * np.pi / W))
    top = int(np.ceil(np.arctan(slope.max()) / (np.pi / 2) * H)) + 1
    rows = np.arange(H - top, H)
    tan = np.tan(el[rows])
    hit = np.stack([np.searchsorted(reach[:, i], tan) for i in range(W)], 1)
    seen = hit < len(r)
    hit = np.minimum(hit, len(r) - 1)
    ii = np.broadcast_to(np.arange(W), hit.shape)
    R, h0, hr, ha, wood, crowns = r[hit], h[hit, ii], hr[hit, ii], ha[hit, ii], wood[hit, ii], crowns[hit, ii]
    X, Y = x[hit, ii], y[hit, ii]
    if name == "amalfi":
        ha = np.clip(ha, -1.3, 1.3)                   # the shoreline goes from ring to ring in steps: no side walls there
    sa, ca = np.sin(a)[None, :], np.cos(a)[None, :]
    n = np.stack([-(hr * sa + ha * ca), -(hr * ca - ha * sa), np.ones_like(hr)], -1)
    steep = np.hypot(hr, ha)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    low, town = h0, None                              # the height of what is seen: on a wall, less than its top
    if name == "amalfi":
        roof, own, two, dome, tall = houses(X, Y)
        low = np.minimum(tan[:, None] * R, h0)
        town = roof > -9
        town = town & (h0 - low < np.where(dome, 60, np.where(R > 0, 6.5 + 3.1 * np.floor(two * 3), 0)) + np.where(tall, 40, 0))        # below its foot, the rock it stands on
        foot = (roof > -9) & ~town
        wall = town & ~dome & (low < h0 - 0.5)
        ball = town & dome & (low > h0 - 12)
        n = np.where((wall | foot)[..., None], np.stack([0 * R - 0.12, 0 * R - 0.99, 0 * R + 0.05], -1), np.where((town & ~dome)[..., None], np.array([0, 0, 1], F), n))
    face = np.clip(n @ sun, 0, 1)
    # shadows: is anything between here and the sun?
    clear = np.ones_like(R)
    lr0, lr1 = np.log(r[0]), np.log(r[-1])
    for q in np.geomspace(25 if town is None else 7, 9000, 26 if town is None else 32):
        X2, Y2 = X + sun[0] / np.cos(sel) * q, Y + sun[1] / np.cos(sel) * q
        R2 = np.hypot(X2, Y2)
        j = np.clip(((np.log(np.maximum(R2, 1)) - lr0) / (lr1 - lr0) * (len(r) - 1)).astype(int), 0, len(r) - 1)
        i2 = ((np.degrees(np.arctan2(X2, Y2)) + 180) / 360 * W).astype(int) % W
        over = h[j, i2] - (low + 3 + q * np.tan(sel))
        clear = np.minimum(clear, np.where(R2 < r[0], 1, 1 - smooth(0, 4 + q * 0.03, over)))

    tone = fbm(X / 300, Y / 300, 4, 71)[..., None]
    fine = noise(X / 14, Y / 14, 73)[..., None]
    if name == "amalfi":
        fine = noise(X / 8 + Y / 11, low / 6.5, 73)[..., None]
        rock = np.array([0.50, 0.455, 0.385], F) * (1 + 0.22 * fbm(X / 13 + Y / 17, low / 9, 4, 74, 0.6)[..., None]) * (1 + 0.30 * tone + 0.22 * fine + 0.25 * noise(X / 4 + Y / 7, low / 11, 75)[..., None])
        rock = rock * (1 - np.array([0.05, 0.16, 0.30], F) * smooth(0.1, 0.5, fbm(X / 40, low / 60, 3, 76))[..., None])      # rust in the limestone
        scrub = np.array([0.155, 0.165, 0.075], F) * (1 + 0.3 * tone + 0.25 * fine)
        trees = (np.array([0.07, 0.095, 0.04], F) + np.array([0.045, 0.035, 0.005], F) * np.clip(tone + 0.3, 0, 1)) * (0.45 + 1.0 * crowns[..., None])
        alb = scrub + (rock - scrub) * smooth(0.75, 1.25, steep + 0.5 * tone[..., 0])[..., None]
        alb = alb + (rock - alb) * (1 - smooth(14, 34, low + 14 * tone[..., 0]))[..., None]
        near = sum(np.exp(-((X - e) / (w * 2.1)) ** 2) for e, w, _, _ in TOWNS) * smooth(35, 60, low) * (1 - smooth(230, 330, low))
        step = (low / 6.5 + 0.25 * noise(X / 60, Y / 60, 77)) % 1
        lemon = np.where((step < 0.36)[..., None], np.array([0.40, 0.36, 0.28], F), np.array([0.115, 0.165, 0.05], F) * (0.75 + 0.5 * crowns[..., None]))
        terrace = np.clip(near * smooth(-0.1, 0.12, fbm(X / 150, Y / 150, 3, 78) + 0.05), 0, 1)
        alb = alb + (trees - alb) * wood[..., None]
        alb = alb + (lemon - alb) * (terrace * (R < 6000))[..., None]
        road = (np.abs(low - 62 - 9 * fbm(X / 500, Y / 500, 2, 79)) < 1.5) & (R < 5000)
        alb = np.where(road[..., None], np.array([0.52, 0.48, 0.40], F), alb)
        paints = np.array([[0.80, 0.76, 0.68], [0.82, 0.79, 0.74], [0.80, 0.62, 0.36], [0.78, 0.50, 0.36], [0.80, 0.70, 0.46], [0.72, 0.40, 0.29], [0.80, 0.63, 0.55], [0.84, 0.80, 0.72]], F)
        wash = paints[(own * 997).astype(int) % len(paints)]
        across, up_ = (X + own * 7) / 3.1 % 1, (h0 - low) / 3.1 % 1
        pane = wall & (np.abs(across - 0.5) < 0.16) & (np.abs(up_ - 0.52) < 0.27)
        wash = np.where(pane[..., None], wash * 0.38, wash)
        tiles = np.where((two < 0.55)[..., None], np.array([0.46, 0.25, 0.15], F), np.array([0.62, 0.58, 0.52], F))
        alb = np.where(town[..., None], np.where(wall[..., None], wash, tiles), alb)
        check = ((np.floor(low / 1.6) + np.floor((X + Y) / 1.9)) % 2)[..., None]
        alb = np.where(ball[..., None], np.where(check > 0, np.array([0.62, 0.52, 0.12], F), np.array([0.10, 0.27, 0.17], F)), alb)
        beach = np.where(town, 0, 0.8 * (1 - smooth(1.0, 3.5, low)))
    elif name == "hills":
        grass = np.array([0.30, 0.27, 0.13], F) * (1 + 0.25 * tone + 0.12 * fine)
        rock = np.array([0.42, 0.38, 0.30], F) * (1 + 0.25 * fine)
        trees = (np.array([0.075, 0.105, 0.04], F) + np.array([0.05, 0.03, 0.0], F) * np.clip(tone + 0.3, 0, 1)) * (0.45 + 1.0 * crowns[..., None])
        alb = grass + (rock - grass) * smooth(0.45, 0.8, steep)[..., None]
        beach = 1 - smooth(1.5, 4.5, h0)
        alb = alb + (trees - alb) * wood[..., None]
    else:
        grass = np.array([0.12, 0.13, 0.06], F) * (1 + 0.3 * tone)
        rock = np.array([0.20, 0.19, 0.185], F) * (1 + 0.45 * tone + 0.2 * fine)
        trees = np.array([0.035, 0.055, 0.03], F) * (0.5 + 1.1 * crowns[..., None])
        alb = grass + (rock - grass) * smooth(500, 800, h0 + steep * 160 + 120 * tone[..., 0])[..., None]
        alb = alb + (trees - alb) * wood[..., None]
        snow = smooth(900, 1250, h0 + 260 * tone[..., 0] - 330 * (steep - 0.7))[..., None]
        alb = alb + (np.array([0.8, 0.83, 0.88], F) - alb) * snow
        beach = 1 - smooth(1.5, 5, h0)
    alb = alb + (np.array([0.36, 0.33, 0.27], F) - alb) * beach[..., None]
    up = (0.55 + 0.45 * n[..., 2])[..., None]
    amb = (col("horizon") * 0.6 + col("zenith") * 0.4) / 0.6 * S["ambient"]
    soft = wood * 0.45                                # crowns catch the sun whichever way the slope faces
    direct = (face * (1 - soft) + soft * (0.35 + 0.65 * sun[2]) * (0.5 + 0.8 * crowns)) * clear
    land = alb * (col("light") * (S["power"] * 1.25 * direct)[..., None] + amb * up)
    air = sky(np.full_like(R, 0.02), np.broadcast_to(np.cos(a - saz)[None, :], R.shape)) * 0.92
    k = 1 - np.exp(-(R / S["haze"]) ** 1.15 * np.exp(-h0 / 2200))
    land = land + (air - land) * k[..., None]
    # soften the skyline by one pixel
    edge = seen.astype(F)
    edge = (edge * 2 + np.roll(edge, 1, 1) + np.roll(edge, -1, 1)) / 4 * edge
    img[rows] += (land - img[rows]) * edge[..., None]

    img = np.clip(img, 0, 1)
    out = np.where(img <= 0.0031308, img * 12.92, 1.055 * img ** (1 / 2.4) - 0.055) * 255
    out += np.random.default_rng(1).uniform(-0.5, 0.5, out.shape)
    OUT.mkdir(exist_ok=True)
    Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(OUT / f"{name}.jpg", quality=88)


for name in sys.argv[1:] or SCENES:
    paint(name)
