import CoreGraphics
import Foundation
import RealityKit

/// The sky, the sun and the sea round the boat, and loading a boat ready to be stood on.
@MainActor
enum Scenery {
    /// A clear sky: deep blue overhead, pale at the horizon, dark sea-blue below it.
    /// Equirectangular, so it serves both as the dome and as the light the boat reflects.
    static func skyImage(width: Int = 1024, height: Int = 512) -> CGImage? {
        let space = CGColorSpace(name: CGColorSpace.sRGB)!
        guard let ctx = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                                  space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        let zenith: SIMD3<Float> = [0.22, 0.42, 0.74], horizon: SIMD3<Float> = [0.78, 0.86, 0.92], below: SIMD3<Float> = [0.10, 0.20, 0.27]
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
        sun.look(at: .zero, from: [6, 9, 4], relativeTo: nil)     // high on the starboard quarter
        world.addChild(sun)
    }

    /// The sea, flat for now, at the waterline (boat-space y = 0).
    static func sea() -> ModelEntity {
        var mat = PhysicallyBasedMaterial()
        mat.baseColor = .init(tint: .init(red: 0.03, green: 0.13, blue: 0.19, alpha: 1))
        mat.roughness = 0.12
        mat.metallic = 0.0
        mat.clearcoat = .init(floatLiteral: 1)
        mat.clearcoatRoughness = .init(floatLiteral: 0.05)
        let sea = ModelEntity(mesh: .generatePlane(width: 1100, depth: 1100), materials: [mat])
        sea.name = "sea"
        sea.position.y = -0.01
        return sea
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
