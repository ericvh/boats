import Foundation

/// What a hazard does to the water (src/sail/hazards.js FIELD: the great wave, the whirlpool, the rapids, and rings of waves
/// from whatever has struck the sea), for the kernels that draw the sea and what lies on it (SeaKernel, LifeKernel).
/// The numbers come from the simulator as the page's own views of the hazards hand them to its sea (sim/hazards.js field).
enum OddWater {
    /// How many numbers `oddField` reads: thirteen fours.
    static let count = 52
    /// A sea with nothing odd in it.
    static let none = [Float](repeating: 0, count: count)

    /// FIELD's `field`, in Metal: the height it adds at a spot of the sea and its slope there (dh/dx, dh/dz).
    /// O[0]: which (0 none, 1 rings only, 2 the great wave, 3 the whirlpool, 4 the rapids), the time, and where the hazards' own
    /// origin is from the sea's centre. Then the page's uBore, uWhirl, uRun, uRunIs, its four uRing and its four uRingIs.
    static let metal = #"""
static float oddRunMask(float a, float b, float4 is) { return (1.0 - smoothstep(0.75, 1.0, abs(a) / is.x)) * (1.0 - smoothstep(0.6, 1.0, abs(b) / is.y)); }
static float3 oddField(float2 at, constant float4 *O) {
    int kind = int(O[0].x + 0.5);
    float3 o = float3(0.0);
    if (kind == 0) return o;
    float2 p = at - O[0].zw;
    float4 bore = O[1], whirl = O[2], run = O[3], is = O[4];
    if (kind == 2) {            // is: how steep its front is, -, its height, how far it has broken
        float d = dot(bore.xy, p) - bore.z, w = bore.w * (d > 0.0 ? is.x : 1.6), k = 1.0 / cosh(min(20.0, abs(d / w))), h = is.z * k * k;
        o = float3(h, bore.xy * (-2.0 * h / w * tanh(d / w)));
        float v = 0.75 * bore.w, e = (d - 1.9 * bore.w) / v, j = 1.0 / cosh(min(20.0, abs(e))), q = -0.22 * is.z * j * j;      // the trough drawn down ahead of it
        o += float3(q, bore.xy * (-2.0 * q / v * tanh(e)));
    }
    if (kind == 3) {
        float2 e = p - whirl.xy;
        float q = dot(e, e) / (whirl.z * whirl.z), s = 1.0 + q;
        o = float3(-whirl.w / s, e * (2.0 * whirl.w / (whirl.z * whirl.z * s * s)));
    }
    if (kind == 4) {
        float2 e = p - run.xy, n = float2(-run.w, run.z);
        float a = dot(e, run.zw), b = dot(e, n), m = oddRunMask(a, b, is) * is.z, f = is.w, p1 = f * a + 2.0 * sin(b * 0.13), p2 = 1.7 * f * a - 0.35 * b;
        o = float3(m * (0.6 * cos(p1) + 0.4 * cos(p2)), run.zw * (-m * f * (0.6 * sin(p1) + 0.68 * sin(p2))) + n * (m * (-0.156 * cos(b * 0.13) * sin(p1) + 0.14 * sin(p2))));
    }
    for (int i = 0; i < 4; i++) {
        float4 ring = O[5 + i];
        float high = O[9 + i].x;
        if (high < 0.01) continue;
        float2 e = p - ring.xy;
        float r = max(0.5, length(e)), x = (r - ring.z) / ring.w;
        if (abs(x) > 3.0) continue;
        float g = high * exp(-x * x);
        o += float3(g * cos(2.2 * x), e / r * (g * (-2.0 * x * cos(2.2 * x) - 2.2 * sin(2.2 * x)) / ring.w));
    }
    return o;
}
"""#

    /// For the check of the kernels (tools/kernels): the field at each of a list of spots.
    static let probe = "#include <metal_stdlib>\nusing namespace metal;\n" + metal + #"""
kernel void oddProbe(device const float2 *at [[buffer(0)]], device packed_float3 *out [[buffer(1)]], constant float4 *odd [[buffer(2)]], uint id [[thread_position_in_grid]]) {
    out[id] = packed_float3(oddField(at[id], odd));
}
"""#
}
