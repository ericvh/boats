import RealityKit
import simd
import UIKit

/// Her daggerboards or swing keel, moved to where the physics has them, as sail/rig.js moves them. A board the model has
/// whole slides in its case. Where the model has only the head above the deck, that gets shorter as the board goes down,
/// and a blade drawn here grows under the hull. A swing keel goes up and aft about its pin.
@MainActor
final class Boards {
    let group = Entity()
    private struct Board {
        let i: Int                                    // 0 port (or the only one), 1 starboard
        let piece: Entity, deck: Float, top: Float, tip: Float?
        let blade: ModelEntity?
    }
    private struct Keel { let piece: Entity, parent: Entity, outer: Entity, inner: Entity, root: Float }
    private let gear: Gear.Boards
    private var boards: [Board] = []
    private var keel: Keel?
    private var covers: [(Entity, ModelComponent)] = []      // the boards' heads as modelled, in their covers on some boats

    init(_ gear: Gear.Boards, boat: Entity, parts: [String: PartInfo]?) {
        self.gear = gear
        group.name = "boards"
        for i in 0..<2 {
            let name = "board\(i)"
            guard let piece = boat.findEntity(named: name), let info = parts?[name], let at = info.point, let top = info.top else { continue }
            var blade: ModelEntity?
            let gel = SimpleMaterial(color: UIColor(white: 0.93, alpha: 1), roughness: 0.3, isMetallic: false)
            for e in Scenery.models(in: piece) {              // no cover on it under sail
                guard var m = e.components[ModelComponent.self] else { continue }
                covers.append((e, m))
                m.materials = m.materials.map { _ in gel }
                e.components.set(m)
            }
            if info.tip == nil {
                let b = ModelEntity(mesh: .generateCylinder(height: 1, radius: 1), materials: [gel])
                b.position = [at.x < 0 ? -gear.c : gear.c, 0, -gear.s]
                group.addChild(b)
                blade = b
            }
            boards.append(Board(i: i, piece: piece, deck: at.y, top: top, tip: info.tip, blade: blade))
        }
        if let piece = boat.findEntity(named: "keel"), let parent = piece.parent, let root = parts?["keel"]?.root {
            // two turning pieces above it: between them they lean the keel aft and shorten it (update)
            let outer = Entity(), inner = Entity()
            parent.addChild(outer)
            outer.addChild(inner)
            inner.addChild(piece)
            keel = Keel(piece: piece, parent: parent, outer: outer, inner: inner, root: root)
        }
    }

    func update(_ s: SailState) {
        for b in boards {
            let deep = gear.depth(s.boards[b.i])
            if let tip = b.tip {
                b.piece.position.y = -tip - deep
            } else {
                let k = (b.top - (deep - gear.up) - b.deck) / (b.top - b.deck), scale = max(0.01, k)
                b.piece.isEnabled = k > 0.01
                b.piece.scale.y = scale
                b.piece.position.y = b.deck * (1 - scale)
                let length = deep - gear.root
                b.blade?.isEnabled = length > 0.02
                b.blade?.scale = [0.045, max(0.02, length), gear.chord / 2]
                b.blade?.position.y = -gear.root - max(0.02, length) / 2
            }
        }
        if let keel {
            // below the pin, y shortens by k and what is lower goes further aft. That is a shear, which one entity's
            // turn and scale can't make, but a turn, a scale and another turn can: the two entities above the keel
            let r = keel.root, k = (-gear.depth(s.boards.x) - r) / (-gear.down - r), lean = (1 - s.boards.x) * 0.27
            let e = (k + 1) / 2, f = (k - 1) / 2, g = -lean / 2, q = (e * e + g * g).squareRoot(), p = (f * f + g * g).squareRoot()
            let a = atan2(g, f), b = atan2(g, e)
            let turn = p < 1e-6 ? 0 : (b - a) / 2, back = p < 1e-6 ? 0 : (b + a) / 2
            let pin: SIMD3<Float> = [0, r, 0], first = simd_quatf(angle: turn, axis: [1, 0, 0])
            keel.outer.transform = Transform(scale: [1, q + p, q - p], rotation: simd_quatf(angle: back, axis: [1, 0, 0]), translation: pin)
            keel.inner.transform = Transform(scale: .one, rotation: first, translation: first.act(-pin))
        }
    }

    /// Put her pieces back as the model has them, and take away what was drawn here.
    func remove() {
        for b in boards {
            b.piece.isEnabled = true
            b.piece.scale.y = 1
            b.piece.position.y = 0
        }
        for (e, m) in covers { e.components.set(m) }
        if let keel {
            keel.parent.addChild(keel.piece)
            keel.outer.removeFromParent()
        }
        group.removeFromParent()
    }
}
