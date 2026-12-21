import RealityKit
import simd

/// The mainsail and headsail, drawn from the simulator's corners and swung by its boom and jib angles.
/// Each is a cambered surface built once; a frame only turns it about its mast or stay and flips its belly to leeward.
@MainActor
final class Sails {
    let group = Entity()
    private var main: ModelEntity?
    private var jib: ModelEntity?
    private var jibAxis: SIMD3<Float> = [0, 1, 0]

    init(plan: SailPlan) {
        group.name = "sails"
        var cloth = PhysicallyBasedMaterial()
        cloth.baseColor = .init(tint: .init(red: 0.95, green: 0.95, blue: 0.93, alpha: 1))
        cloth.roughness = 0.75
        cloth.faceCulling = .none
        cloth.sheen = .init(tint: .init(white: 0.4, alpha: 1))

        // boat space: x to starboard, y up, -z forward; the specs give [height, metres forward of the stern]
        let at = { (p: SIMD2<Float>) -> SIMD3<Float> in [0, p.x, -p.y] }

        let pivot = at(plan.neck) * [0, 0, 1]                 // the mast, at deck level
        if let mesh = Self.cloth(tack: at(plan.neck) - pivot, head: at(plan.head) - pivot, clew: at(plan.clew) - pivot, depth: 0.08) {
            let m = ModelEntity(mesh: mesh, materials: [cloth])
            m.name = "main"
            m.position = pivot
            group.addChild(m)
            main = m
        }
        if let j = plan.jib {
            let tack = at(j.tack)
            if let mesh = Self.cloth(tack: .zero, head: at(j.head) - tack, clew: at(j.clew) - tack, depth: 0.1) {
                let m = ModelEntity(mesh: mesh, materials: [cloth])
                m.name = "jib"
                m.position = tack
                group.addChild(m)
                jib = m
                jibAxis = simd_normalize(at(j.head) - tack)
            }
        }
    }

    func update(_ s: SailState) {
        if let main {
            main.isEnabled = s.hoisted > 0.05
            main.orientation = simd_quatf(angle: Spars.boomAngle(s, sailing: true) * .pi / 180, axis: [0, 1, 0])
            main.scale = [s.mainSide, 1, 1]
        }
        if let jib {
            jib.isEnabled = s.unfurled > 0.05
            jib.orientation = simd_quatf(angle: s.jib * .pi / 180, axis: jibAxis)
            jib.scale = [s.jibSide, 1, 1]
        }
    }

    /// A sail between three corners lying in the centreline plane, its belly to starboard (+x), deepest 40% back from the luff.
    static func cloth(tack: SIMD3<Float>, head: SIMD3<Float>, clew: SIMD3<Float>, depth: Float, rows: Int = 16, cols: Int = 10) -> MeshResource? {
        var positions: [SIMD3<Float>] = [], indices: [UInt32] = []
        for r in 0...rows {
            let v = Float(r) / Float(rows)
            let luff = tack + (head - tack) * v, leech = clew + (head - clew) * v
            let chord = simd_length(leech - luff)
            for c in 0...cols {
                let u = Float(c) / Float(cols)
                let belly = depth * chord * sin(.pi * pow(u, 0.75))
                positions.append(luff + (leech - luff) * u + [belly, 0, 0])
            }
        }
        let w = UInt32(cols + 1)
        for r in 0..<UInt32(rows) {
            for c in 0..<UInt32(cols) {
                let a = r * w + c, b = a + 1, d = a + w, e = d + 1
                indices += [a, d, b, b, d, e]
            }
        }
        var desc = MeshDescriptor(name: "sail")
        desc.positions = MeshBuffers.Positions(positions)
        desc.primitives = .triangles(indices)
        return try? MeshResource.generate(from: [desc])
    }
}

/// The model's own moving pieces, which tools/export.html keeps apart from the rest of her: the boom swings about
/// the mast with the main, and the stowed sails (the main on the boom, the headsail furled) show only while they're down.
/// A boat converted from a snapshot in models/ has none of them, and keeps her boom on the centreline.
@MainActor
struct Spars {
    private var boom: Entity?, mainStow: Entity?, jibStows: [Entity] = []
    private var mast: SIMD3<Float> = .zero          // where the boom pivots, in boat space

    init(_ boat: Entity?, plan: SailPlan? = nil) {
        boom = boat?.findEntity(named: "boom")
        mainStow = boat?.findEntity(named: "mainStow")
        jibStows = (plan?.jibStows ?? []).compactMap { boat?.findEntity(named: $0) }
        if let plan { mast = [0, 0, -plan.neck.y] }
    }

    /// As sail/rig.js: the boom comes in to the centreline as the main comes down.
    static func boomAngle(_ s: SailState, sailing: Bool) -> Float {
        sailing ? s.boom * min(max(s.hoisted * 4, 0), 1) : 0
    }

    func update(_ s: SailState, sailing: Bool) {
        let angle = Self.boomAngle(s, sailing: sailing)
        if let boom {
            let turn = simd_quatf(angle: angle * .pi / 180, axis: [0, 1, 0])
            boom.orientation = turn
            boom.position = mast - turn.act(mast)
        }
        mainStow?.isEnabled = !sailing || (s.hoisted < 0.04 && abs(angle) < 0.5)
        for j in jibStows { j.isEnabled = !sailing || s.unfurled < 0.05 }
    }
}
