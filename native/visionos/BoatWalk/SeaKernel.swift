import Foundation

/// The sea's kernel (Sea.swift runs it), on its own so that the check of the kernels (tools/kernels) can compile and run it on a Mac.
enum SeaKernel {
    /// With what a hazard does to the water (OddWater) where the text says ODD.
    static var source: String { body.replacingOccurrences(of: "// ODD\n", with: OddWater.metal) }

    /// The kernel, compiled when the sea is made (a few milliseconds), so building the app needs no Metal toolchain.
    /// It is sail/sea.js's vertex shader: the physics' own waves summed at each point of the disc, dropping the waves
    /// too short for the mesh where its rings have grown wide. The height and slope at a point are the boat's water.
    private static let body = #"""
#include <metal_stdlib>
using namespace metal;
// ODD

struct SeaVertex {              // Sea.swift's vertex layout: 44 bytes
    packed_float3 position;
    packed_float3 normal;
    packed_float3 tangent;
    packed_float2 uv;
};

struct SeaFrame {
    uint count;                 // vertices
    uint waves;                 // how many of `waves` there are
    float spacing;              // the disc's rings: their gap is this times the radius
    float tile;                 // metres one tile of ripples covers
    float4x4 toBoat;            // the disc's space to the boat's (x to starboard, y up, -z forward), and back
    float4x4 fromBoat;
    float2 mapMin;              // the hull map: its corner (t, s), metres a cell, cells across and along
    float mapCell;
    uint nx, ny;
    uint hasMap;
    uint wake;                  // there are wakes to add
    uint foam;                  // 1: this is the foam's mesh: raised a little, its uv across the foam's picture. 2: the gusts' veil, likewise, under the foam
};

kernel void seaWaves(device const float2 *flat [[buffer(0)]],
                     device SeaVertex *out [[buffer(1)]],
                     constant float4 *waves [[buffer(2)]],   // kx, kz, amplitude, phase at the disc's centre
                     constant SeaFrame &frame [[buffer(3)]],
                     device const float *hull [[buffer(4)]],             // her lowest surface over each cell, boat space; 4: none
                     constant float4 *odd [[buffer(5)]],                // what a hazard does to the water (OddWater)
                     texture2d<float> wakeNear [[texture(0)]],          // Wake.swift: height, slope x, slope z, foam
                     texture2d<float> wakeFar [[texture(1)]],
                     uint id [[thread_position_in_grid]]) {
    if (id >= frame.count) return;
    float2 p = flat[id];
    float gap = max(0.3, length(p) * frame.spacing), h = 0.0;
    float2 g = 0.0;                                          // the slope: dh/dx, dh/dz
    for (uint i = 0; i < frame.waves; i++) {
        float4 c = waves[i];
        if (c.z < 0.0001) continue;
        float f = smoothstep(2.2, 4.5, 6.2832 / length(c.xy) / gap);
        float ph = dot(c.xy, p) + c.w, a = c.z * f;
        h += a * cos(ph);
        g -= c.xy * (a * sin(ph));
    }
    if (frame.wake != 0) {      // the fine map near, the coarse one where the mesh is coarse too, and none where it can't show them
        constexpr sampler s(filter::linear, address::clamp_to_zero);
        float r = max(abs(p.x), abs(p.y)), n = (1.0 - smoothstep(WAKE_NEAR * 0.38, WAKE_NEAR * 0.48, r)) * (1.0 - smoothstep(0.8, 1.6, gap));
        float4 w = mix(wakeFar.sample(s, p / WAKE_FAR + 0.5), wakeNear.sample(s, p / WAKE_NEAR + 0.5), n) * (1.0 - smoothstep(1.8, 4.5, gap));
        h += w.x;
        g += w.yz;
    }
    float3 o = oddField(p, odd);
    h += o.x;
    g += o.yz;
    if (frame.foam != 0) h += (frame.foam == 2 ? 0.5 : 1.0) * (0.012 + 0.0012 * length(p));
    float3 at = float3(p.x, h, p.y);
    if (frame.hasMap != 0) {    // inside her: down to just under her bottom, where it can't be seen
        float3 b = (frame.toBoat * float4(at, 1.0)).xyz;
        float2 q = (float2(b.x, -b.z) - frame.mapMin) / frame.mapCell;
        int ix = int(floor(q.x)), iy = int(floor(q.y));
        if (ix >= 0 && iy >= 0 && ix < int(frame.nx) && iy < int(frame.ny)) {
            float low = hull[iy * int(frame.nx) + ix];
            if (low < 3.9 && b.y > low - 0.05) { b.y = low - 0.05; at = (frame.fromBoat * float4(b, 1.0)).xyz; }
        }
    }
    out[id].position = packed_float3(at);
    out[id].normal = packed_float3(normalize(float3(-g.x, 1.0, -g.y)));
    out[id].tangent = packed_float3(normalize(float3(1.0, g.x, 0.0)));
    out[id].uv = packed_float2(frame.foam != 0 ? float2(p.x, -p.y) / (frame.foam == 2 ? GUSTS_ACROSS : WAKE_NEAR) + 0.5 : p / frame.tile);      // a picture's v runs up
}
"""#
}
