import JavaScriptCore
import Metal
import RealityKit
import simd

/// The gusts you can see coming: darker water where there is more wind, as the web page's sea has it (src/sail/sea.js).
/// A gust is a puff of faster air that comes down onto the water, lands and fans out (src/sail/weather.js PUFF). The puffs
/// about are the physics' own list of them (Sim.puffs), so a dark fan is a gust the sails will feel when she reaches it,
/// and the wind is turned outward on either side of it as it shows. A kernel adds them up round you into a picture each
/// frame, and Sea.swift lays that on the water as a dark veil, the sea's own mesh again a hair above it.
@MainActor
final class Gusts {
    static let across: Float = 2 * Sea.reach                // metres the picture covers: the whole disc
    private static let pixels = 512
    private static let most = 96                            // puffs the kernel is given: Sim.puffs gives no more
    /// How dark a gust makes the water (the veil's opacity) for each share more wind than there is between puffs: a quarter
    /// more wind is 0.4. The web page darkens the water's own colour and roughens it too; here the darkening has to do for both.
    private static let dark: Float = 1.6

    let picture: LowLevelTexture
    private let sim: JSValue
    private let kernel: MTLComputePipelineState
    private var list = [Float](repeating: 0, count: Gusts.most * 5)

    /// GustFrame in the kernel: the same fields in the same places.
    private struct Frame { var wind: SIMD2<Float>, size: Float, dark: Float, lull: Float, spread: Float, count: UInt32, pad: Float = 0 }

    private static let source = #"""
#include <metal_stdlib>
using namespace metal;

struct GustFrame {
    float2 wind;                // the way the mean wind blows, east and south: a unit vector
    float size;                 // metres the picture covers
    float dark;                 // the veil's opacity for each share more wind than between puffs
    float lull;                 // what the wind between puffs is short of the mean, a share of it
    float spread;               // how fast a puff's air runs outward, against what it adds along the wind (weather.js PUFF.out)
    uint count;                 // puffs in the list
    float pad;
};

/// puffs: five numbers each (Sim.puffs): metres east and south of the picture's middle, how far it has spread, its strength, the turn of its fingers.
kernel void gustVeil(device const float *puffs [[buffer(0)]], constant GustFrame &frame [[buffer(1)]],
                     texture2d<float, access::write> out [[texture(0)]], uint2 id [[thread_position_in_grid]]) {
    if (id.x >= out.get_width() || id.y >= out.get_height()) return;
    float2 q = (float2(id) + 0.5) / float(out.get_width()) - 0.5, p = q * frame.size;      // metres east and south of the middle
    float g = -frame.lull;
    float2 o = float2(0.0);
    for (uint i = 0; i < frame.count; i++) {      // as weather.js air() adds them, fingers and all
        uint n = 5 * i;
        float2 d = p - float2(puffs[n], puffs[n + 1]);
        float a = puffs[n + 2], s2 = dot(d, d) / (a * a);
        if (s2 >= 1.0) continue;
        float th = s2 > 1e-8 ? atan2(d.x, d.y) : 0.0, turn = puffs[n + 4];
        float k = (1.0 - s2) * (1.0 - s2) * puffs[n + 3] * (1.0 + sqrt(s2) * (0.45 * sin(5.0 * th + turn) + 0.3 * sin(9.0 * th + 1.7 * turn)));
        g += k;
        o += d * (k * frame.spread / a);
    }
    float more = length(frame.wind * (1.0 + g) + o) - 1.0;      // how much more wind than the mean
    // between puffs is the bare sea, and it darkens from there; nothing at the picture's edge, where the disc ends
    float veil = frame.dark * max(more + frame.lull, 0.0) * (1.0 - smoothstep(0.40, 0.49, length(q)));
    out.write(float4(clamp(veil, 0.0, 0.55)), id);
}
"""#

    init?(device: MTLDevice, physics: Physics) {
        guard let sim = physics.sim, sim.hasProperty("puffs"),
              let function = (try? device.makeLibrary(source: Self.source, options: nil))?.makeFunction(name: "gustVeil"),
              let kernel = try? device.makeComputePipelineState(function: function) else { return nil }
        var levels = 1
        while Self.pixels >> levels > 0 { levels += 1 }
        guard let picture = try? LowLevelTexture(descriptor: .init(textureType: .type2D, pixelFormat: .rgba8Unorm, width: Self.pixels, height: Self.pixels, depth: 1,
                                                                  mipmapLevelCount: levels, textureUsage: [.shaderRead, .shaderWrite])) else { return nil }
        self.sim = sim
        self.kernel = kernel
        self.picture = picture
    }

    /// Draw the gusts round (x, z), a place in the world. False: there are none to show (no boat on the water, or a steady wind).
    func draw(_ commands: MTLCommandBuffer, x: Double, z: Double) -> Bool {
        guard let v = (sim.invokeMethod("puffs", withArguments: [x, z, Double(Self.across / 2)])?.toArray() as? [NSNumber])?.map(\.floatValue), v.count >= 6, v[0] > 0.01 else { return false }
        let count = max(0, min(Self.most, Int(v[5]), (v.count - 6) / 5))
        for i in 0..<(count * 5) { list[i] = v[6 + i] }
        let out = picture.replace(using: commands)
        guard let e = commands.makeComputeCommandEncoder() else { return false }
        var frame = Frame(wind: [v[2], v[3]], size: Self.across, dark: Self.dark, lull: v[1], spread: v[4], count: UInt32(count))
        e.setComputePipelineState(kernel)
        e.setBytes(list, length: list.count * MemoryLayout<Float>.stride, index: 0)
        e.setBytes(&frame, length: MemoryLayout<Frame>.stride, index: 1)
        e.setTexture(out, index: 0)
        e.dispatchThreads(MTLSize(width: Self.pixels, height: Self.pixels, depth: 1), threadsPerThreadgroup: MTLSize(width: 16, height: 16, depth: 1))
        e.endEncoding()
        if let e = commands.makeBlitCommandEncoder() { e.generateMipmaps(for: out); e.endEncoding() }
        return true
    }
}
