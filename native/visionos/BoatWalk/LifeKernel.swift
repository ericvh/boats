import Foundation
import simd

/// The Metal kernel that puts the sea life where it is and makes it swim (SeaLife.swift), and what it is told each frame.
/// Kept apart, with nothing of the app in it, so that tools/kernels can compile it and run it on a Mac without the headset:
/// the app compiles it only when it starts, and a mistake in it would otherwise show as a sea with nothing in it.
enum LifeKernel {
    /// LifeFrame in the kernel: the same fields in the same places.
    struct Frame {
        var points: UInt32 = 0              // in one animal
        var count: UInt32 = 0               // animals
        var waves: UInt32 = 0
        var rings: UInt32 = 0, around: UInt32 = 0       // the sea's mesh (Sea.swift): how many rings, of how many points
        var under: UInt32 = 0               // this is the go for what is under the water
        var wake: UInt32 = 0                // there are wakes on the sea
        var pad: UInt32 = 0
        var spacing: Float = 0              // the sea's rings: their gap is this times the radius
        var long: Float = 1, sway: Float = 0, span: Float = 1         // the kind's length, how it swims, and half its wings' span (creature-shapes.js)
        var top: Float = 0                  // how far its back is above its middle
        var bands: Float = 1, looks: Float = 1                        // the picture: copies across for how deep, and down for the colours
        var time: Float = 0
        var eye: SIMD4<Float> = .zero       // yours, from the sea's centre
        var picture: SIMD4<Float> = .zero   // one copy's width and height, texels
        var map: SIMD4<Float> = .zero       // the hull map: its corner (t, s), metres a cell, and whether there is one
        var mapSize: SIMD4<Float> = .zero   // cells across and along
        var toBoat = matrix_identity_float4x4, fromBoat = matrix_identity_float4x4
    }

    /// The sea's rings, as Sea.swift lays them: each a fixed fraction further out than the last. Keep the two alike.
    static func rings(around: Int, reach: Float) -> [Float] {
        let step = 2 * Float.pi / Float(around), ratio = 1 + step * 0.95
        var out: [Float] = [], r: Float = 0.6
        while r < reach { out.append(r); r = max(r * ratio, r + 0.3) }
        return out
    }

    /// How far light has to go through the water to an animal, at most, for the picture's copies; and how many copies.
    static let murk: Float = 80, bands = 24
    /// How much of each colour the water takes in a metre (src/sail/sea.js CLARITY.clear).
    static let takes: SIMD3<Float> = [0.31, 0.052, 0.038]

    /// near, far: metres across each of the wake's maps (Wake.swift). tile: metres the sea is moved by at a time (Scenery.rippleTile).
    static func source(near: Float, far: Float, tile: Float) -> String {
        "#define WAKE_NEAR float(\(near))\n#define WAKE_FAR float(\(far))\n#define TILE float(\(tile))\n#define MURK float(\(murk))\n" + body.replacingOccurrences(of: "// ODD\n", with: OddWater.metal)
    }

    /// It is src/sail/creatures.js's vertex shader, written out for every animal of a kind at once into one mesh.
    /// Twice over, as there: once as they are, for what is out of the water (the sea, which is not seen through, hides the rest);
    /// and once for what is under it. The page draws that through the surface. RealityKit has no way to, so here what is under
    /// is laid on the surface, a hair above it, fainter and bluer the deeper it is (the picture has a copy for each depth).
    /// To lie on the sea it has to know the sea's mesh exactly: `surface` finds the triangle of Sea.swift's disc over a spot
    /// and its height there, from the same waves and wakes.
    private static let body = #"""
#include <metal_stdlib>
using namespace metal;
// ODD

struct LifeVertex {             // SeaLife.swift's vertex layout: 32 bytes
    packed_float3 position;
    packed_float3 normal;
    packed_float2 uv;
};

struct Animal {                 // sim/life.js: sixteen numbers
    float x, y, z, yaw, pitch, roll, size;
    float phase, reach, arch, fold;
    float look, surf, a, b, c;
};

struct LifeFrame {
    uint points, count, waves, rings, around, under, wake, pad;
    float spacing, lng, sway, span, top, bands, looks, time;
    float4 eye, picture, map, mapSize;
    float4x4 toBoat, fromBoat;
};

// the sea at one of its mesh's points, as Sea.swift's kernel has it
static float seaAt(float2 p, constant LifeFrame &F, constant float4 *waves, constant float4 *odd, texture2d<float> wakeNear, texture2d<float> wakeFar) {
    float gap = max(0.3, length(p) * F.spacing), h = 0.0;
    for (uint i = 0; i < F.waves; i++) {
        float4 c = waves[i];
        if (c.z < 0.0001) continue;
        float f = smoothstep(2.2, 4.5, 6.2832 / length(c.xy) / gap);
        h += c.z * f * cos(dot(c.xy, p) + c.w);
    }
    if (F.wake != 0) {
        constexpr sampler s(filter::linear, address::clamp_to_zero);
        float r = max(abs(p.x), abs(p.y)), n = (1.0 - smoothstep(WAKE_NEAR * 0.38, WAKE_NEAR * 0.48, r)) * (1.0 - smoothstep(0.8, 1.6, gap));
        float4 w = mix(wakeFar.sample(s, p / WAKE_FAR + 0.5, level(0.0)), wakeNear.sample(s, p / WAKE_NEAR + 0.5, level(0.0)), n) * (1.0 - smoothstep(1.8, 4.5, gap));
        h += w.x;
    }
    return h + oddField(p, odd).x;
}

static float3 weights(float2 q, float2 a, float2 b, float2 c) {
    float2 u = b - a, v = c - a, w = q - a;
    float den = u.x * v.y - v.x * u.y;
    float s = (w.x * v.y - v.x * w.y) / den, t = (u.x * w.y - w.x * u.y) / den;
    return float3(1.0 - s - t, s, t);
}

// the height of the sea's mesh over q: the triangle of its disc that q is in, and across it as it is drawn
static float surface(float2 q, constant LifeFrame &F, device const float *radii, constant float4 *waves, constant float4 *odd, texture2d<float> wakeNear, texture2d<float> wakeFar) {
    int rings = int(F.rings), n = int(F.around);
    float angle = atan2(q.y, q.x);
    if (angle < 0.0) angle += 6.2831853;
    int i = min(int(angle / F.spacing), n - 1);
    float a0 = float(i) * F.spacing, a1 = float(i + 1) * F.spacing, mid = a0 + 0.5 * F.spacing;
    float2 d0 = float2(cos(a0), sin(a0)), d1 = float2(cos(a1), sin(a1)), a, b, c;
    // the rings are of straight pieces: how far out q is, measured as the corners of the piece it is under are
    float r = dot(q, float2(cos(mid), sin(mid))) / cos(0.5 * F.spacing);
    if (rings < 2 || r >= radii[rings - 1]) return seaAt(q, F, waves, odd, wakeNear, wakeFar);
    float3 w;
    if (r < radii[0]) {
        a = float2(0.0); b = radii[0] * d0; c = radii[0] * d1;
        w = weights(q, a, b, c);
    } else {
        int lo = 0, hi = rings - 1;                          // radii[lo] <= r < radii[hi]
        while (hi - lo > 1) { int m = (lo + hi) / 2; if (radii[m] <= r) lo = m; else hi = m; }
        a = radii[lo] * d0; b = radii[lo] * d1; c = radii[hi] * d0;
        w = weights(q, a, b, c);
        if (w.x < 0.0) { a = b; b = radii[hi] * d1; w = weights(q, a, b, c); }     // the quad's other half
    }
    return w.x * seaAt(a, F, waves, odd, wakeNear, wakeFar) + w.y * seaAt(b, F, waves, odd, wakeNear, wakeFar) + w.z * seaAt(c, F, waves, odd, wakeNear, wakeFar);
}

kernel void lifeSwim(device const LifeVertex *rest [[buffer(0)]],
                     device LifeVertex *out [[buffer(1)]],
                     constant float4 *waves [[buffer(2)]],              // kx, kz, amplitude, phase at the sea's centre
                     constant LifeFrame &F [[buffer(3)]],
                     device const float *hull [[buffer(4)]],            // her lowest surface over each cell, boat space; 4: none
                     device const Animal *animals [[buffer(5)]],
                     device const float *radii [[buffer(6)]],           // the sea's rings
                     constant float4 *odd [[buffer(7)]],                // what a hazard does to the water (OddWater)
                     texture2d<float> wakeNear [[texture(0)]],
                     texture2d<float> wakeFar [[texture(1)]],
                     uint id [[thread_position_in_grid]]) {
    if (id >= F.points * F.count) return;
    LifeVertex v = rest[id % F.points];
    Animal A = animals[id / F.points];
    float3 at = v.position, p = at;
    float f = p.z / F.lng + 0.5, k = f * f, d = A.reach * k * sin(A.phase - f * 3.2);
    if (F.sway > 5.5) {             // a turtle: only what sticks out past the shell rows
        float s = smoothstep(0.38, 1.0, abs(p.x) / F.span) * (1.0 - smoothstep(0.15, 0.3, p.z));
        p.y += A.reach * 1.7 * s * sin(A.phase - s);
        p.z += A.reach * 0.9 * s * cos(A.phase - s);
    } else if (F.sway > 4.5) {      // an octopus. fold: how far its arms are folded behind it
        float r = length(p.xz), arm = 1.0 - smoothstep(0.095, 0.11, p.y), o = arm * smoothstep(0.1, 0.9, r);
        p.xz += o * A.reach * 1.6 * float2(sin(A.phase + r * 5.0 + at.z * 3.0), cos(A.phase * 0.8 + r * 5.0 + at.x * 3.0));
        p = mix(p, float3(p.x * 0.2, 0.2 + p.y + 0.1 * p.x, 0.05 + r), arm * A.fold);
        if (arm < 0.5) p.y -= 0.08 * A.fold;
    } else if (F.sway > 3.5) {      // a jellyfish: the bell squeezes, and what hangs from it follows
        float hang = max(-p.y - 0.05, 0.0);
        p.xz *= 1.0 + A.reach * sin(A.phase + p.y * 5.0);
        p.xz += hang * 0.22 * float2(sin(A.phase * 0.7 + p.y * 9.0), cos(A.phase * 0.6 + p.y * 8.0));
    } else if (F.sway > 2.5) {      // wings
        float s = abs(p.x) / F.span;
        p.y += A.reach * (0.45 * s + 0.55 * s * s) * sin(A.phase - s * 1.3);
        p.x *= 1.0 - 0.1 * s * abs(sin(A.phase - s)) * min(1.0, A.reach * 3.0);
    } else if (F.sway > 1.5) {      // a squid's arms
        float g = smoothstep(0.36, 1.0, f);
        p.x += A.reach * g * sin(A.phase * 0.6 - f * 6.0 + at.y * 5.0);
        p.y += A.reach * g * cos(A.phase * 0.47 - f * 5.0 + at.x * 5.0);
    } else if (F.sway > 0.5) p.x += d;      // a fish's tail goes from side to side
    else p.y += d;                          // a whale's up and down
    p.y -= A.arch * (f - 0.45) * (f - 0.45) * 4.0 * F.lng;

    // turned as three.js turns it for creatures.js: about y, then x, then z
    float cx = cos(A.pitch), sx = sin(A.pitch), cy = cos(A.yaw), sy = sin(A.yaw), cz = cos(A.roll), sz = sin(A.roll);
    float3x3 R = float3x3(float3(cy * cz + sy * sz * sx, cx * sz, cy * sz * sx - sy * cz),
                          float3(sy * cz * sx - cy * sz, cx * cz, sy * sz + cy * cz * sx),
                          float3(cx * sy, -sx, cx * cy));
    float3 w = float3(A.x, A.y, A.z) + R * (p * A.size), N = R * float3(v.normal);
    float2 texel = v.uv;
    float band = 0.0;

    if (F.under != 0) {
        // water bends the light: what is under it wavers
        float sway = min(max(A.surf - w.y, 0.0), 3.0) * 0.03, turn = 6.2831853 / TILE;      // whole waves to a tile, so that it does not jump when the sea is moved
        w.xz += sway * float2(sin(F.time * 2.1 + (w.x * 3.0 + w.z * 2.0) * turn), cos(F.time * 1.8 + (w.z * 4.0 - w.x * 2.0) * turn));
        float sea = surface(w.xz, F, radii, waves, odd, wakeNear, wakeFar), deep = sea - w.y;
        // on the surface, under the foam; what is out of the water goes under it, steeply, so that the sea cuts it off at the waterline
        w.y = deep > 0.0 ? sea + 0.009 + 0.0009 * length(w.xz) : sea + 4.0 * deep - 0.01;      // over the gusts' veil, under the foam (SeaKernel)
        if (F.map.w != 0.0) {       // inside her: down to just under her bottom, with the sea
            float3 b = (F.toBoat * float4(w, 1.0)).xyz;
            float2 q = (float2(b.x, -b.z) - F.map.xy) / F.map.z;
            int ix = int(floor(q.x)), iy = int(floor(q.y));
            if (ix >= 0 && iy >= 0 && ix < int(F.mapSize.x) && iy < int(F.mapSize.y)) {
                float low = hull[iy * int(F.mapSize.x) + ix];
                if (low < 3.9 && b.y > low - 0.04) { b.y = low - 0.04; w = (F.fromBoat * float4(b, 1.0)).xyz; }
            }
        }
        // how far its light comes through the water: deeper for one seen from low down, and less of it past the sky's reflection
        float down = max(A.surf - (A.y + F.top * A.size * 0.5), 0.0);
        float c = clamp(F.eye.y / max(distance(F.eye.xyz, float3(A.x, A.surf, A.z)), 0.1), 0.03, 1.0);
        float path = 1.0 + 1.0 / sqrt(1.0 - (1.0 - c * c) / 1.77), glare = 0.02 + 0.98 * pow(1.0 - c, 4.25) / 1.33;
        float through = down * path - log(max(1.0 - glare, 0.02)) / 0.045;
        band = clamp(round(sqrt(through / MURK) * (F.bands - 1.0)), 0.0, F.bands - 1.0);
    }
    out[id].position = packed_float3(w);
    out[id].normal = packed_float3(N);
    out[id].uv = packed_float2(float2((band * F.picture.x + texel.x) / (F.bands * F.picture.x),
                                      1.0 - (A.look * F.picture.y + texel.y) / (F.looks * F.picture.y)));      // a picture's v runs up
}
"""#
}
