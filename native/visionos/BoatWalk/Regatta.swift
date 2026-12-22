import Metal
import RealityKit
import simd
import UIKit

/// What sails with you and what the race committee has in the water, drawn from sim/fleet.js: the other boats (here),
/// the marks, line, signal boat and flags (Marks.swift), and the committee's horn (Horn.swift).
/// `group` hangs on AboardView's world, so everything in it is in the physics' own coordinates.
@MainActor
final class Regatta {
    let group = Entity()
    private var others: [Other] = []
    private var fleet = -1                     // the RaceModel.fleet these were made for
    private var models: [String: Entity] = [:] // one of each boat, loaded once and cloned
    private let marks = Marks()
    private let horn = Horn()
    private let isles = Isles()
    private var frame = 0

    /// One of the other boats: her model where the physics has her, her own sails on it, and her name over her.
    @MainActor private final class Other {
        let info: OtherBoat, pose = Entity(), label: Entity
        var sails: Sails?, spars = Spars(nil), rigged = -2, model: Entity?
        init(_ info: OtherBoat) { self.info = info; label = Nameplate.make(info.name) }
    }

    init() {
        group.name = "regatta"
        group.addChild(marks.group)
        group.addChild(horn.entity)
        group.addChild(isles.group)
    }

    /// Each frame while sailing. eye: where your eyes are, in the world.
    func update(_ model: AppModel, dt: Double, eye: SIMD3<Float>, sky: Entity) {
        let racing = model.racing
        frame += 1
        if fleet != racing.fleet { fleet = racing.fleet; launch(model, sky: sky) }
        let now = model.physics.othersNow(others.count)
        if now.count == others.count {
            for (i, o) in others.enumerated() { show(o, i, now[i], model, eye: eye, sky: sky) }
        }
        let view = racing.status == nil ? nil : model.physics.raceView()
        marks.update(view, face: racing.status?.face ?? [], aids: racing.aids, wind: Float(model.readout.tws), eye: eye, sky: sky)
        isles.update(model, eye: eye, sky: sky)
        let sounds = racing.sounds
        racing.sounds = []
        if model.soundOn { for s in sounds { horn.sound(s, from: view?.boat, eye: eye) } }
    }

    /// Back on the mooring, or ashore: nobody else, and no race.
    func clear() {
        for o in others { o.pose.removeFromParent(); o.label.removeFromParent() }
        others = []
        fleet = -1
        marks.update(nil, face: [], aids: false, wind: 0, eye: .zero, sky: nil)
        isles.group.isEnabled = false
        horn.stop()
    }

    // MARK: the other boats

    private func launch(_ model: AppModel, sky: Entity) {
        for o in others { o.pose.removeFromParent(); o.label.removeFromParent() }
        others = model.physics.otherBoats().map(Other.init)
        for o in others {
            o.pose.isEnabled = false
            o.label.isEnabled = false
            group.addChild(o.pose)
            group.addChild(o.label)
            guard let boat = model.boats.first(where: { $0.id == o.info.boat }) else { continue }
            Task { await build(o, boat, sky: sky) }
        }
    }

    private func build(_ o: Other, _ boat: Boat, sky: Entity) async {
        if models[boat.id] == nil {
            guard let e = try? await Scenery.loadBoat(boat, collide: false) else { return }
            models[boat.id] = models[boat.id] ?? e           // another of the same may have come in meanwhile
        }
        guard let e = models[boat.id]?.clone(recursive: true), others.contains(where: { $0 === o }) else { return }
        Scenery.receiveSky(e, from: sky)
        o.pose.addChild(e)
        o.model = e
        o.rigged = -2                                        // her spars are on the model: rig her afresh
    }

    private func show(_ o: Other, _ i: Int, _ s: SailState, _ model: AppModel, eye: SIMD3<Float>, sky: Entity) {
        guard let hull = o.model else { return }
        if o.rigged != s.headsail || o.sails == nil {
            o.sails?.group.removeFromParent()
            guard let plan = model.physics.otherPlan(i) else { return }
            let sails = Sails(plan: plan)
            o.pose.addChild(sails.group)
            Scenery.receiveSky(sails.group, from: sky)
            o.sails = sails
            o.spars = Spars(hull, plan: plan, parts: model.boats.first { $0.id == o.info.boat }?.parts)
            o.rigged = s.headsail
        }
        let far = simd_distance(eye, s.origin)
        if far < 150 || (frame + i) % 6 == 0 {               // far off, her cloth needn't move every frame
            o.sails?.update(s)
            o.spars.update(s, sailing: true, clew: o.sails?.jibClew)
        }
        Far.place(o.pose, at: s.origin, turned: s.rotation, eye: eye)
        o.pose.isEnabled = true
        o.label.isEnabled = true
        Nameplate.place(o.label, at: s.origin + s.rotation.act([0, o.info.top + 2.5, 0]), eye: eye)
    }
}

/// The sea and the sky end some 560 m off (Sea.reach), but a course runs further. Anything beyond that is drawn at the edge, smaller by as
/// much as it is brought nearer, so that it looks just as big, and in the same direction, as it would where it is.
@MainActor
enum Far {
    static let edge: Float = 500
    static func shrink(_ p: SIMD3<Float>, eye: SIMD3<Float>) -> Float {
        let d = simd_distance(p, eye)
        return d > edge ? edge / d : 1
    }
    static func place(_ e: Entity, at p: SIMD3<Float>, turned q: simd_quatf, eye: SIMD3<Float>) {
        let k = shrink(p, eye: eye)
        e.position = eye + (p - eye) * k
        e.orientation = q
        e.scale = .init(repeating: k)
    }
}

/// A name floating over a boat, the same size however far off she is.
@MainActor
enum Nameplate {
    static func make(_ name: String) -> Entity {
        let size = CGSize(width: 512, height: 96)
        let picture = { Paint.image(size) { _ in
            let font = UIFont.systemFont(ofSize: 50, weight: .semibold)
            let shadow = NSShadow()
            shadow.shadowColor = UIColor(red: 0.03, green: 0.055, blue: 0.08, alpha: 0.9)
            shadow.shadowBlurRadius = 8
            let text = NSAttributedString(string: name, attributes: [.font: font, .foregroundColor: UIColor.white, .shadow: shadow])
            let s = text.size()
            text.draw(at: CGPoint(x: (size.width - s.width) / 2, y: (size.height - s.height) / 2))
        } }
        var mat = UnlitMaterial()
        mat.blending = .transparent(opacity: .init(floatLiteral: 1))
        let e = Entity(), plate = ModelEntity(mesh: .generatePlane(width: 1, height: 96 / 512), materials: [mat])
        Paint.put("name \(name)", on: plate, picture)
        e.name = "name"
        e.addChild(plate)
        e.components.set(BillboardComponent())
        return e
    }

    static func place(_ e: Entity, at p: SIMD3<Float>, eye: SIMD3<Float>) {
        let k = Far.shrink(p, eye: eye), at = eye + (p - eye) * k
        e.position = at
        e.scale = .init(repeating: max(simd_distance(at, eye), 1) * 0.13)
    }
}

/// Pictures for textures, drawn as on a canvas: y runs down.
enum Paint {
    static func image(_ size: CGSize, opaque: Bool = false, _ draw: (CGContext) -> Void) -> CGImage? {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = opaque
        return UIGraphicsImageRenderer(size: size, format: format).image { draw($0.cgContext) }.cgImage
    }

    /// Put a picture on a thing, as the colour of its material. Each texture is made once and kept: every boat's sails and flags of
    /// a kind share one.
    @MainActor static func put(_ key: String, on e: ModelEntity, _ draw: () -> CGImage?) {
        guard let tex = kept[key] ?? draw().flatMap(texture) else { return }
        kept[key] = tex
        if var m = e.model?.materials.first as? PhysicallyBasedMaterial {
            m.baseColor = .init(tint: .white, texture: .init(tex))
            e.model?.materials = [m]
        } else if var m = e.model?.materials.first as? UnlitMaterial {
            m.color = .init(tint: .white, texture: .init(tex))
            e.model?.materials = [m]
        }
    }
    @MainActor private static var kept: [String: TextureResource] = [:]

    /// A texture in memory of our own. RealityKit's own, made from an image, turned black in the visionOS 26 simulator once they had been
    /// far off or out of sight for a while.
    @MainActor static func texture(_ image: CGImage) -> TextureResource? {
        let w = image.width, h = image.height, row = w * 4
        guard let device, let queue, let space = CGColorSpace(name: CGColorSpace.sRGB),
              let pixels = device.makeBuffer(length: row * h, options: .storageModeShared),
              let g = CGContext(data: pixels.contents(), width: w, height: h, bitsPerComponent: 8, bytesPerRow: row, space: space,
                                bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue) else { return nil }
        g.clear(CGRect(x: 0, y: 0, width: w, height: h))
        g.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        var d = LowLevelTexture.Descriptor()
        d.textureType = .type2D
        d.pixelFormat = .bgra8Unorm_srgb
        d.width = w
        d.height = h
        d.depth = 1
        d.arrayLength = 1
        d.mipmapLevelCount = Int(log2(Double(max(w, h)))) + 1
        d.textureUsage = [.shaderRead, .renderTarget]
        guard let low = try? LowLevelTexture(descriptor: d), let commands = queue.makeCommandBuffer() else { return nil }
        let to = low.replace(using: commands)
        guard let blit = commands.makeBlitCommandEncoder() else { return nil }
        blit.copy(from: pixels, sourceOffset: 0, sourceBytesPerRow: row, sourceBytesPerImage: row * h, sourceSize: MTLSize(width: w, height: h, depth: 1),
                  to: to, destinationSlice: 0, destinationLevel: 0, destinationOrigin: MTLOrigin(x: 0, y: 0, z: 0))
        if to.mipmapLevelCount > 1 { blit.generateMipmaps(for: to) }
        blit.endEncoding()
        commands.commit()
        return try? TextureResource(from: low)
    }
    @MainActor private static let device = MTLCreateSystemDefaultDevice()
    @MainActor private static let queue = device?.makeCommandQueue()
}
