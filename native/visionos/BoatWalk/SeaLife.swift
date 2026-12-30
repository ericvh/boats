import CoreGraphics
import Foundation
import JavaScriptCore
import Metal
import RealityKit
import UIKit
import simd

/// The sea life round her: the web page's own animals (src/sail/life.js says who turns up and what they do, sim/life.js hands
/// them over), in its own shapes (src/sail/creature-shapes.js), drawn as src/sail/creatures.js draws them there.
/// Each kind is one mesh with all its animals in it, written every frame by a Metal kernel (LifeKernel.swift): once as they
/// are, which shows what is out of the water, and once for what is under it, laid on the surface and fainter the deeper it is.
/// A kind's meshes and pictures are made the first time one of it turns up. A whale's blow and a splash are puffs of particles.
@MainActor
final class SeaLife {
    /// Hangs on the world, and is moved with the sea: the animals are placed from the sea's centre.
    let group = Entity()
    /// And this stays where the world is: a blow or a splash is left where it was made.
    let spray = Entity()

    private let device: MTLDevice
    private let queue: MTLCommandQueue
    private let kernel: MTLComputePipelineState
    private let radii: MTLBuffer
    private let rings: Int
    private let herd: [MTLBuffer]               // every animal's numbers, written in turn, so that none is changed while the GPU reads it
    private var turn = 0
    private var kinds: [Kind]
    private let stride = 16
    private var time: Float = 0
    private var puffs: [Puff] = []
    private var next = 0

    /// One kind of animal: what sim/life.js says of it, and what draws it once one has turned up.
    private struct Kind {
        var name: String, most: Int, first: Int
        var drawn: Drawn?
        var failed = false
    }
    private struct Drawn {
        var points: Int, corners: Int
        var rest: MTLBuffer
        var over: Flock?, under: Flock?
        var frame: LifeKernel.Frame             // what stays the same of it
    }
    /// All of a kind in one mesh.
    private final class Flock {
        let mesh: LowLevelMesh, entity: ModelEntity
        var shown = -1
        init(mesh: LowLevelMesh, entity: ModelEntity) { self.mesh = mesh; self.entity = entity }
    }
    /// A blow or a splash going on: its emitter, and how long it has left to make more.
    private struct Puff { var entity: Entity, left: Float }

    init?(physics: Physics) {
        guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue(),
              let function = (try? device.makeLibrary(source: LifeKernel.source(near: Wake.near, far: Wake.far, tile: Scenery.rippleTile), options: nil))?.makeFunction(name: "lifeSwim"),
              let kernel = try? device.makeComputePipelineState(function: function) else { return nil }
        let list = LifeKernel.rings(around: Sea.around, reach: Sea.reach)
        guard let about = physics.sim?.invokeMethod("lifeKinds", withArguments: []), about.isObject,
              let rows = about.forProperty("kinds")?.toArray() as? [[Any]],
              let radii = device.makeBuffer(bytes: list, length: list.count * 4) else { return nil }
        let stride = Int(about.forProperty("stride")?.toInt32() ?? 0)
        let kinds: [Kind] = rows.compactMap { r in
            guard r.count == 3, let name = r[0] as? String, let most = r[1] as? NSNumber, let first = r[2] as? NSNumber else { return nil }
            return Kind(name: name, most: most.intValue, first: first.intValue)
        }
        let all = kinds.reduce(0) { max($0, $1.first + $1.most) }
        let herd = (0..<3).compactMap { _ in device.makeBuffer(length: max(1, all * stride * 4), options: .storageModeShared) }
        guard herd.count == 3, !kinds.isEmpty, stride == 16 else { return nil }      // sixteen numbers an animal: LifeKernel's Animal
        self.device = device
        self.queue = queue
        self.kernel = kernel
        self.radii = radii
        self.herd = herd
        self.kinds = kinds
        rings = list.count
        group.name = "sea life"
        spray.name = "blows"
        group.isEnabled = false
        for _ in 0..<8 {
            let e = Entity()
            e.components.set(Self.emitter())
            spray.addChild(e)
            puffs.append(Puff(entity: e, left: 0))
        }
    }

    /// Nothing to see: she is back on her mooring.
    func hide() {
        if group.isEnabled { group.isEnabled = false }
        for i in puffs.indices where puffs[i].left > 0 { puffs[i].left = 0; puffs[i].entity.components[ParticleEmitterComponent.self]?.isEmitting = false }
    }

    /// Draw them. waves, boat, centre: as the sea was just drawn with (Sea.update): its waves, the boat's space to the sea's, and the sea's
    /// centre in the world. eye: yours, in the world. sea: for its wakes, and the map that keeps the water out of her. sky: lights them.
    /// light: how bright the day is, 0...1, for what is seen through the water (it is not lit by the scene's lights).
    /// odd: what a hazard does to the water (OddWater), as the sea was drawn with.
    func update(_ physics: Physics, dt: Float, waves: [SIMD4<Float>], boat: simd_float4x4, centre: SIMD3<Float>, eye: SIMD3<Float>, sea: Sea, sky: Entity, light: Float = 1, odd: [Float] = OddWater.none) {
        guard let sim = physics.sim, let context = sim.context?.jsGlobalContextRef,
              let now = sim.invokeMethod("lifeNow", withArguments: [Double(centre.x), Double(centre.z)])?.toArray() as? [NSNumber], now.count >= kinds.count else { return hide() }
        time = (time + dt).truncatingRemainder(dividingBy: 1000)
        let day = max(0.02, min(1, light))
        group.position = [centre.x, 0, centre.z]
        if !group.isEnabled { group.isEnabled = true }
        let counts = now.prefix(kinds.count).map(\.intValue)
        happen(now.dropFirst(kinds.count).map(\.floatValue), centre: centre, dt: dt)
        guard counts.contains(where: { $0 > 0 }) else {
            for k in kinds { show(k.drawn?.over, 0, of: k.drawn); show(k.drawn?.under, 0, of: k.drawn) }
            return
        }
        // every animal's numbers, as sim/life.js left them
        turn = (turn + 1) % herd.count
        guard let array = sim.invokeMethod("lifeArray", withArguments: [])?.jsValueRef, let object = JSValueToObject(context, array, nil),
              let from = JSObjectGetTypedArrayBytesPtr(context, object, nil) else { return }
        memcpy(herd[turn].contents(), from, min(JSObjectGetTypedArrayByteLength(context, object, nil), herd[turn].length))

        guard let commands = queue.makeCommandBuffer(), let encoder = commands.makeComputeCommandEncoder() else { return }
        var list = waves.isEmpty ? [SIMD4<Float>.zero] : waves
        let map = sea.map, wake = sea.wake
        encoder.setComputePipelineState(kernel)
        encoder.setBytes(&list, length: list.count * MemoryLayout<SIMD4<Float>>.stride, index: 2)
        encoder.setBuffer(sea.hull, offset: 0, index: 4)
        encoder.setBuffer(radii, offset: 0, index: 6)
        var shapes = odd.count == OddWater.count ? odd : OddWater.none
        encoder.setBytes(&shapes, length: OddWater.count * 4, index: 7)
        encoder.setTexture(wake?.maps[0], index: 0)
        encoder.setTexture(wake?.maps[1], index: 1)
        let width = min(kernel.maxTotalThreadsPerThreadgroup, 256)
        for i in kinds.indices {
            let n = min(counts[i], kinds[i].most)
            if n > 0, kinds[i].drawn == nil, !kinds[i].failed {
                kinds[i].drawn = make(kinds[i], sim: sim, context: context, sky: sky)
                kinds[i].failed = kinds[i].drawn == nil
            }
            guard let d = kinds[i].drawn else { continue }
            show(d.over, n, of: d)
            show(d.under, n, of: d)
            guard n > 0 else { continue }
            var frame = d.frame
            frame.count = UInt32(n)
            frame.waves = UInt32(waves.count)
            frame.rings = UInt32(rings); frame.around = UInt32(Sea.around); frame.spacing = 2 * Float.pi / Float(Sea.around)
            frame.wake = wake == nil ? 0 : 1
            frame.time = time
            frame.eye = SIMD4<Float>(eye - [centre.x, 0, centre.z], 0)
            frame.map = [map?.min.x ?? 0, map?.min.y ?? 0, map?.cell ?? 1, map == nil ? 0 : 1]
            frame.mapSize = [Float(map?.nx ?? 0), Float(map?.ny ?? 0), 0, 0]
            frame.toBoat = boat.inverse; frame.fromBoat = boat
            encoder.setBuffer(d.rest, offset: 0, index: 0)
            encoder.setBuffer(herd[turn], offset: kinds[i].first * stride * 4, index: 5)
            for (flock, under) in [(d.over, false), (d.under, true)] {
                guard let flock else { continue }
                frame.under = under ? 1 : 0
                frame.bands = under ? Float(LifeKernel.bands) : 1
                encoder.setBuffer(flock.mesh.replace(bufferIndex: 0, using: commands), offset: 0, index: 1)
                encoder.setBytes(&frame, length: MemoryLayout<LifeKernel.Frame>.stride, index: 3)
                encoder.dispatchThreads(MTLSize(width: d.points * n, height: 1, depth: 1), threadsPerThreadgroup: MTLSize(width: width, height: 1, depth: 1))
                if under, day != lit, var m = flock.entity.model?.materials.first as? UnlitMaterial {
                    m.color.tint = UIColor(white: CGFloat(day), alpha: 1)
                    flock.entity.model?.materials = [m]
                }
            }
        }
        lit = day
        encoder.endEncoding()
        commands.commit()
    }
    private var lit: Float = 1

    /// How many of a kind's animals its mesh draws now: the first so many of its triangles.
    private func show(_ flock: Flock?, _ n: Int, of d: Drawn?) {
        guard let flock, let d, flock.shown != n else { return }
        flock.shown = n
        flock.entity.isEnabled = n > 0
        guard n > 0 else { return }
        flock.mesh.parts.replaceAll([LowLevelMesh.Part(indexCount: n * d.corners, topology: .triangle, bounds: Self.bounds)])
    }
    private static let bounds = BoundingBox(min: [-600, -60, -600], max: [600, 60, 600])

    // MARK: a kind's meshes and pictures

    /// A typed array of the simulator's, as it lies in memory.
    private static func bytes(_ value: JSValue?, _ context: JSGlobalContextRef) -> UnsafeRawBufferPointer? {
        guard let ref = value?.jsValueRef, let object = JSValueToObject(context, ref, nil), let p = JSObjectGetTypedArrayBytesPtr(context, object, nil) else { return nil }
        return UnsafeRawBufferPointer(start: p, count: JSObjectGetTypedArrayByteLength(context, object, nil))
    }

    private func make(_ kind: Kind, sim: JSValue, context: JSGlobalContextRef, sky: Entity) -> Drawn? {
        guard let s = sim.invokeMethod("lifeShape", withArguments: [kind.name]), s.isObject,
              let v = Self.bytes(s.forProperty("v"), context), let i = Self.bytes(s.forProperty("i"), context),
              let rgb = Self.bytes(s.forProperty("rgb"), context), let looks = Self.bytes(s.forProperty("looks"), context) else { return nil }
        let number = { (key: String) -> Float in Float(s.forProperty(key)?.toDouble() ?? 0) }
        let flag = { (key: String) -> Bool in s.forProperty(key)?.toBool() ?? false }
        let points = v.count / 32, corners = i.count / 4, w = Int(number("w")), h = Int(number("h")), n = looks.count / 12
        guard points > 2, corners > 2, w > 0, h > 0, n > 0, rgb.count == w * h * 16, let rest = device.makeBuffer(bytes: v.baseAddress!, length: v.count) else { return nil }
        var frame = LifeKernel.Frame()
        frame.points = UInt32(points)
        frame.long = number("long"); frame.sway = number("sway"); frame.span = number("span"); frame.top = number("top")
        frame.looks = Float(n)
        frame.picture = [Float(w), Float(h), 0, 0]
        let index = Array(i.bindMemory(to: UInt32.self)), colours = Array(rgb.bindMemory(to: Float.self)), hues = Array(looks.bindMemory(to: Float.self))
        var drawn = Drawn(points: points, corners: corners, rest: rest, over: nil, under: nil, frame: frame)

        if !flag("deep"), let image = Self.picture(colours, w, h, hues, bands: 1, clear: 1),
           let texture = try? TextureResource(image: image, options: .init(semantic: .color)) {
            var skin = PhysicallyBasedMaterial()
            skin.baseColor = .init(tint: .white, texture: .init(texture))
            skin.roughness = .init(floatLiteral: flag("dry") ? 0.85 : 0.3)       // feathers, or wet skin
            skin.metallic = 0.0
            skin.faceCulling = .none
            drawn.over = flock(kind, "over", index, points, material: skin)
            if let e = drawn.over?.entity { Scenery.receiveSky(e, from: sky) }
        }
        if !flag("dry"), let image = Self.picture(colours, w, h, hues, bands: LifeKernel.bands, clear: number("clear")),
           let texture = try? TextureResource(image: image, options: .init(semantic: .color)) {
            // not lit: its light is in its picture, with how much of it comes up through the water. Only the faces that look up are drawn
            var ghost = UnlitMaterial()
            ghost.color = .init(tint: UIColor(white: CGFloat(lit), alpha: 1), texture: .init(texture))
            ghost.blending = .transparent(opacity: .init(floatLiteral: 1))
            drawn.under = flock(kind, "under", index, points, material: ghost)
        }
        return drawn.over == nil && drawn.under == nil ? nil : drawn
    }

    private func flock(_ kind: Kind, _ what: String, _ index: [UInt32], _ points: Int, material: any RealityKit.Material) -> Flock? {
        var desc = LowLevelMesh.Descriptor()
        desc.vertexCapacity = points * kind.most
        desc.indexCapacity = index.count * kind.most
        desc.indexType = .uint32
        desc.vertexAttributes = [
            .init(semantic: .position, format: .float3, offset: 0),
            .init(semantic: .normal, format: .float3, offset: 12),
            .init(semantic: .uv0, format: .float2, offset: 24),
        ]
        desc.vertexLayouts = [.init(bufferIndex: 0, bufferStride: 32)]
        guard let mesh = try? LowLevelMesh(descriptor: desc) else { return nil }
        mesh.withUnsafeMutableIndices { raw in
            let out = raw.bindMemory(to: UInt32.self)
            for a in 0..<kind.most { for (j, q) in index.enumerated() { out[a * index.count + j] = q + UInt32(a * points) } }
        }
        mesh.parts.replaceAll([LowLevelMesh.Part(indexCount: index.count, topology: .triangle, bounds: Self.bounds)])
        guard let resource = try? MeshResource(from: mesh) else { return nil }
        let entity = ModelEntity(mesh: resource, materials: [material])
        entity.name = "\(kind.name) \(what)"
        entity.isEnabled = false
        group.addChild(entity)
        return Flock(mesh: mesh, entity: entity)
    }

    /// A kind's picture: its colours (sim/life.js: w by h texels of red, green, blue and light from above), once down for each of
    /// its looks, and once across for each band of depth: bluer and fainter, as the water takes the light (LifeKernel.takes).
    /// With one band it is the animal as it is, out of the water, to be lit by the scene.
    private static func picture(_ rgb: [Float], _ w: Int, _ h: Int, _ looks: [Float], bands: Int, clear: Float) -> CGImage? {
        let n = looks.count / 3, across = w * bands, down = h * n
        var px = [UInt8](repeating: 0, count: across * down * 4)
        let encode = { (c: Float) -> Float in c <= 0.0031308 ? 12.92 * c : 1.055 * pow(c, 1 / 2.4) - 0.055 }
        for b in 0..<bands {
            let through = LifeKernel.murk * pow(Float(b) / Float(max(1, bands - 1)), 2)
            let left = SIMD3<Float>(exp(-LifeKernel.takes.x * through), exp(-LifeKernel.takes.y * through), exp(-LifeKernel.takes.z * through))
            let mean = (left.x + left.y + left.z) / 3, alpha = bands == 1 ? 1 : b == bands - 1 ? 0 : 0.92 * clear * mean
            for l in 0..<n {
                let hue = SIMD3<Float>(looks[l * 3], looks[l * 3 + 1], looks[l * 3 + 2])
                for y in 0..<h {
                    for x in 0..<w {
                        let i = (y * w + x) * 4, o = ((l * h + y) * across + b * w + x) * 4
                        var c = SIMD3<Float>(rgb[i], rgb[i + 1], rgb[i + 2]) * hue
                        if bands > 1 { c = c * rgb[i + 3] * left / max(mean, 0.001) }
                        for k in 0..<3 {
                            let shade: Float = encode(max(0, min(1, c[k]))) * alpha * 255 + 0.5       // alpha is in the colours already, as CoreGraphics has it
                            px[o + k] = UInt8(max(0, min(255, shade)))
                        }
                        px[o + 3] = UInt8(max(0, min(255, alpha * 255 + 0.5)))
                    }
                }
            }
        }
        guard let from = CGDataProvider(data: Data(px) as CFData), let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        let info = bands == 1 ? CGImageAlphaInfo.noneSkipLast : CGImageAlphaInfo.premultipliedLast
        return CGImage(width: across, height: down, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: across * 4, space: space,
                       bitmapInfo: CGBitmapInfo(rawValue: info.rawValue), provider: from, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
    }

    // MARK: blows and splashes

    private static func emitter() -> ParticleEmitterComponent {
        var p = ParticleEmitterComponent()
        p.isEmitting = false
        p.emitterShape = .sphere
        p.birthLocation = .volume
        p.birthDirection = .world
        p.mainEmitter.birthRate = 0
        p.mainEmitter.color = .constant(.single(UIColor(white: 0.96, alpha: 0.55)))
        p.mainEmitter.opacityCurve = .linearFadeOut
        return p
    }

    /// What has happened since the last frame (sim/life.js now): nine numbers each.
    private func happen(_ e: [Float], centre: SIMD3<Float>, dt: Float) {
        for i in puffs.indices where puffs[i].left > 0 {
            puffs[i].left -= dt
            if puffs[i].left <= 0 { puffs[i].entity.components[ParticleEmitterComponent.self]?.isEmitting = false }
        }
        for o in Swift.stride(from: 0, to: e.count - 8, by: 9) {
            let blow = e[o] == 0, at = SIMD3<Float>(e[o + 1] + centre.x, e[o + 2], e[o + 3] + centre.z), size = e[o + 7]
            next = (next + 1) % puffs.count
            let entity = puffs[next].entity
            guard var p = entity.components[ParticleEmitterComponent.self] else { continue }
            entity.position = at
            if blow {       // a whale's breath: mist thrown up, and carried off on the wind
                let v = SIMD3<Float>(e[o + 4], e[o + 5], e[o + 6]), speed = simd_length(v)
                p.emitterShapeSize = .init(repeating: 0.1 + 0.2 * size)
                p.emissionDirection = speed > 0.01 ? v / speed : [0, 1, 0]
                p.speed = speed
                p.speedVariation = speed * 0.3
                p.mainEmitter.spreadingAngle = 0.22
                p.mainEmitter.birthRate = 110 * (0.4 + size)
                p.mainEmitter.lifeSpan = Double(0.5 + 1.1 * size)
                p.mainEmitter.size = 0.12 + 0.3 * size
                p.mainEmitter.acceleration = [0, -1.2, 0]
            } else {        // a splash: drops thrown up and out, which fall back
                let out = e[o + 4], up = e[o + 5]
                p.emitterShapeSize = [0.5 + size * 3, 0.1, 0.5 + size * 3]
                p.emissionDirection = [0, 1, 0]
                p.speed = up * 0.6
                p.speedVariation = up * 0.4
                p.mainEmitter.spreadingAngle = min(1.2, atan2(out, max(up, 0.1)) + 0.3)
                p.mainEmitter.birthRate = 400 * min(1.6, 0.3 + size * 1.5)
                p.mainEmitter.lifeSpan = Double(0.35 + size)
                p.mainEmitter.size = 0.05 + 0.08 * size
                p.mainEmitter.acceleration = [0, -9.8, 0]
            }
            p.isEmitting = true
            entity.components.set(p)
            puffs[next].left = blow ? e[o + 8] : 0.25
        }
    }
}
