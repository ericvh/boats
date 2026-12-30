import CoreGraphics
import Foundation
import ImageIO
import RealityKit

/// The sky, the sun and the sea round the boat, and loading a boat ready to be stood on.
@MainActor
enum Scenery {
    /// A clear sky: deep blue overhead, pale at the horizon, dark sea-blue below it.
    /// Equirectangular, so it serves both as the dome and as the light the boat reflects.
    static func skyImage(width: Int = 1024, height: Int = 512, _ time: Daylight = .day) -> CGImage? {
        let space = CGColorSpace(name: CGColorSpace.sRGB)!
        guard let ctx = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                                  space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        let zenith = time.zenith, horizon = time.horizon, below = time.below
        for row in 0..<height {
            // row 0 is the top of the image (straight up); elevation from +90° to -90°
            let elevation = 90 - 180 * (Float(row) + 0.5) / Float(height)
            let c: SIMD3<Float>
            if elevation >= 0 {
                let k = pow(elevation / 90, 0.45)
                c = horizon + (zenith - horizon) * k
            } else {
                let k = min(1, -elevation / 12)
                c = horizon + (below - horizon) * k
            }
            ctx.setFillColor(red: CGFloat(c.x), green: CGFloat(c.y), blue: CGFloat(c.z), alpha: 1)
            // CGContext's origin is bottom left
            ctx.fill(CGRect(x: 0, y: height - row - 1, width: width, height: 1))
        }
        if time.stars > 0 {
            // the same stars each night: scattered evenly over the sky, drawn wider towards the top of the picture, where it is stretched
            var seed: UInt64 = 0x9E3779B97F4A7C15
            func next() -> Float {
                seed = seed &* 6364136223846793005 &+ 1442695040888963407
                return Float(seed >> 40) / Float(1 << 24)
            }
            for _ in 0..<time.stars {
                let up: Float = asin(next()), along: Float = next(), bright: Float = 0.35 + 0.65 * pow(next(), 3), blue: Float = 0.9 + 0.1 * next()
                let y = CGFloat(0.5 + up / Float.pi) * CGFloat(height), x = CGFloat(along) * CGFloat(width)
                let wide = CGFloat(1 / max(0.12, cos(up))), size: CGFloat = bright > 0.8 ? 1.6 : 1.1
                ctx.setFillColor(red: 1, green: 1, blue: CGFloat(blue), alpha: CGFloat(bright))
                ctx.fillEllipse(in: CGRect(x: x - size * wide / 2, y: y - size / 2, width: size * wide, height: size))
            }
        }
        return ctx.makeImage()
    }

    /// Hang the sky, the sun and the image-based light on `world`.
    static func dress(_ world: Entity) async {
        guard let image = skyImage() else { return }

        if let texture = try? await TextureResource(image: image, options: .init(semantic: .color)) {
            var mat = UnlitMaterial()
            mat.color = .init(tint: .white, texture: .init(texture))
            let dome = ModelEntity(mesh: .generateSphere(radius: 600), materials: [mat])
            dome.name = "sky"
            dome.scale = [-1, 1, 1]           // turn it inside out, to be seen from within
            world.addChild(dome)
        }

        if let environment = try? await EnvironmentResource(equirectangular: image) {
            world.components.set(ImageBasedLightComponent(source: .single(environment), intensityExponent: 0.6))
        }

        let sun = DirectionalLight()
        sun.name = "sun"
        sun.light.intensity = 4200
        sun.light.color = .init(red: 1, green: 0.96, blue: 0.9, alpha: 1)
        sun.shadow = DirectionalLightComponent.Shadow(maximumDistance: 30, depthBias: 1.5)
        sun.look(at: .zero, from: sunFrom, relativeTo: world)
        world.addChild(sun)
    }

    /// The times of day the Place page offers, and how each is lit: the sky's colours overhead, at the horizon and below it,
    /// how many stars, the sun (or at night the moon): its light, colour and where it stands, and how bright the sky's own light is.
    struct Daylight {
        var zenith: SIMD3<Float>, horizon: SIMD3<Float>, below: SIMD3<Float>
        var stars = 0
        var sun: Float, colour: SIMD3<Float>, from: SIMD3<Float>
        var glow: Float                          // the sky's light on her, as a power of two
        static let day = Daylight(zenith: [0.22, 0.42, 0.74], horizon: [0.78, 0.86, 0.92], below: [0.10, 0.20, 0.27], sun: 4200, colour: [1, 0.96, 0.9], from: [6, 9, 4], glow: 0.6)
        static let dawn = Daylight(zenith: [0.24, 0.36, 0.62], horizon: [0.96, 0.72, 0.56], below: [0.10, 0.16, 0.22], sun: 1900, colour: [1, 0.78, 0.6], from: [12, 2.2, 1], glow: -0.2)
        static let dusk = Daylight(zenith: [0.16, 0.22, 0.46], horizon: [0.95, 0.52, 0.34], below: [0.07, 0.10, 0.16], sun: 1500, colour: [1, 0.62, 0.42], from: [-12, 1.8, 1], glow: -0.6)
        static let night = Daylight(zenith: [0.006, 0.010, 0.030], horizon: [0.030, 0.045, 0.080], below: [0.008, 0.014, 0.022], stars: 1400, sun: 260, colour: [0.72, 0.82, 1], from: [-5, 8, -6], glow: -3.2)
        static func named(_ name: String) -> Daylight {
            switch name { case "dawn": dawn; case "dusk": dusk; case "night": night; default: day }
        }
    }

    /// Light her as at another time of day: the sky's picture and the light it gives, and the sun. A picture all round
    /// (surround) keeps its own daylight, though the boat is lit by this.
    @MainActor
    static func light(_ world: Entity, as name: String) async {
        let time = Daylight.named(name)
        guard let image = skyImage(time) else { return }
        if let dome = world.children.first(where: { $0.name == "sky" }) as? ModelEntity,
           let texture = try? await TextureResource(image: image, options: .init(semantic: .color)) {
            var mat = UnlitMaterial()
            mat.color = .init(tint: .white, texture: .init(texture))
            dome.model?.materials = [mat]
        }
        if let environment = try? await EnvironmentResource(equirectangular: image) {
            world.components.set(ImageBasedLightComponent(source: .single(environment), intensityExponent: time.glow))
        }
        if let sun = world.children.first(where: { $0.name == "sun" }), var lamp = sun.components[DirectionalLightComponent.self] {
            lamp.intensity = time.sun
            lamp.color = .init(red: CGFloat(time.colour.x), green: CGFloat(time.colour.y), blue: CGFloat(time.colour.z), alpha: 1)
            sun.components.set(lamp)
            if world.children.first(where: { $0.name == "surroundings" }) == nil { sun.look(at: .zero, from: time.from, relativeTo: world) }      // a picture has put the sun where it has it
        }
    }

    /// The sun of the drawn sky: high on the starboard quarter of a boat heading north.
    static let sunFrom: SIMD3<Float> = [6, 9, 4]

    /// A picture all round in place of the drawn sky and land, as the web page's src/sail/skybox.js has it: one of its own
    /// pictures (src/sail/skybox/<id>.jpg, in the app as they are), the upper half of the view all round with north at its middle
    /// and its bottom row at the waterline. It hangs on `world` as "surroundings", inside the drawn sky, which still shows below
    /// the horizon, and the sun goes where the picture has it (bearing and height, degrees). nil takes it away again.
    /// The light the boat reflects stays the drawn sky's.
    @discardableResult
    static func surround(_ world: Entity, with picture: (id: String, sun: SIMD2<Float>)?) async -> Entity? {
        let sun = world.children.first { $0.name == "sun" }
        var dome: ModelEntity?
        if let picture, let url = Bundle.main.url(forResource: picture.id, withExtension: "jpg", subdirectory: "skybox"),
           let source = CGImageSourceCreateWithURL(url as CFURL, nil), let image = CGImageSourceCreateImageAtIndex(source, 0, nil),
           let texture = try? await TextureResource(image: image, options: .init(semantic: .color)), let mesh = half(radius: 590) {
            var mat = UnlitMaterial()
            mat.color = .init(tint: .white, texture: .init(texture))
            dome = ModelEntity(mesh: mesh, materials: [mat])
            dome?.name = "surroundings"
            let b = picture.sun.x * .pi / 180, h = picture.sun.y * .pi / 180
            sun?.look(at: .zero, from: SIMD3<Float>(sin(b) * cos(h), sin(h), -cos(b) * cos(h)) * 12, relativeTo: world)
        } else {
            sun?.look(at: .zero, from: sunFrom, relativeTo: world)
        }
        for old in world.children.filter({ $0.name == "surroundings" }) { old.removeFromParent() }
        if let dome {
            if let sky = world.children.first(where: { $0.name == "sky" }) { dome.position = [sky.position.x, 0, sky.position.z] }
            world.addChild(dome)
        }
        return dome
    }

    /// The upper half of a ball seen from inside, for a picture of all that is round: across the picture is the bearing, from
    /// south through west, north (the picture's middle) and east to south again; up it, the height from the horizon to overhead.
    /// The world's x is east and its z south, as the physics has them.
    static func half(radius: Float) -> MeshResource? {
        let around = 96, up = 24
        var points: [SIMD3<Float>] = [], uv: [SIMD2<Float>] = [], indices: [UInt32] = []
        for j in 0...up {
            let h = Float(j) / Float(up) * .pi / 2
            for i in 0...around {
                let b = (Float(i) / Float(around) * 2 - 1) * .pi
                points.append(SIMD3<Float>(sin(b) * cos(h), sin(h), -cos(b) * cos(h)) * radius)
                uv.append([Float(i) / Float(around), Float(j) / Float(up)])
            }
        }
        for j in 0..<up {
            for i in 0..<around {
                let a = UInt32(j * (around + 1) + i), b = a + 1, c = a + UInt32(around + 1), d = c + 1
                indices += [a, b, c, b, d, c, a, c, b, b, c, d]         // both ways round, so that whichever faces in is seen
            }
        }
        var desc = MeshDescriptor(name: "surroundings")
        desc.positions = MeshBuffer(points)
        desc.textureCoordinates = MeshBuffer(uv)
        desc.primitives = .triangles(indices)
        return try? MeshResource.generate(from: [desc])
    }

    /// Metres one tile of ripples covers. The sea is moved in whole tiles to keep up with the boat, so the ripples stay put.
    static let rippleTile: Float = 12
    static let seaSize: Float = 1100

    /// The water: dark, glossy, with ripples to show her going through it. Sea.swift makes the waves; this is the flat
    /// plane at the waterline used if it can't (no Metal).
    static func sea() async -> Entity {
        let mat = await seaMaterial()
        if let sea = Sea(material: mat) { return sea.entity }
        var plain = mat
        let repeats = seaSize / rippleTile
        plain.textureCoordinateTransform = .init(offset: .zero, scale: [repeats, repeats], rotation: 0)
        let sea = ModelEntity(mesh: .generatePlane(width: seaSize, depth: seaSize), materials: [plain])
        sea.name = "sea"
        return sea
    }

    /// The sea's material; its ripple normal map repeats once every rippleTile metres of the mesh's uv (Sea.swift's are in tiles).
    static func seaMaterial() async -> PhysicallyBasedMaterial {
        var mat = PhysicallyBasedMaterial()
        mat.baseColor = .init(tint: .init(red: 0.03, green: 0.13, blue: 0.19, alpha: 1))
        mat.roughness = 0.12
        mat.metallic = 0.0
        mat.clearcoat = .init(floatLiteral: 1)
        mat.clearcoatRoughness = .init(floatLiteral: 0.05)
        if let image = rippleImage(), let tex = try? await TextureResource(image: image, options: .init(semantic: .normal)) {
            mat.normal = .init(texture: .init(tex))
        }
        mat.faceCulling = .none                       // a wave's back can face you, close to the water
        return mat
    }

    /// A tileable normal map of small crossing waves: whole numbers of waves across the tile, so its edges meet.
    static func rippleImage(size: Int = 256) -> CGImage? {
        let waves: [(kx: Float, ky: Float, a: Float, phase: Float)] = [
            (3, 1, 1.0, 0.3), (-2, 4, 0.8, 1.7), (5, -3, 0.5, 2.9), (1, 6, 0.45, 0.8), (-7, 2, 0.3, 4.1),
            (9, 5, 0.22, 5.3), (-4, -9, 0.2, 2.2), (12, -2, 0.14, 0.5), (3, 13, 0.12, 3.6), (-14, 7, 0.1, 1.1),
        ]
        var px = [UInt8](repeating: 255, count: size * size * 4)
        let n = Float(size), strength: Float = 0.06
        for y in 0..<size {
            for x in 0..<size {
                var dx: Float = 0, dy: Float = 0
                for w in waves {
                    let k = 2 * Float.pi / n, arg = k * (w.kx * Float(x) + w.ky * Float(y)) + w.phase
                    let slope = w.a * cos(arg) * k * n * strength / Float(waves.count)
                    dx += slope * w.kx / 4; dy += slope * w.ky / 4
                }
                let nrm = simd_normalize(SIMD3<Float>(-dx, -dy, 1))
                let i = (y * size + x) * 4
                px[i] = UInt8(max(0, min(255, (nrm.x * 0.5 + 0.5) * 255)))
                px[i + 1] = UInt8(max(0, min(255, (nrm.y * 0.5 + 0.5) * 255)))
                px[i + 2] = UInt8(max(0, min(255, (nrm.z * 0.5 + 0.5) * 255)))
            }
        }
        let space = CGColorSpaceCreateDeviceRGB()
        return px.withUnsafeMutableBytes { buf in
            CGContext(data: buf.baseAddress, width: size, height: size, bitsPerComponent: 8, bytesPerRow: size * 4,
                      space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)?.makeImage()
        }
    }

    /// Light every model under `entity` with the sky.
    static func receiveSky(_ entity: Entity, from world: Entity) {
        entity.components.set(ImageBasedLightReceiverComponent(imageBasedLight: world))
        for child in entity.children { receiveSky(child, from: world) }
    }

    /// Load a boat, with collision shapes on her meshes so that a pinch can find the deck and a ray the floor.
    static func loadBoat(_ boat: Boat, collide: Bool) async throws -> Entity {
        guard let url = boat.modelURL else { throw CocoaError(.fileNoSuchFile) }
        let entity = try await Entity(contentsOf: url)
        entity.name = boat.id
        if collide {
            for model in models(in: entity) {
                guard let mesh = model.components[ModelComponent.self]?.mesh else { continue }
                if let shape = try? await ShapeResource.generateStaticMesh(from: mesh) {
                    model.components.set(CollisionComponent(shapes: [shape], isStatic: true))
                }
            }
            entity.components.set(InputTargetComponent())
        }
        return entity
    }

    static func models(in entity: Entity) -> [Entity] {
        var out: [Entity] = entity.components.has(ModelComponent.self) ? [entity] : []
        for child in entity.children { out += models(in: child) }
        return out
    }
}
