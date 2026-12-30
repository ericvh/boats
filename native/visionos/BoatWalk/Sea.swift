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
    private(set) var hull: MTLBuffer            // HullMap.low, or one empty cell. SeaLife.swift lays what is under the water on this sea, and reads these three
    private(set) var map: HullMap?
    let wake: Wake?                             // the boats' waves and foam (Wake.swift)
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

    /// physics: whose boats leave wakes on it (none: a sea without).
    init?(material: some RealityKit.Material, physics: Physics? = nil) {
        guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue(),
              let function = (try? device.makeLibrary(source: "#define WAKE_NEAR float(\(Wake.near))\n#define WAKE_FAR float(\(Wake.far))\n#define GUSTS_ACROSS float(\(Gusts.across))\n" + SeaKernel.source, options: nil))?.makeFunction(name: "seaWaves"),
              let kernel = try? device.makeComputePipelineState(function: function) else { return nil }
        self.device = device
        self.queue = queue
        self.kernel = kernel
        guard let none = device.makeBuffer(bytes: [Float(HullMap.dry)], length: 4) else { return nil }
        hull = none
        wake = physics.flatMap { Wake(device: device, physics: $0) }
        gusts = physics.flatMap { Gusts(device: device, physics: $0) }

        // the disc: a centre, then rings each a fixed fraction further out than the last (LifeKernel.rings has the same: keep them alike)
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
    /// odd: what a hazard does to the water (OddWater), about the disc's centre.
    func update(waves: [SIMD4<Float>], boat: simd_float4x4, at: SIMD2<Double>? = nil, odd: [Float] = OddWater.none) {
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
        var shapes = odd.count == OddWater.count ? odd : OddWater.none
        encoder.setBytes(&shapes, length: OddWater.count * 4, index: 5)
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
