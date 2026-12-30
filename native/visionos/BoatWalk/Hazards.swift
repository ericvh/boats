import JavaScriptCore
import RealityKit
import UIKit

/// The hazards of the web page's Hazards page: the waterspout, the great wave, the whirlpool, rapids, a volcano, the kraken,
/// the lizard, pirates, skiffs, wakeboard boats, windsurfers, seaweed and ice. (The megalodon and the orcas are sea life: SeaLife.swift.)
///
/// What each does to the boat is the simulator's (src/sail/hazards.js), in the physics. What each looks like is the page's too:
/// its own views of them (hazards-view.js and its friends) run in the simulator on three.js, with nothing to draw on, and what
/// they have built and where it stands is read off each frame (sim/hazards.js, sim/props.js). Here that list is mirrored in
/// RealityKit: a mesh for each shape, made when it first turns up and written again when it has moved its points (the kraken's
/// arms), an entity for each thing, and paint as near the page's as RealityKit's materials come.
///
/// Not the page's: a mesh coloured point by point is coloured face by face here (RealityKit's materials read no colours from
/// a mesh, so each face has a spot of a picture); what the page draws with shaders of its own has plainer stand-ins (the funnel,
/// the smoke); lines (rigging, tow ropes) and the foam of the great wave and the whirlpool are not drawn; and there are no sounds.
@MainActor
final class Hazards {
    let group = Entity()                        // at the sea's centre, as the simulator lists them
    /// What they do to the water just now, for the sea and what lies on it (OddWater).
    private(set) var water = OddWater.none

    private final class Shape {
        var mesh: LowLevelMesh, resource: MeshResource
        var version: Float, points: Int, corners: Int
        var picture: TextureResource?
        init(mesh: LowLevelMesh, resource: MeshResource, version: Float, points: Int, corners: Int) { self.mesh = mesh; self.resource = resource; self.version = version; self.points = points; self.corners = corners }
    }
    private struct Paint: Hashable {
        var material: Int, shape: Int            // shape: whose picture colours it, or -1
        var lit: Bool, clear: Bool
        var rough: Float, r: Float, g: Float, b: Float, opacity: Float, light: Float
    }
    private final class Thing {
        let entity: ModelEntity
        var shape = -1, paint: Paint?, seen = 0
        weak var made: Shape?
        init(_ entity: ModelEntity) { self.entity = entity }
    }
    private var shapes: [Int: Shape] = [:]
    private var things: [Int: Thing] = [:]
    private var paints: [Paint: any RealityKit.Material] = [:]
    private var frame = 0
    private var stride = 28
    private var smoke: (mesh: LowLevelMesh, entity: ModelEntity, picture: TextureResource, count: Int)?
    private var jets: [(entity: Entity, left: Float, at: SIMD3<Float>)] = []
    private static let fan = 8                   // corners round a puff of smoke

    init() {
        group.name = "hazards"
        group.isEnabled = false
        for _ in 0..<12 {
            let e = Entity()
            e.components.set(Self.emitter())
            group.addChild(e)
            jets.append((e, 0, .zero))
        }
    }

    /// Nothing of them is to be seen: no sail, or no hazard.
    func hide() {
        water = OddWater.none
        guard group.isEnabled else { return }
        group.isEnabled = false
        for t in things.values { t.entity.removeFromParent() }
        things.removeAll(); shapes.removeAll(); paints.removeAll()
        for i in jets.indices where jets[i].left > 0 { jets[i].left = 0; jets[i].entity.components[ParticleEmitterComponent.self]?.isEmitting = false }
        smoke?.entity.isEnabled = false
    }

    /// Before the sea is drawn, for `water`. centre: the sea's, in the world. eye: yours. sky: lights them.
    /// light: how bright the day is, 0...1, for what is drawn in its own colours.
    func update(_ physics: Physics, dt: Float, centre: SIMD3<Float>, eye: SIMD3<Float>, sky: Entity, light: Float) {
        guard let sim = physics.sim, let context = sim.context?.jsGlobalContextRef,
              sim.invokeMethod("hazardBusy", withArguments: [])?.toBool() == true else { return hide() }
        let n = Int(sim.invokeMethod("hazardFrame", withArguments: [Double(dt), Double(centre.x), Double(centre.z)])?.toInt32() ?? 0)
        let field = (sim.invokeMethod("hazardField", withArguments: [Double(centre.x), Double(centre.z)])?.toArray() as? [NSNumber])?.map(\.floatValue) ?? []
        water = field.count == OddWater.count ? field : OddWater.none
        group.position = [centre.x, 0, centre.z]
        if !group.isEnabled { group.isEnabled = true; stride = Int(sim.invokeMethod("propStride", withArguments: [])?.toInt32() ?? 28) }
        frame += 1
        let day = max(0.05, min(1, light))
        if n > 0, stride >= 28, let items = Self.bytes(sim.invokeMethod("propArray", withArguments: []), context) {
            let a = items.bindMemory(to: Float.self)
            for i in 0..<min(n, a.count / stride) { place(a, i * stride, sim, context, sky, day) }
        }
        for t in things.values where t.seen != frame && t.entity.isEnabled { t.entity.isEnabled = false }
        puff(sim, context, eye - centre, day)
        spray((sim.invokeMethod("hazardSpray", withArguments: [Double(centre.x), Double(centre.z)])?.toArray() as? [NSNumber])?.map(\.floatValue) ?? [], dt: dt)
    }

    // MARK: the things

    /// One of the list (sim/props.js): which mesh of the page's and which copy of it, its shape and how often that has changed,
    /// its paint, what kind and bits, how rough, its colour and how solid, and where it is.
    private func place(_ a: UnsafeBufferPointer<Float>, _ o: Int, _ sim: JSValue, _ context: JSGlobalContextRef, _ sky: Entity, _ day: Float) {
        let key = Int(a[o]) << 12 | (Int(a[o + 1]) & 4095), bits = Int(a[o + 6]), coloured = bits & 1 != 0, flat = bits & 2 != 0
        let which = Int(a[o + 2]) << 2 | (coloured ? 1 : 0) | (flat ? 2 : 0)
        guard let shape = shape(which, Int(a[o + 2]), a[o + 3], coloured: coloured, flat: flat, sim, context) else { return }
        let lit = a[o + 5] == 1, clear = bits & 8 != 0
        let paint = Paint(material: Int(a[o + 4]), shape: coloured ? which : -1, lit: lit, clear: clear, rough: a[o + 7], r: a[o + 8], g: a[o + 9], b: a[o + 10],
                          opacity: clear ? (a[o + 11] * 24).rounded() / 24 : 1, light: lit ? 1 : (day * 16).rounded() / 16)
        let thing: Thing
        if let t = things[key] { thing = t } else {
            let e = ModelEntity()
            e.components.set(ImageBasedLightReceiverComponent(imageBasedLight: sky))
            group.addChild(e)
            thing = Thing(e)
            things[key] = thing
        }
        if thing.shape != which || thing.paint != paint || thing.made !== shape {
            thing.entity.model = ModelComponent(mesh: shape.resource, materials: [material(paint, shape.picture)])
            thing.shape = which; thing.paint = paint; thing.made = shape
        }
        let m = simd_float4x4(SIMD4(a[o + 12], a[o + 13], a[o + 14], a[o + 15]), SIMD4(a[o + 16], a[o + 17], a[o + 18], a[o + 19]),
                              SIMD4(a[o + 20], a[o + 21], a[o + 22], a[o + 23]), SIMD4(a[o + 24], a[o + 25], a[o + 26], a[o + 27]))
        thing.entity.transform = Transform(matrix: m)
        thing.seen = frame
        if !thing.entity.isEnabled { thing.entity.isEnabled = true }
    }

    /// three.js keeps colours as light; UIKit wants them as a screen has them.
    private static func screen(_ c: Float) -> CGFloat {
        let x = max(0, min(1, c))
        return CGFloat(x <= 0.0031308 ? 12.92 * x : 1.055 * pow(x, 1 / 2.4) - 0.055)
    }

    private func material(_ p: Paint, _ picture: TextureResource?) -> any RealityKit.Material {
        if let m = paints[p] { return m }
        let made: any RealityKit.Material
        if p.lit {
            var m = PhysicallyBasedMaterial()
            let tint = UIColor(red: Self.screen(p.r), green: Self.screen(p.g), blue: Self.screen(p.b), alpha: 1)
            if let picture { m.baseColor = .init(tint: tint, texture: .init(picture)) } else { m.baseColor = .init(tint: tint) }
            m.roughness = .init(floatLiteral: max(0.05, min(1, p.rough)))
            m.metallic = 0.0
            m.faceCulling = .none                // mirrored copies turn their faces inside out, and many are seen from both sides
            if p.clear && p.opacity < 0.99 { m.blending = .transparent(opacity: .init(floatLiteral: p.opacity)) }
            made = m
        } else {
            var m = UnlitMaterial()
            let tint = UIColor(red: Self.screen(p.r * p.light), green: Self.screen(p.g * p.light), blue: Self.screen(p.b * p.light), alpha: 1)
            if let picture { m.color = .init(tint: tint, texture: .init(picture)) } else { m.color = .init(tint: tint) }
            m.faceCulling = .none
            if p.clear && p.opacity < 0.99 { m.blending = .transparent(opacity: .init(floatLiteral: p.opacity)) }
            made = m
        }
        if paints.count > 600 { paints.removeAll() }      // a thing that fades has a paint for each step of its fading
        paints[p] = made
        return made
    }

    /// A typed array of the simulator's, as it lies in memory.
    private static func bytes(_ value: JSValue?, _ context: JSGlobalContextRef) -> UnsafeRawBufferPointer? {
        guard let value, value.isObject, let ref = value.jsValueRef, let object = JSValueToObject(context, ref, nil), let p = JSObjectGetTypedArrayBytesPtr(context, object, nil) else { return nil }
        return UnsafeRawBufferPointer(start: p, count: JSObjectGetTypedArrayByteLength(context, object, nil))
    }

    /// A shape of the page's as a mesh: made when it first turns up, written again when its points have moved.
    /// coloured or flat: every face has corners of its own, for its own spot of the picture or its own normal.
    private func shape(_ key: Int, _ id: Int, _ version: Float, coloured: Bool, flat: Bool, _ sim: JSValue, _ context: JSGlobalContextRef) -> Shape? {
        if let s = shapes[key], s.version == version { return s }
        guard let g = sim.invokeMethod("propShape", withArguments: [id]), g.isObject,
              let pos = Self.bytes(g.forProperty("position"), context)?.bindMemory(to: Float.self),
              let nor = Self.bytes(g.forProperty("normal"), context)?.bindMemory(to: Float.self), nor.count >= pos.count else { return shapes[key] }
        let index = Self.bytes(g.forProperty("index"), context)?.bindMemory(to: UInt32.self)
        let colour = coloured ? Self.bytes(g.forProperty("color"), context)?.bindMemory(to: Float.self) : nil
        let all = index?.count ?? pos.count / 3, first = min(max(0, Int(g.forProperty("first")?.toInt32() ?? 0)), all), asked = Int(g.forProperty("count")?.toInt32() ?? -1)
        let corners = (asked < 0 ? all - first : min(asked, all - first)) / 3 * 3, most = pos.count / 3
        guard corners >= 3, most >= 3 else { return shapes[key] }
        let corner = { (k: Int) -> Int in min(most - 1, index.map { Int($0[first + k]) } ?? first + k) }
        let point = { (i: Int) -> SIMD3<Float> in [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]] }
        let split = coloured || flat, points = split ? corners : most, faces = corners / 3
        let wide = max(1, Int(Float(faces).squareRoot().rounded(.up))), tall = (faces + wide - 1) / wide

        var shape = shapes[key]
        if shape == nil || shape!.points != points || shape!.corners != corners {
            var desc = LowLevelMesh.Descriptor()
            desc.vertexCapacity = points
            desc.indexCapacity = corners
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
                for k in 0..<corners { out[k] = UInt32(split ? k : corner(k)) }
            }
            mesh.parts.replaceAll([LowLevelMesh.Part(indexCount: corners, topology: .triangle, bounds: BoundingBox(min: [-1, -1, -1], max: [1, 1, 1]))])
            guard let resource = try? MeshResource(from: mesh) else { return nil }
            let fresh = Shape(mesh: mesh, resource: resource, version: version, points: points, corners: corners)
            if let colour, colour.count >= pos.count {       // a spot of a picture for each face: the mean of its corners' colours
                var px = [UInt8](repeating: 255, count: wide * tall * 4)
                for f in 0..<faces {
                    var c = SIMD3<Float>.zero
                    for k in 0..<3 { let i = corner(f * 3 + k); c += [colour[i * 3], colour[i * 3 + 1], colour[i * 3 + 2]] }
                    for k in 0..<3 { px[f * 4 + k] = UInt8(max(0, min(255, Self.screen(c[k] / 3) * 255 + 0.5))) }
                }
                if let from = CGDataProvider(data: Data(px) as CFData), let space = CGColorSpace(name: CGColorSpace.sRGB),
                   let image = CGImage(width: wide, height: tall, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: wide * 4, space: space,
                                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue), provider: from, decode: nil, shouldInterpolate: false, intent: .defaultIntent) {
                    fresh.picture = try? TextureResource(image: image, options: .init(semantic: .color, mipmapsMode: .none))
                }
            }
            shapes[key] = fresh
            shape = fresh
        }
        guard let shape else { return nil }
        var low = SIMD3<Float>(repeating: .greatestFiniteMagnitude), high = -low
        shape.mesh.withUnsafeMutableBytes(bufferIndex: 0) { raw in
            let out = raw.bindMemory(to: Float.self)
            guard out.count >= points * 8 else { return }
            if split {
                for f in 0..<faces {
                    let i = [corner(f * 3), corner(f * 3 + 1), corner(f * 3 + 2)], p = [point(i[0]), point(i[1]), point(i[2])]
                    var face = simd_cross(p[1] - p[0], p[2] - p[0])
                    let size = simd_length(face)
                    face = size > 1e-12 ? face / size : [0, 1, 0]
                    let u = (Float(f % wide) + 0.5) / Float(wide), v = 1 - (Float(f / wide) + 0.5) / Float(tall)      // a picture's v runs up
                    for k in 0..<3 {
                        let at = (f * 3 + k) * 8, n: SIMD3<Float> = flat ? face : [nor[i[k] * 3], nor[i[k] * 3 + 1], nor[i[k] * 3 + 2]]
                        out[at] = p[k].x; out[at + 1] = p[k].y; out[at + 2] = p[k].z
                        out[at + 3] = n.x; out[at + 4] = n.y; out[at + 5] = n.z
                        out[at + 6] = u; out[at + 7] = v
                        low = simd_min(low, p[k]); high = simd_max(high, p[k])
                    }
                }
            } else {
                for i in 0..<points {
                    let p = point(i), at = i * 8
                    out[at] = p.x; out[at + 1] = p.y; out[at + 2] = p.z
                    out[at + 3] = nor[i * 3]; out[at + 4] = nor[i * 3 + 1]; out[at + 5] = nor[i * 3 + 2]
                    out[at + 6] = 0; out[at + 7] = 0
                    low = simd_min(low, p); high = simd_max(high, p)
                }
            }
        }
        if low.x <= high.x { shape.mesh.parts.replaceAll([LowLevelMesh.Part(indexCount: corners, topology: .triangle, bounds: BoundingBox(min: low - 0.5, max: high + 0.5))]) }
        shape.version = version
        return shape
    }

    // MARK: smoke

    /// Smoke, ash, steam and spindrift: the page's own puffs (hazards-view.js Smoke), each a round patch that faces you, solid in
    /// its middle and nothing at its edge. Their colours change as they fade, so their picture, a spot for each, is made again each frame.
    private func puff(_ sim: JSValue, _ context: JSGlobalContextRef, _ eye: SIMD3<Float>, _ day: Float) {
        guard let s = sim.invokeMethod("hazardSmoke", withArguments: []), s.isObject,
              let at = Self.bytes(s.forProperty("at"), context)?.bindMemory(to: Float.self), let tone = Self.bytes(s.forProperty("tone"), context)?.bindMemory(to: Float.self),
              at.count >= 4, tone.count >= at.count else { smoke?.entity.isEnabled = false; return }
        let n = at.count / 4, fan = Self.fan, each = fan + 1
        var px = [UInt8](repeating: 0, count: n * 2 * 4), any = false
        for i in 0..<n {
            let a = max(0, min(1, tone[i * 4 + 3] * 0.9))
            guard a > 0.004 else { continue }
            any = true
            for k in 0..<3 { px[i * 4 + k] = UInt8(max(0, min(255, Self.screen(tone[i * 4 + k] * day) * CGFloat(a) * 255 + 0.5))) }      // alpha is in the colours already, as CoreGraphics has it
            px[i * 4 + 3] = UInt8(a * 255 + 0.5)
        }
        guard any, let from = CGDataProvider(data: Data(px) as CFData), let space = CGColorSpace(name: CGColorSpace.sRGB),
              let image = CGImage(width: n, height: 2, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: n * 4, space: space,
                                  bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue), provider: from, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
        else { smoke?.entity.isEnabled = false; return }
        if smoke == nil || smoke!.count != n {
            smoke?.entity.removeFromParent()
            smoke = nil
            var desc = LowLevelMesh.Descriptor()
            desc.vertexCapacity = n * each
            desc.indexCapacity = n * fan * 3
            desc.indexType = .uint32
            desc.vertexAttributes = [
                .init(semantic: .position, format: .float3, offset: 0),
                .init(semantic: .normal, format: .float3, offset: 12),
                .init(semantic: .uv0, format: .float2, offset: 24),
            ]
            desc.vertexLayouts = [.init(bufferIndex: 0, bufferStride: 32)]
            guard let mesh = try? LowLevelMesh(descriptor: desc), let picture = try? TextureResource(image: image, options: .init(semantic: .color, mipmapsMode: .none)) else { return }
            mesh.withUnsafeMutableIndices { raw in
                let out = raw.bindMemory(to: UInt32.self)
                for i in 0..<n { for k in 0..<fan { let o = (i * fan + k) * 3, c = UInt32(i * each); out[o] = c; out[o + 1] = c + 1 + UInt32(k); out[o + 2] = c + 1 + UInt32((k + 1) % fan) } }
            }
            mesh.parts.replaceAll([LowLevelMesh.Part(indexCount: n * fan * 3, topology: .triangle, bounds: BoundingBox(min: [-3000, -50, -3000], max: [3000, 1500, 3000]))])
            guard let resource = try? MeshResource(from: mesh) else { return }
            var m = UnlitMaterial()
            m.color = .init(tint: .white, texture: .init(picture))
            m.blending = .transparent(opacity: .init(floatLiteral: 1))
            m.faceCulling = .none
            let e = ModelEntity(mesh: resource, materials: [m])
            e.name = "smoke"
            group.addChild(e)
            smoke = (mesh, e, picture, n)
        } else if let smoke {
            try? smoke.picture.replace(withImage: image, options: .init(semantic: .color, mipmapsMode: .none))
        }
        guard let smoke else { return }
        smoke.mesh.withUnsafeMutableBytes(bufferIndex: 0) { raw in
            let out = raw.bindMemory(to: Float.self)
            guard out.count >= n * each * 8 else { return }
            for i in 0..<n {
                let c = SIMD3<Float>(at[i * 4], at[i * 4 + 1], at[i * 4 + 2]), size = px[i * 4 + 3] == 0 ? 0 : at[i * 4 + 3], u = (Float(i) + 0.5) / Float(n)
                var to = eye - c
                let far = simd_length(to)
                to = far > 0.01 ? to / far : [0, 0, 1]
                var right = simd_cross([0, 1, 0], to)
                let flat = simd_length(right)
                right = flat > 0.01 ? right / flat : [1, 0, 0]
                let up = simd_cross(to, right)
                for k in 0..<each {
                    let o = (i * each + k) * 8, turn = Float(k - 1) / Float(fan) * 2 * .pi
                    let p = k == 0 ? c : c + (right * cos(turn) + up * sin(turn)) * size
                    out[o] = p.x; out[o + 1] = p.y; out[o + 2] = p.z
                    out[o + 3] = to.x; out[o + 4] = to.y; out[o + 5] = to.z
                    out[o + 6] = u; out[o + 7] = k == 0 ? 0.75 : 0.25      // the picture's top row has each puff's colour, its bottom row nothing
                }
            }
        }
        if !smoke.entity.isEnabled { smoke.entity.isEnabled = true }
    }

    // MARK: spray

    private static func emitter() -> ParticleEmitterComponent {
        var p = ParticleEmitterComponent()
        p.isEmitting = false
        p.emitterShape = .sphere
        p.birthLocation = .volume
        p.birthDirection = .world
        p.emissionDirection = [0, 1, 0]
        p.mainEmitter.birthRate = 0
        p.mainEmitter.color = .constant(.single(UIColor(white: 0.96, alpha: 0.6)))
        p.mainEmitter.opacityCurve = .linearFadeOut
        return p
    }

    /// The spray and mist the views throw, gathered by where it is thrown (sim/hazards.js spray): eleven numbers for each place:
    /// mist or drops, where, how far round that, how many this frame, how fast out and up, their size, and how long they last.
    private func spray(_ e: [Float], dt: Float) {
        for i in jets.indices where jets[i].left > 0 {
            jets[i].left -= dt
            if jets[i].left <= 0 { jets[i].entity.components[ParticleEmitterComponent.self]?.isEmitting = false }
        }
        for o in Swift.stride(from: 0, to: e.count - 10, by: 11) {
            let mist = e[o] == 1, at = SIMD3<Float>(e[o + 1], e[o + 2], e[o + 3]), round = e[o + 4], many = e[o + 5], out = e[o + 6], up = e[o + 7], size = e[o + 8], life = e[o + 9]
            // the jet that is throwing there already, or one that is idle
            let i = jets.firstIndex { $0.left > 0 && simd_distance($0.at, at) < round + 8 } ?? jets.firstIndex { $0.left <= 0 }
            guard let i, var p = jets[i].entity.components[ParticleEmitterComponent.self] else { continue }
            jets[i].entity.position = at
            p.emitterShapeSize = [max(0.3, round), 0.2, max(0.3, round)]
            p.speed = max(0.2, simd_length(SIMD2(out, up)))
            p.speedVariation = p.speed * 0.4
            p.mainEmitter.spreadingAngle = min(1.4, atan2(abs(out), max(abs(up), 0.1)) + 0.25)
            p.mainEmitter.birthRate = min(900, many / max(dt, 1 / 120))
            p.mainEmitter.lifeSpan = Double(max(0.3, min(4, life)))
            p.mainEmitter.size = max(0.04, min(1.5, size * (mist ? 0.5 : 0.12)))
            p.mainEmitter.acceleration = mist ? [0, -0.6, 0] : [0, -9.8, 0]
            p.isEmitting = true
            jets[i].entity.components.set(p)
            jets[i].left = 0.2
            jets[i].at = at
        }
    }
}
