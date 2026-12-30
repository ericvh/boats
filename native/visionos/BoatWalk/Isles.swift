import CoreGraphics
import Foundation
import RealityKit
import simd

/// The made-up islands of the web page's chart (src/sail/isles.js), which are there when you sail with other people:
/// they may be sailing among them in a browser. Alone, you sail on the open sea or among them, as the menu's Place page has it.
@MainActor
final class Isles {
    let group = Entity()
    private var land: [(isle: Physics.Isle, entity: ModelEntity)] = []

    init() {
        group.name = "isles"
        group.isEnabled = false
    }

    func update(_ model: AppModel, eye: SIMD3<Float>, sky: Entity) {
        let now = model.menu.now
        group.isEnabled = now.shore && now.around.isEmpty          // a picture all round has its own land
        guard group.isEnabled else { return }
        if land.isEmpty { build(model.physics, sky: sky) }
        for (isle, e) in land {
            // as Far does, but by her furthest shore, so that no part of her is beyond the sky
            let at = isle.at - [0, Float(now.level), 0]           // the sea is always at 0 here, so the tide lifts and lowers the land
            let k = min(1, 540 / (simd_distance(eye, at) + isle.reach))
            e.position = eye + (at - eye) * k
            e.scale = .init(repeating: k)
        }
    }

    private func build(_ physics: Physics, sky: Entity) {
        for isle in physics.isles() {
            let w = isle.round + 1, h = isle.rings
            guard isle.points.count == w * h, isle.colours.count == w * h * 3 else { continue }
            let rows = (0..<h).map { Array(isle.points[($0 * w)..<(($0 + 1) * w)]) }
            var uv: [SIMD2<Float>] = []
            for j in 0..<h {
                let v: Float = 1 - (Float(j) + 0.5) / Float(h)
                for i in 0..<w { uv.append([(Float(i) + 0.5) / Float(w), v]) }
            }
            guard let mesh = Marks.strip(rows, uv: uv) else { continue }
            var mat = Paint.plain(0.6, 0.6, 0.45, rough: 1)
            if let image = Self.picture(isle.colours, w, h), let tex = try? TextureResource(image: image, options: .init(semantic: .color)) {
                mat.baseColor = .init(tint: .white, texture: .init(tex))
            }
            let e = ModelEntity(mesh: mesh, materials: [mat])
            e.name = "isle"
            group.addChild(e)
            land.append((isle, e))
        }
        Scenery.receiveSky(group, from: sky)
    }

    /// One texel for each point.
    private static func picture(_ rgb: [UInt8], _ w: Int, _ h: Int) -> CGImage? {
        var px = [UInt8]()
        px.reserveCapacity(w * h * 4)
        for i in 0..<(w * h) { px += [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2], 255] }
        guard let from = CGDataProvider(data: Data(px) as CFData), let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        return CGImage(width: w, height: h, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: w * 4, space: space,
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue), provider: from, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
    }
}
