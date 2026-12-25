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
}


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
    r = np.geomspace(1000, 34000, 1500).astype(F)
    a = np.radians(az)
    rr, aa = r[:, None], a[None, :]
    x, y = rr * np.sin(aa), rr * np.cos(aa)
    h, wood, crowns = ground(name, x, y, rr + 0 * aa, az[None, :] + 0 * rr)
    h = h.astype(F)
    slope = h / rr
    reach = np.maximum.accumulate(slope, axis=0)
    hr = np.gradient(h, axis=0) / np.gradient(r)[:, None]
    ha = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * rr * (2 * np.pi / W))
    top = int(np.ceil(np.arctan(slope.max()) / (np.pi / 2) * H)) + 1
    rows = np.arange(H - top, H)
    tan = np.tan(el[rows])
    hit = np.stack([np.searchsorted(reach[:, i], tan) for i in range(W)], 1)
    seen = hit < len(r)
    hit = np.minimum(hit, len(r) - 1)
    ii = np.broadcast_to(np.arange(W), hit.shape)
    R, h0, hr, ha, wood, crowns = r[hit], h[hit, ii], hr[hit, ii], ha[hit, ii], wood[hit, ii], crowns[hit, ii]
    X, Y = x[hit, ii], y[hit, ii]
    sa, ca = np.sin(a)[None, :], np.cos(a)[None, :]
    n = np.stack([-(hr * sa + ha * ca), -(hr * ca - ha * sa), np.ones_like(hr)], -1)
    steep = np.hypot(hr, ha)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    face = np.clip(n @ sun, 0, 1)
    # shadows: is anything between here and the sun?
    clear = np.ones_like(R)
    lr0, lr1 = np.log(r[0]), np.log(r[-1])
    for q in np.geomspace(25, 9000, 26):
        X2, Y2 = X + sun[0] / np.cos(sel) * q, Y + sun[1] / np.cos(sel) * q
        R2 = np.hypot(X2, Y2)
        j = np.clip(((np.log(np.maximum(R2, 1)) - lr0) / (lr1 - lr0) * (len(r) - 1)).astype(int), 0, len(r) - 1)
        i2 = ((np.degrees(np.arctan2(X2, Y2)) + 180) / 360 * W).astype(int) % W
        over = h[j, i2] - (h0 + 3 + q * np.tan(sel))
        clear = np.minimum(clear, np.where(R2 < r[0], 1, 1 - smooth(0, 4 + q * 0.03, over)))

    tone = fbm(X / 300, Y / 300, 4, 71)[..., None]
    fine = noise(X / 14, Y / 14, 73)[..., None]
    if name == "hills":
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
