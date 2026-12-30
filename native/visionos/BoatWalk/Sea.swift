import Metal
import RealityKit
import simd

/// The sea round you: a disc whose rings widen with distance, so its triangles look the same size everywhere (as
/// sail/sea.js's), moved each frame by the physics' own waves. A Metal kernel (below) writes the surface
/// straight into the mesh on the GPU, so the cost doesn't grow with the JavaScript, which runs without a JIT on the headset.
/// Water inside the boat's footprint goes just below her underside (HullMap), so none shows in her cabins, as the web's mask does.
@MainActor
final class Sea {
    /// The disc's reach: inside the sky dome (radius 600) so the horizon is the sky's.
    static let reach: Float = 560
    static let around = 192

    let entity: ModelEntity
    private let mesh: LowLevelMesh
    private let flat: MTLBuffer                 // each vertex's x, z from the centre
    private let count: Int
    private let spacing: Float
    private let queue: MTLCommandQueue
    private let kernel: MTLComputePipelineState
    private let device: MTLDevice
    private var hull: MTLBuffer                 // HullMap.low, or one empty cell
    private var map: HullMap?
    private let wake: Wake?                     // the boats' waves and foam (Wake.swift)
    private var foam: (mesh: LowLevelMesh, count: Int)?      // the white of them: the middle of the disc again, a hair above the water
    private static let foamReach: Float = 60
    private let gusts: Gusts?                   // the gusts coming over the water (Gusts.swift)
    private var veil: (mesh: LowLevelMesh, entity: ModelEntity)?      // the dark of them: the whole disc again, between the water and the foam

    /// SeaFrame in the kernel: the same fields in the same places.
    private struct Frame {
        var count: UInt32, waves: UInt32, spacing: Float, tile: Float
        var toBoat: simd_float4x4, fromBoat: simd_float4x4
        var mapMin: SIMD2<Float>, mapCell: Float, nx: UInt32, ny: UInt32, hasMap: UInt32
        var wake: UInt32, foam: UInt32
    }

    /// The kernel, compiled when the sea is made (a few milliseconds), so building the app needs no Metal toolchain.
    /// It is sail/sea.js's vertex shader: the physics' own waves summed at each point of the disc, dropping the waves
    /// too short for the mesh where its rings have grown wide. The height and slope at a point are the boat's water.
    private static let source = #"""
#include <metal_stdlib>
using namespace metal;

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

    /// physics: whose boats leave wakes on it (none: a sea without).
    init?(material: some RealityKit.Material, physics: Physics? = nil) {
        guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue(),
              let function = (try? device.makeLibrary(source: "#define WAKE_NEAR float(\(Wake.near))\n#define WAKE_FAR float(\(Wake.far))\n#define GUSTS_ACROSS float(\(Gusts.across))\n" + Self.source, options: nil))?.makeFunction(name: "seaWaves"),
              let kernel = try? device.makeComputePipelineState(function: function) else { return nil }
        self.device = device
        self.queue = queue
        self.kernel = kernel
        guard let none = device.makeBuffer(bytes: [Float(HullMap.dry)], length: 4) else { return nil }
        hull = none
        wake = physics.flatMap { Wake(device: device, physics: $0) }
        gusts = physics.flatMap { Gusts(device: device, physics: $0) }

        // the disc: a centre, then rings each a fixed fraction further out than the last
        let n = Self.around, step = 2 * Float.pi / Float(n), ratio = 1 + step * 0.95
        var points: [SIMD2<Float>] = [.zero], r: Float = 0.6, rings = 0, inner = 0      // inner: the rings the foam's mesh has
        while r < Self.reach {
            for i in 0..<n { points.append([r * cos(Float(i) * step), r * sin(Float(i) * step)]) }
            rings += 1
            if r < Self.foamReach { inner = rings }
            r = max(r * ratio, r + 0.3)
        }
        var indices: [UInt32] = []
        for i in 0..<n { indices += [0, UInt32(1 + (i + 1) % n), UInt32(1 + i)] }
        for k in 0..<(rings - 1) {
            for i in 0..<n {
                let a = UInt32(1 + k * n + i), b = UInt32(1 + k * n + (i + 1) % n), u = UInt32(n)
                indices += [a, b, a + u, b, b + u, a + u]
            }
        }
        count = points.count
        spacing = step
        guard let flat = device.makeBuffer(bytes: points, length: points.count * MemoryLayout<SIMD2<Float>>.stride) else { return nil }
        self.flat = flat

        guard let mesh = Self.mesh(vertices: count, indices: indices[...], reach: Self.reach), let resource = try? MeshResource(from: mesh) else { return nil }
        self.mesh = mesh
        entity = ModelEntity(mesh: resource, materials: [material])
        entity.name = "sea"
        let some = 3 * n + (inner - 1) * n * 6                    // the first rings' triangles come first
        if let wake, let top = Self.mesh(vertices: 1 + inner * n, indices: indices[..<some], reach: Self.foamReach + 5),
           let shape = try? MeshResource(from: top), let picture = try? TextureResource(from: wake.foam) {
            var white = PhysicallyBasedMaterial()
            white.baseColor = .init(tint: .init(red: 0.93, green: 0.96, blue: 0.97, alpha: 1))
            white.roughness = 0.9
            white.blending = .transparent(opacity: .init(scale: 1, texture: .init(picture)))
            white.faceCulling = .none
            let lace = ModelEntity(mesh: shape, materials: [white])
            lace.name = "foam"
            entity.addChild(lace)
            foam = (top, 1 + inner * n)
        }
        if let gusts, let all = Self.mesh(vertices: count, indices: indices[...], reach: Self.reach),
           let shape = try? MeshResource(from: all), let picture = try? TextureResource(from: gusts.picture) {
            var dark = UnlitMaterial(color: .init(red: 0.0, green: 0.012, blue: 0.03, alpha: 1))
            dark.blending = .transparent(opacity: .init(scale: 1, texture: .init(picture)))
            dark.faceCulling = .none
            let shade = ModelEntity(mesh: shape, materials: [dark])
            shade.name = "gusts"
            shade.isEnabled = false
            entity.addChild(shade)
            veil = (all, shade)
            // the veil is drawn before the foam, whichever way you look: the foam stays white over a gust
            let order = ModelSortGroup(depthPass: nil)
            shade.components.set(ModelSortGroupComponent(group: order, order: 0))
            entity.findEntity(named: "foam")?.components.set(ModelSortGroupComponent(group: order, order: 1))
        }
        update(waves: [], boat: matrix_identity_float4x4)
    }

    /// A mesh the kernel can write.
    private static func mesh(vertices: Int, indices: ArraySlice<UInt32>, reach: Float) -> LowLevelMesh? {
        var desc = LowLevelMesh.Descriptor()
        desc.vertexCapacity = vertices
        desc.indexCapacity = indices.count
        desc.indexType = .uint32
        desc.vertexAttributes = [
            .init(semantic: .position, format: .float3, offset: 0),
            .init(semantic: .normal, format: .float3, offset: 12),
            .init(semantic: .tangent, format: .float3, offset: 24),
            .init(semantic: .uv0, format: .float2, offset: 36),
        ]
        desc.vertexLayouts = [.init(bufferIndex: 0, bufferStride: 44)]
        guard let mesh = try? LowLevelMesh(descriptor: desc) else { return nil }
        mesh.withUnsafeMutableIndices { raw in
            let out = raw.bindMemory(to: UInt32.self)
            for (i, v) in indices.enumerated() { out[i] = v }
        }
        mesh.parts.replaceAll([LowLevelMesh.Part(indexCount: indices.count, topology: .triangle,
                                                 bounds: BoundingBox(min: [-reach, -8, -reach], max: [reach, 8, reach]))])
        return mesh
    }

    /// Keep the water out of this boat (nil: no boat).
    func keepOut(_ map: HullMap?) {
        self.map = map
        if let map, let buffer = device.makeBuffer(bytes: map.low, length: map.low.count * 4) { hull = buffer }
    }

    /// Draw the waves: for each, kx, kz, amplitude and its phase at the disc's centre (Physics.waves); none, a flat sea.
    /// boat: the boat's space to the disc's. at: the disc's centre in the world, for the wakes; nil, there are none.
    func update(waves: [SIMD4<Float>], boat: simd_float4x4, at: SIMD2<Double>? = nil) {
        guard let commands = queue.makeCommandBuffer() else { return }
        wake?.draw(commands, x: at?.x ?? 0, z: at?.y ?? 0, sailing: at != nil)
        let gusty = veil != nil && at != nil && (gusts?.draw(commands, x: at?.x ?? 0, z: at?.y ?? 0) ?? false)
        if let veil, veil.entity.isEnabled != gusty { veil.entity.isEnabled = gusty }
        guard let encoder = commands.makeComputeCommandEncoder() else { return commands.commit() }
        var list = waves.isEmpty ? [SIMD4<Float>.zero] : waves
        var frame = Frame(count: UInt32(count), waves: UInt32(waves.count), spacing: spacing, tile: Scenery.rippleTile,
                          toBoat: boat.inverse, fromBoat: boat,
                          mapMin: map?.min ?? .zero, mapCell: map?.cell ?? 1, nx: UInt32(map?.nx ?? 0), ny: UInt32(map?.ny ?? 0),
                          hasMap: map == nil ? 0 : 1, wake: wake == nil || at == nil ? 0 : 1, foam: 0)
        let out = mesh.replace(bufferIndex: 0, using: commands)
        encoder.setComputePipelineState(kernel)
        encoder.setBuffer(flat, offset: 0, index: 0)
        encoder.setBuffer(out, offset: 0, index: 1)
        encoder.setBytes(&list, length: list.count * MemoryLayout<SIMD4<Float>>.stride, index: 2)
        encoder.setBytes(&frame, length: MemoryLayout<Frame>.stride, index: 3)
        encoder.setBuffer(hull, offset: 0, index: 4)
        encoder.setTexture(wake?.maps[0], index: 0)
        encoder.setTexture(wake?.maps[1], index: 1)
        let width = min(kernel.maxTotalThreadsPerThreadgroup, 256)
        encoder.dispatchThreads(MTLSize(width: count, height: 1, depth: 1), threadsPerThreadgroup: MTLSize(width: width, height: 1, depth: 1))
        if let foam {
            frame.count = UInt32(foam.count)
            frame.foam = 1
            encoder.setBuffer(foam.mesh.replace(bufferIndex: 0, using: commands), offset: 0, index: 1)
            encoder.setBytes(&frame, length: MemoryLayout<Frame>.stride, index: 3)
            encoder.dispatchThreads(MTLSize(width: foam.count, height: 1, depth: 1), threadsPerThreadgroup: MTLSize(width: width, height: 1, depth: 1))
        }
        if gusty, let veil {
            frame.count = UInt32(count)
            frame.foam = 2
            encoder.setBuffer(veil.mesh.replace(bufferIndex: 0, using: commands), offset: 0, index: 1)
            encoder.setBytes(&frame, length: MemoryLayout<Frame>.stride, index: 3)
            encoder.dispatchThreads(MTLSize(width: count, height: 1, depth: 1), threadsPerThreadgroup: MTLSize(width: width, height: 1, depth: 1))
        }
        encoder.endEncoding()
        commands.commit()
    }
}

/// The lowest surface of the boat over each spot of her plan, as sail/sea.js's hullMap: water above it is inside her.
/// Made by casting a ray up through her at each cell, against the collision shapes her decks are stood on by.
struct HullMap {
    static let dry: Float = 4                   // nothing overhead
    var min: SIMD2<Float>                       // the corner: t (to starboard), s (forward of the stern)
    var cell: Float
    var nx: Int, ny: Int
    var low: [Float]

    @MainActor
    static func make(_ boat: Entity, in pose: Entity, cell: Float = 0.1) -> HullMap? {
        guard let scene = pose.scene else { return nil }
        let b = boat.visualBounds(relativeTo: pose)
        let min = SIMD2<Float>(b.min.x, -b.max.z), nx = Int(((b.max.x - b.min.x) / cell).rounded(.up)), ny = Int(((b.max.z - b.min.z) / cell).rounded(.up))
        guard nx > 0, ny > 0, nx * ny < 1_000_000 else { return nil }
        let start = b.min.y - 1, length = b.max.y - b.min.y + 2
        var low = [Float](repeating: dry, count: nx * ny)
        for j in 0..<ny {
            for i in 0..<nx {
                let t = min.x + (Float(i) + 0.5) * cell, s = min.y + (Float(j) + 0.5) * cell
                let hits = scene.raycast(origin: [t, start, -s], direction: [0, 1, 0], length: length, query: .nearest, relativeTo: pose)
                if let hit = hits.first { low[j * nx + i] = hit.position.y }
            }
        }
        return HullMap(min: min, cell: cell, nx: nx, ny: ny, low: low)
    }
}
