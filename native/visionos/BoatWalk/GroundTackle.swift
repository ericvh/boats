import RealityKit
import simd
import UIKit

/// What holds her, or could: the chain or line from her bow, a catamaran's bridle, a drogue's or sea anchor's line, and what floats:
/// the mooring balls, the sea anchor's float, and the black ball she hoists at anchor. Where they run is sim/menu.js tackle(), in the
/// world's coordinates, as src/sail/tackle.js draws them; what is under water isn't drawn.
@MainActor
final class GroundTackle {
    let group = Entity()
    private var lengths: [[ModelEntity]] = [[], []]          // of chain, and of rope: as many as have been wanted at once
    private var floats: [[ModelEntity]] = [[], [], []]        // mooring balls, the sea anchor's float, black balls
    private let unit = MeshResource.generateCylinder(height: 1, radius: 1), ball = MeshResource.generateSphere(radius: 1)
    private let made: [SimpleMaterial] = [
        SimpleMaterial(color: UIColor(red: 0.6, green: 0.63, blue: 0.64, alpha: 1), roughness: 0.5, isMetallic: true),
        SimpleMaterial(color: UIColor(red: 0.91, green: 0.9, blue: 0.86, alpha: 1), roughness: 0.85, isMetallic: false),
    ]
    private let painted: [SimpleMaterial] = [
        SimpleMaterial(color: UIColor(red: 0.95, green: 0.95, blue: 0.93, alpha: 1), roughness: 0.45, isMetallic: false),
        SimpleMaterial(color: UIColor(red: 0.95, green: 0.42, blue: 0.11, alpha: 1), roughness: 0.5, isMetallic: false),
        SimpleMaterial(color: UIColor(red: 0.05, green: 0.05, blue: 0.055, alpha: 1), roughness: 0.9, isMetallic: false),
    ]
    private let band = SimpleMaterial(color: UIColor(red: 0.12, green: 0.37, blue: 0.68, alpha: 1), roughness: 0.5, isMetallic: false)

    init() { group.name = "tackle" }

    /// boat: her model, whose own anchor is on the bow only while it's stowed.
    func update(_ t: Tackle?, boat: Entity?) {
        if let own = boat?.findEntity(named: "anchor"), own.isEnabled == (t?.anchorOff ?? false) { own.isEnabled.toggle() }
        var used = [0, 0], shown = [0, 0, 0]
        for line in t?.lines ?? [] where line.points.count > 1 {
            let k = line.rope ? 1 : 0, n = line.points.count - 1
            while lengths[k].count < used[k] + n { lengths[k].append(add(unit, made[k])) }
            Ropes.lay(Array(lengths[k][used[k]..<(used[k] + n)]), along: line.points, r: line.radius)
            used[k] += n
        }
        for f in t?.floats ?? [] where floats.indices.contains(f.kind) {
            if floats[f.kind].count == shown[f.kind] {
                let e = add(ball, painted[f.kind])
                if f.kind == 0 { // the blue band round a mooring ball
                    let ring = ModelEntity(mesh: .generateCylinder(height: 0.34, radius: 1.005), materials: [band])
                    e.addChild(ring)
                }
                floats[f.kind].append(e)
            }
            let e = floats[f.kind][shown[f.kind]]
            e.isEnabled = true
            e.position = f.at
            e.scale = .init(repeating: f.radius)
            shown[f.kind] += 1
        }
        for (k, list) in lengths.enumerated() { for e in list[used[k]...] where e.isEnabled { e.isEnabled = false } }
        for (k, list) in floats.enumerated() { for e in list[shown[k]...] where e.isEnabled { e.isEnabled = false } }
    }

    private func add(_ mesh: MeshResource, _ material: SimpleMaterial) -> ModelEntity {
        let e = ModelEntity(mesh: mesh, materials: [material])
        group.addChild(e)
        return e
    }
}

/// sim/menu.js tackle(), in the world's coordinates.
struct Tackle {
    struct Line { var rope: Bool, radius: Float, points: [SIMD3<Float>] }
    struct Ball { var kind: Int, radius: Float, at: SIMD3<Float> }       // 0 a mooring ball, 1 the sea anchor's float, 2 the black ball
    var lines: [Line], floats: [Ball]
    var anchorOff: Bool                                                  // her anchor is off the bow
}

extension Physics {
    /// Nil when there is nothing in the water, as most often.
    func tackle() -> Tackle? {
        guard let v = sim?.invokeMethod("tackle", withArguments: []), v.isArray, let a = v.toArray(), a.count == 3 else { return nil }
        let rows = { (x: Any) in (x as? [[NSNumber]] ?? []).map { $0.map(\.floatValue) } }
        return Tackle(lines: rows(a[0]).filter { $0.count >= 8 }.map { r in
            .init(rope: r[0] > 0.5, radius: r[1], points: stride(from: 2, to: r.count - 2, by: 3).map { [r[$0], r[$0 + 1], r[$0 + 2]] })
        }, floats: rows(a[1]).filter { $0.count == 5 }.map { .init(kind: Int($0[0]), radius: $0[1], at: [$0[2], $0[3], $0[4]]) },
        anchorOff: (a[2] as? NSNumber)?.boolValue ?? false)
    }
}
