import JavaScriptCore
import Metal
import RealityKit
import simd

/// The gusts you can see coming: darker water where there is more wind, as the web page's sea has it (src/sail/sea.js).
/// They are read from the physics' own table (src/sail/weather.js NOISE, through Sim.gustField and Sim.gustsAt), so a dark
/// patch is a gust the sails will feel when it reaches her. A kernel draws the field round you into a picture each frame,
/// and Sea.swift lays that on the water as a dark veil, the sea's own mesh again a hair above it.
@MainActor
final class Gusts {
    static let across: Float = 2 * Sea.reach                // metres the picture covers: the whole disc
    private static let pixels = 512
    /// How dark the hardest gust makes the water (the veil's opacity), for gusts of "Some" (0.5): the web page darkens the
    /// water's own colour by about a sixth of the gust and roughens it too; here the darkening has to do for both.
    private static let dark: Float = 0.16

    let picture: LowLevelTexture
    private let sim: JSValue
    private let table: MTLBuffer
    private let kernel: MTLComputePipelineState
    private let tile: Float

    /// GustFrame in the kernel: the same fields in the same places.
    private struct Frame { var broad: SIMD2<Float>, fine: SIMD2<Float>, size: Float, tile: Float, dark: Float, pad: Float = 0 }

    private static let source = #"""
#include <metal_stdlib>
using namespace metal;

struct GustFrame {
    float2 broad;               // where the picture's middle is in the table, in tiles: for the broad gusts,
    float2 fine;                // and for the fine ones (Sim.gustsAt)
    float size;                 // metres the picture covers
    float tile;                 // metres a tile of the table covers
    float dark;                 // the veil's opacity for a gust of 1
    float pad;
};

/// weather.js noiseAt: the table between its entries, going round at its edges.
static float table(device const float *t, float2 at) {
    float2 x = fract(at) * float(NOISE_N), c = floor(x), f = x - c;
    int i = int(c.x) % NOISE_N, j = int(c.y) % NOISE_N, i1 = (i + 1) % NOISE_N, j1 = (j + 1) % NOISE_N;
    return mix(mix(t[i * NOISE_N + j], t[i1 * NOISE_N + j], f.x), mix(t[i * NOISE_N + j1], t[i1 * NOISE_N + j1], f.x), f.y);
}

kernel void gustVeil(device const float *noise [[buffer(0)]], constant GustFrame &frame [[buffer(1)]],
                     texture2d<float, access::write> out [[texture(0)]], uint2 id [[thread_position_in_grid]]) {
    if (id.x >= out.get_width() || id.y >= out.get_height()) return;
    float2 q = (float2(id) + 0.5) / float(out.get_width()) - 0.5, p = q * frame.size / frame.tile;      // tiles from the middle
    float gust = table(noise, frame.broad + p) * 0.8 + table(noise, frame.fine + p * 3.1) * 0.45;       // as weather.js gustAt, and sea.js
    // lulls are the bare sea, and it darkens from there; nothing at the picture's edge, where the disc ends
    float veil = frame.dark * clamp(gust + 0.6, 0.0, 2.6) * (1.0 - smoothstep(0.40, 0.49, length(q)));
    out.write(float4(clamp(veil, 0.0, 0.55)), id);
}
"""#

    init?(device: MTLDevice, physics: Physics) {
        guard let sim = physics.sim, let field = sim.invokeMethod("gustField", withArguments: []), field.isObject,
              let noise = field.forProperty("noise")?.toArray() as? [NSNumber],
              let n = field.forProperty("n")?.toInt32(), n > 1, noise.count == Int(n) * Int(n),
              let tile = field.forProperty("tile")?.toDouble(), tile > 1 else { return nil }
        let numbers = noise.map(\.floatValue)
        guard let table = device.makeBuffer(bytes: numbers, length: numbers.count * 4),
              let function = (try? device.makeLibrary(source: "#define NOISE_N \(n)\n" + Self.source, options: nil))?.makeFunction(name: "gustVeil"),
              let kernel = try? device.makeComputePipelineState(function: function) else { return nil }
        var levels = 1
        while Self.pixels >> levels > 0 { levels += 1 }
        guard let picture = try? LowLevelTexture(descriptor: .init(textureType: .type2D, pixelFormat: .rgba8Unorm, width: Self.pixels, height: Self.pixels, depth: 1,
                                                                  mipmapLevelCount: levels, textureUsage: [.shaderRead, .shaderWrite])) else { return nil }
        self.sim = sim
        self.table = table
        self.kernel = kernel
        self.tile = Float(tile)
        self.picture = picture
    }

    /// Draw the gusts round (x, z), a place in the world. False: there are none to show (no boat on the water, or a steady wind).
    func draw(_ commands: MTLCommandBuffer, x: Double, z: Double) -> Bool {
        guard let v = (sim.invokeMethod("gustsAt", withArguments: [x, z])?.toArray() as? [NSNumber])?.map(\.floatValue), v.count == 5, v[0] > 0.01 else { return false }
        let out = picture.replace(using: commands)
        guard let e = commands.makeComputeCommandEncoder() else { return false }
        var frame = Frame(broad: [v[1], v[2]], fine: [v[3], v[4]], size: Self.across, tile: tile, dark: Self.dark * v[0] / 0.5)
        e.setComputePipelineState(kernel)
        e.setBuffer(table, offset: 0, index: 0)
        e.setBytes(&frame, length: MemoryLayout<Frame>.stride, index: 1)
        e.setTexture(out, index: 0)
        e.dispatchThreads(MTLSize(width: Self.pixels, height: Self.pixels, depth: 1), threadsPerThreadgroup: MTLSize(width: 16, height: 16, depth: 1))
        e.endEncoding()
        if let e = commands.makeBlitCommandEncoder() { e.generateMipmaps(for: out); e.endEncoding() }
        return true
    }
}
