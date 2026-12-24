import JavaScriptCore
import Metal
import RealityKit
import simd

/// The boats' wakes on the sea: yours and the others'. Where each has been and the waves her hulls make come from the web page's
/// own src/sail/wake.js; this draws them, as src/sail/wake-view.js does there, into two maps round you, a fine one near and a
/// coarse one far out: height, slope x, slope z, foam. Sea.swift's kernel lifts the water by them. The foam is turned into lace
/// in a picture of its own, which lies on the water just above it (Sea.foam). wake.js explains the waves; keep the shaders
/// here and in wake-view.js alike.
@MainActor
final class Wake {
    static let near: Float = 128, far: Float = 640          // metres across each map
    private static let pixels = 640, lace = 1024
    private static let slick: Float = 0.06                  // that much of the foam's channel means smooth water, not foam

    let maps: [MTLTexture]                                  // near, far
    let foam: LowLevelTexture
    private let device: MTLDevice
    private let context: JSGlobalContextRef
    private let sim: JSValue
    private let arrays: [String: JSValue]
    private let waves: MTLRenderPipelineState, trails: MTLRenderPipelineState, lacing: MTLComputePipelineState
    private let grids: [(points: MTLBuffer, index: MTLBuffer, count: Int)]       // for the waves, for the trails
    private let past: [MTLBuffer]                           // written in turn, so that none is changed while the GPU reads it
    private var table: MTLBuffer
    private var fresh = -1.0, turn = 0, blank = false

    private struct Frame { var at: SIMD2<Float>, now: Float, size: Float, texel: Float }

    private static let source = #"""
#include <metal_stdlib>
using namespace metal;

struct Frame { float2 at; float now, size, texel; };
struct Item { float slot, head, n, x, fwd, row, a, b; };        // as wake.js list() gives them
struct Place { float x, z, speed, when, dx, dz, port, stbd; };

static Place place(device const Place *past, Item m, float i) { return past[int(m.slot) * PAST + (int(m.head) - int(i) + PAST) % PAST]; }
static float fade(device const Place *past, Item m, float age, float now) { return 1.0 - smoothstep(0.65, 0.97, age / max(0.1, now - place(past, m, m.n - 1.0).when)); }
static float4 clip(float2 at, constant Frame &f) { float2 p = (at - f.at) / f.size * 2.0; return float4(p.x, -p.y, 0.0, 1.0); }      // so that a map is read at metres / size + 0.5

struct WaveOut { float4 position [[position]]; float phase; float4 wave; };

static float4 row(device const float4 *table, float a, float r) {
    float i = min(a / STEP, float(ANGLES - 1)), f = floor(i);
    int o = int(r) * ANGLES;
    return mix(table[o + int(f)], table[o + min(int(f) + 1, ANGLES - 1)], i - f);
}

vertex WaveOut wakeWaves(uint id [[vertex_id]], uint which [[instance_id]], device const packed_float3 *grid [[buffer(0)]], constant Item *items [[buffer(1)]],
                         device const Place *past [[buffer(2)]], device const float4 *table [[buffer(3)]], constant Frame &f [[buffer(4)]]) {
    Item m = items[which];
    float3 g = grid[id];
    float th = g.y, a = abs(th);
    Place P = place(past, m, min(g.x, m.n - 1.0));
    float U = max(P.speed, 0.6), age = f.now - P.when, c = U * cos(th), k = 9.81 / (c * c), X = 9.81 * age / U, sec = 1.0 / cos(th), s3 = sec * sec * sec;
    float2 ahead = normalize(float2(P.dx, P.dz)), side = float2(-ahead.y, ahead.x), n = ahead * cos(th) + side * sin(th);
    float2 from = float2(P.x, P.z) + side * m.x + ahead * m.fwd;
    float v = min(P.speed / SPEED, float(SPEEDS - 2)), r = floor(v);
    float4 H = mix(row(table, a, m.row + r), row(table, a, m.row + r + 1.0), v - r);
    float2 h = m.a < 0.5 ? H.xy : H.zw;
    // stationary phase: how many waves of nearly this angle arrive together; near the cusp, as many as Airy's function has it
    float bend = X * s3 * (1.0 - 1.5 * cos(th) * cos(th)), cusp = 1.4 * pow(X * s3 * 3.0 * cos(th) * sin(a) + 1e-5, 0.6667), most = max(max(abs(bend), cusp), 3.0);
    float size = length(h) * sqrt(6.2832 / most) * (m.b < 0.5 ? P.port : P.stbd) * fade(past, m, age, f.now) * (1.0 - g.z);
    size *= exp(-age * k * 0.012) * (1.0 - smoothstep(WIDEST - 0.3, WIDEST, a)) * (1.0 - smoothstep(0.17, 0.4, f.texel * k / 6.2832)) * smoothstep(0.7, 1.3, P.speed);
    size = min(size, 0.42 / k);
    WaveOut out;
    out.phase = X / (2.0 * cos(th)) - (length(h) > 0.0 ? atan2(h.y, h.x) : 0.0) - 0.7854 * clamp(bend / cusp, -1.0, 1.0);
    out.wave = float4(size, n * k, size * k);
    float2 at = from + n * c * age * 0.5 + side * sign(th) * g.z * 1.6 * pow(X * 1.3 + 0.2, 0.3333) * U * U / 9.81;      // g.z: a hem outside the arms, over which they die away
    out.position = clip(at, f);
    return out;
}
fragment float4 wakeWavesF(WaveOut in [[stage_in]]) {
    float c = cos(in.phase), up = max(0.0, c);
    return float4(in.wave.x * c, in.wave.yz * in.wave.x * sin(in.phase), 0.55 * smoothstep(0.13, 0.36, in.wave.w) * up * up);
}

struct TrailOut { float4 position [[position]]; float4 t; };

vertex TrailOut wakeTrails(uint id [[vertex_id]], uint which [[instance_id]], device const packed_float3 *grid [[buffer(0)]], constant Item *items [[buffer(1)]],
                           device const Place *past [[buffer(2)]], constant Frame &f [[buffer(4)]]) {
    Item m = items[which];                       // row: the bow's, how long she is; a: half her beam
    float3 g = grid[id];
    Place P = place(past, m, min(g.x, m.n - 1.0));
    float age = f.now - P.when, run = P.speed * age, bow = step(0.01, m.row);
    float wide = mix(m.a * (0.85 + 0.3 * pow(run / m.a + 0.001, 0.42)), m.a * (0.12 + 1.05 * smoothstep(0.0, 0.42, run / max(m.row, 0.1))) + 0.05 * run + 0.3, bow);
    float2 ahead = normalize(float2(P.dx, P.dz)), side = float2(-ahead.y, ahead.x);
    float2 at = float2(P.x, P.z) + side * (m.x + g.y * max(wide, f.texel)) + ahead * m.fwd;
    float press = min(1.0, (m.b > 0.5 ? P.stbd : P.port) * 1.4) * fade(past, m, age, f.now) * min(1.0, wide / f.texel);
    float go = clamp((P.speed - 0.6) / 4.2, 0.0, 1.0), curl = clamp((P.speed - 1.6) / 3.4, 0.0, 1.0);
    TrailOut out;
    out.t = float4(g.y * (1.0 + 2.0 * bow), age, press * mix(go, curl * curl, bow), press * go * (1.0 - bow));
    out.position = clip(at, f);
    return out;
}
fragment float4 wakeTrailsF(TrailOut in [[stage_in]]) {
    float x = abs(in.t.x), white;
    if (in.t.w > 0.0) {
        float edge = 1.0 - smoothstep(0.55, 1.0, x), rim = smoothstep(0.3, 0.7, x);
        white = edge * ((0.85 + 0.3 * rim) * exp(-in.t.y / 3.6) + (0.26 + 0.12 * rim) * exp(-in.t.y / 13.0));
    } else white = 2.6 * smoothstep(1.5, 2.3, x) * (1.0 - smoothstep(2.6, 3.0, x)) * exp(-in.t.y / 1.5);
    return float4(0.0, 0.0, 0.0, in.t.z * white + SLICK * in.t.w * (1.0 - smoothstep(0.6, 1.0, x)) * exp(-in.t.y / 40.0));
}

/// A net of cells, 0 inside them to 1 on the threads between, as sea.js's foam: `size` metres a cell.
static float net(float2 p, float size) {
    float2 q = p / size, c = floor(q);
    float d1 = 9.0, d2 = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        float2 o = c + float2(i, j), w = o - floor(o / 512.0) * 512.0;       // repeats, so that the numbers stay small
        float3 h = fract(float3(w.xyx) * float3(0.1031, 0.1030, 0.0973));
        h += dot(h, h.yzx + 33.33);
        float d = distance(q, o + fract((h.xx + h.yz) * h.zy));
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return 1.0 - min(1.0, (d2 - d1) * 1.7);
}

/// The foam's cover in the near map made into lace, in patches: how white each spot is.
kernel void wakeLace(texture2d<float> near [[texture(0)]], texture2d<float, access::write> out [[texture(1)]], constant Frame &f [[buffer(0)]], uint2 id [[thread_position_in_grid]]) {
    constexpr sampler s(filter::linear, address::clamp_to_zero);
    if (id.x >= out.get_width() || id.y >= out.get_height()) return;
    float2 uv = (float2(id) + 0.5) / float(out.get_width()), q = uv - 0.5, p = q * f.size + f.at;
    float cover = max(0.0, near.sample(s, uv).w - SLICK) * (1.0 - smoothstep(0.36, 0.46, length(q))), white = 0.0;
    if (cover > 0.004) {
        cover = clamp(cover * clamp(0.55 + (net(p, 1.2) - 0.35) * 1.3 + (net(p + 7.0, 4.1) - 0.35) * 1.5, 0.15, 1.5), 0.0, 1.0);
        float lace = net(p, 0.35) * 0.62 + net(p + 3.0, 0.16) * 0.38;
        white = 0.92 * cover * smoothstep(0.72 - cover * 0.75, 1.02 - cover * 0.6, lace + cover * 0.12);
    }
    out.write(float4(white), id);
}
"""#

    init?(device: MTLDevice, physics: Physics) {
        guard let sim = physics.sim, let context = sim.context, let d = sim.invokeMethod("wakeArrays", withArguments: []), d.isObject else { return nil }
        self.device = device
        self.sim = sim
        self.context = context.jsGlobalContextRef
        var arrays: [String: JSValue] = [:]
        for name in ["past", "table", "sources", "trails"] { arrays[name] = d.forProperty(name) }
        self.arrays = arrays
        let number = { (key: String) -> Double in d.forProperty(key)?.toDouble() ?? 0 }
        let places = Int(number("places")), angles = Int(number("angles")), widest = Float(number("widest")), cusp = Float(number("cusp"))
        guard places > 2, angles > 2, Int(number("stride")) == 8 else { return nil }
        let sizes = """
        #define PAST \(places)
        #define ANGLES \(angles)
        #define SPEEDS \(Int(number("speeds")))
        #define SPEED float(\(number("speed")))
        #define WIDEST float(\(widest))
        #define STEP float(\(widest / Float(angles - 1)))
        #define SLICK float(\(Self.slick))

        """
        guard let library = try? device.makeLibrary(source: sizes + Self.source, options: nil) else { return nil }
        let pipeline = { (name: String) -> MTLRenderPipelineState? in
            let p = MTLRenderPipelineDescriptor()
            p.vertexFunction = library.makeFunction(name: name)
            p.fragmentFunction = library.makeFunction(name: name + "F")
            guard let c = p.colorAttachments[0] else { return nil }
            c.pixelFormat = .rgba16Float
            c.isBlendingEnabled = true                      // waves add up
            c.sourceRGBBlendFactor = .one; c.destinationRGBBlendFactor = .one
            c.sourceAlphaBlendFactor = .one; c.destinationAlphaBlendFactor = .one
            return try? device.makeRenderPipelineState(descriptor: p)
        }
        guard let waves = pipeline("wakeWaves"), let trails = pipeline("wakeTrails"),
              let lace = library.makeFunction(name: "wakeLace"), let lacing = try? device.makeComputePipelineState(function: lace) else { return nil }
        self.waves = waves
        self.trails = trails
        self.lacing = lacing

        // the meshes laid over a track: the places she has been one way, and the other the angles, port to starboard: the
        // diverging waves, out to the hem and back, the transverse ones, and so again (wake-view.js angles)
        let inner = 10, outer = 14
        let diverging = (0...outer).map { cusp + (widest - cusp) * Float($0) / Float(outer) }
        let across = (0...inner).map { SIMD2<Float>(-cusp + 2 * cusp * Float($0) / Float(inner), 0) }
        let columns: [SIMD2<Float>] = diverging.reversed().map { [-$0, 0] } + [[-cusp, 1]] + across + [[cusp, 1]] + diverging.map { [$0, 0] }
        let strips: [SIMD2<Float>] = [-1, -0.72, -0.4, 0, 0.4, 0.72, 1].map { [$0, 0] }
        var grids: [(points: MTLBuffer, index: MTLBuffer, count: Int)] = []
        for cols in [columns, strips] {
            var points: [Float] = [], index: [UInt32] = []
            for i in 0..<places { for c in cols { points += [Float(i), c.x, c.y] } }
            for i in 0..<(places - 1) {
                for j in 0..<(cols.count - 1) {
                    let a = UInt32(i * cols.count + j), n = UInt32(cols.count)
                    index += [a, a + 1, a + n, a + 1, a + n + 1, a + n]
                }
            }
            guard let p = device.makeBuffer(bytes: points, length: points.count * 4), let q = device.makeBuffer(bytes: index, length: index.count * 4) else { return nil }
            grids.append((p, q, index.count))
        }
        self.grids = grids

        let t = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .rgba16Float, width: Self.pixels, height: Self.pixels, mipmapped: false)
        t.usage = [.renderTarget, .shaderRead]
        t.storageMode = .private
        maps = (0..<2).compactMap { _ in device.makeTexture(descriptor: t) }
        let length = Int(number("slots")) * places * 32
        past = (0..<3).compactMap { _ in device.makeBuffer(length: length, options: .storageModeShared) }
        guard maps.count == 2, past.count == 3, let table = device.makeBuffer(length: 16) else { return nil }
        self.table = table
        var levels = 1
        while Self.lace >> levels > 0 { levels += 1 }
        guard let foam = try? LowLevelTexture(descriptor: .init(textureType: .type2D, pixelFormat: .rgba8Unorm, width: Self.lace, height: Self.lace, depth: 1,
                                                               mipmapLevelCount: levels, textureUsage: [.shaderRead, .shaderWrite])) else { return nil }
        self.foam = foam
    }

    /// The numbers in one of wake.js's arrays, read where they lie.
    private func bytes(_ name: String) -> (at: UnsafeMutableRawPointer, length: Int)? {
        guard let value = arrays[name]?.jsValueRef, let object = JSValueToObject(context, value, nil), let p = JSObjectGetTypedArrayBytesPtr(context, object, nil) else { return nil }
        return (p, JSObjectGetTypedArrayByteLength(context, object, nil))
    }

    /// Draw the wakes round (x, z), a place in the world, or clear them away (sailing false).
    func draw(_ commands: MTLCommandBuffer, x: Double, z: Double, sailing: Bool) {
        var quiet = true, centre = SIMD2<Float>.zero, now: Float = 0
        turn = (turn + 1) % past.count
        if sailing, let p = bytes("past"), p.length <= past[turn].length { memcpy(past[turn].contents(), p.at, p.length) }
        for (i, size) in [Self.near, Self.far].enumerated() {
            let v = sailing ? (sim.invokeMethod("wakesNear", withArguments: [x, z, Double(size) * 0.7])?.toArray() as? [NSNumber] ?? []).map(\.doubleValue) : []
            let any = v.count == 6 && v[2] > 0
            if !any && blank { continue }
            quiet = quiet && !any
            let pass = MTLRenderPassDescriptor()
            pass.colorAttachments[0].texture = maps[i]
            pass.colorAttachments[0].loadAction = .clear
            pass.colorAttachments[0].clearColor = MTLClearColor(red: 0, green: 0, blue: 0, alpha: 0)
            pass.colorAttachments[0].storeAction = .store
            guard let e = commands.makeRenderCommandEncoder(descriptor: pass) else { continue }
            if any, let sources = bytes("sources"), let trailing = bytes("trails") {
                if v[3] != fresh, let t = bytes("table"), let b = device.makeBuffer(bytes: t.at, length: t.length) { table = b; fresh = v[3] }
                centre = [Float(v[4]), Float(v[5])]
                now = Float(v[0])
                var frame = Frame(at: centre, now: now, size: size, texel: size / Float(Self.pixels))
                e.setVertexBuffer(past[turn], offset: 0, index: 2)
                e.setVertexBuffer(table, offset: 0, index: 3)
                e.setVertexBytes(&frame, length: MemoryLayout<Frame>.stride, index: 4)
                for (k, (state, list, n)) in [(waves, sources, Int(v[1])), (trails, trailing, Int(v[2]))].enumerated() {
                    e.setRenderPipelineState(state)
                    e.setVertexBuffer(grids[k].points, offset: 0, index: 0)
                    e.setVertexBytes(list.at, length: list.length, index: 1)
                    e.drawIndexedPrimitives(type: .triangle, indexCount: grids[k].count, indexType: .uint32, indexBuffer: grids[k].index, indexBufferOffset: 0, instanceCount: n)
                }
            }
            e.endEncoding()
        }
        if quiet && blank { return }
        blank = quiet
        let out = foam.replace(using: commands)
        if let e = commands.makeComputeCommandEncoder() {
            var frame = Frame(at: centre, now: now, size: Self.near, texel: Self.near / Float(Self.lace))
            e.setComputePipelineState(lacing)
            e.setTexture(maps[0], index: 0)
            e.setTexture(out, index: 1)
            e.setBytes(&frame, length: MemoryLayout<Frame>.stride, index: 0)
            e.dispatchThreads(MTLSize(width: Self.lace, height: Self.lace, depth: 1), threadsPerThreadgroup: MTLSize(width: 16, height: 16, depth: 1))
            e.endEncoding()
        }
        if let e = commands.makeBlitCommandEncoder() { e.generateMipmaps(for: out); e.endEncoding() }
    }
}
