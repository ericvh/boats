import RealityKit
import simd
import UIKit

/// The mainsail and headsail, drawn from the simulator's corners and swung by its boom and jib angles.
/// Each is a cambered surface built once; a frame only turns it about its mast or stay and flips its belly to leeward.
/// The cloth shows its shape as a real sail does: seams across it, the main's battens, and draft stripes, which bend with
/// the camber, as sail/rig.js draws them; and telltales on the luffs and leeches stream, lift or flap with the flow.
@MainActor
final class Sails {
    let group = Entity()
    private var main: ModelEntity?
    private var jib: ModelEntity?
    private var jibAxis: SIMD3<Float> = [0, 1, 0]
    private var jibClewAt: SIMD3<Float> = .zero
    /// Where the headsail's clew is now, boat space, or nil when she has none set.
    var jibClew: SIMD3<Float>? { jib.map { $0.convert(position: jibClewAt, to: group) } }
    private var tales: [Telltale] = []

    init(plan: SailPlan) {
        group.name = "sails"
        // boat space: x to starboard, y up, -z forward; the specs give [height, metres forward of the stern]
        let at = { (p: SIMD2<Float>) -> SIMD3<Float> in [0, p.x, -p.y] }
        let pivot = at(plan.neck) * [0, 0, 1]                 // the mast, at deck level
        let mainSail = Surface(tack: at(plan.neck) - pivot, head: at(plan.head) - pivot, clew: at(plan.clew) - pivot, depth: 0.08)
        let battens = mainSail.chord(0) > 3.2 ? 6 : 4           // a cat's big square-top main has more
        if let mesh = mainSail.mesh() {
            let m = ModelEntity(mesh: mesh, materials: [Self.material(Cloth.image(battens: battens))])
            m.name = "main"
            m.position = pivot
            group.addChild(m)
            main = m
            let len = min(0.35, max(0.15, mainSail.luffLength * 0.017))
            // wool a hand's breadth back from the luff, both sides; ribbons on the leech at the batten ends
            for v in [0.3, 0.55, 0.8] as [Float] { for side in [Telltale.Kind.wind, .lee] { tales.append(Telltale(on: m, sail: mainSail, at: v, kind: side, length: len, main: true)) } }
            for k in 1...battens { tales.append(Telltale(on: m, sail: mainSail, at: Float(k) / (Float(battens) + 0.6), kind: .leech, length: len * 1.3, main: true)) }
        }
        if let j = plan.jib {
            let tack = at(j.tack)
            let jibSail = Surface(tack: .zero, head: at(j.head) - tack, clew: at(j.clew) - tack, depth: 0.1)
            if let mesh = jibSail.mesh() {
                let m = ModelEntity(mesh: mesh, materials: [Self.material(Cloth.image(battens: 0))])
                m.name = "jib"
                m.position = tack
                group.addChild(m)
                jib = m
                jibAxis = simd_normalize(at(j.head) - tack)
                jibClewAt = at(j.clew) - tack
                let len = min(0.35, max(0.15, jibSail.luffLength * 0.017))
                for v in [0.14, 0.3, 0.5, 0.7] as [Float] { for side in [Telltale.Kind.wind, .lee] { tales.append(Telltale(on: m, sail: jibSail, at: v, kind: side, length: len, main: false)) } }
                for v in [0.25, 0.5, 0.75] as [Float] { tales.append(Telltale(on: m, sail: jibSail, at: v, kind: .leech, length: len * 1.3, main: false)) }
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
        let t = Float(Date().timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 1000))
        for w in tales { w.blow(luff: Float(w.main ? s.mainLuff : s.jibLuff), stall: Float(w.main ? s.mainStall : s.jibStall), at: t) }
    }

    private static func material(_ image: CGImage?) -> PhysicallyBasedMaterial {
        var cloth = PhysicallyBasedMaterial()
        if let image, let tex = try? TextureResource(image: image, options: .init(semantic: .color)) {
            cloth.baseColor = .init(tint: .white, texture: .init(tex))
        } else {
            cloth.baseColor = .init(tint: .init(red: 0.95, green: 0.95, blue: 0.93, alpha: 1))
        }
        cloth.roughness = 0.75
        cloth.faceCulling = .none
        cloth.sheen = .init(tint: .init(white: 0.4, alpha: 1))
        return cloth
    }
}

/// A sail between three corners lying in the centreline plane, its belly to starboard (+x), deepest 40% back from the luff.
/// u runs along the chord from luff (0) to leech (1), v up from the foot (0) to the head (1).
struct Surface {
    let tack: SIMD3<Float>, head: SIMD3<Float>, clew: SIMD3<Float>, depth: Float

    var luffLength: Float { simd_length(head - tack) }
    func chord(_ v: Float) -> Float { simd_length((clew + (head - clew) * v) - (tack + (head - tack) * v)) }

    func point(_ u: Float, _ v: Float) -> SIMD3<Float> {
        let luff = tack + (head - tack) * v, leech = clew + (head - clew) * v
        let belly = depth * simd_length(leech - luff) * sin(.pi * pow(min(max(u, 0), 1), 0.75))
        return luff + (leech - luff) * u + [belly, 0, 0]
    }
    /// The way out of the sail on its belly's side (+x, to leeward).
    func normal(_ u: Float, _ v: Float) -> SIMD3<Float> {
        let e: Float = 0.01, du = point(u + e, v) - point(u - e, v), dv = point(u, v + e) - point(u, v - e)
        var n = simd_normalize(simd_cross(dv, du))
        if n.x < 0 { n = -n }
        return n
    }
    /// Along the chord, towards the leech.
    func aft(_ u: Float, _ v: Float) -> SIMD3<Float> { simd_normalize(point(min(u + 0.02, 1), v) - point(min(u + 0.02, 1) - 0.04, v)) }

    func mesh(rows: Int = 28, cols: Int = 16) -> MeshResource? {
        var positions: [SIMD3<Float>] = [], normals: [SIMD3<Float>] = [], uvs: [SIMD2<Float>] = [], indices: [UInt32] = []
        for r in 0...rows {
            let v = Float(r) / Float(rows)
            for c in 0...cols {
                let u = Float(c) / Float(cols)
                positions.append(point(u, v))
                normals.append(normal(u, min(max(v, 0.01), 0.99)))
                uvs.append([u, v])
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
        desc.normals = MeshBuffers.Normals(normals)
        desc.textureCoordinates = MeshBuffers.TextureCoordinates(uvs)
        desc.primitives = .triangles(indices)
        return try? MeshResource.generate(from: [desc])
    }
}

/// The sailcloth, drawn as sail/rig.js's drawCloth draws Dacron: the seams of its horizontal panels, a little curved;
/// the main's battens; the tape round the edges. And draft stripes at a quarter, half and three quarters of the height,
/// as on a real sail, so the camber reads from the cockpit: where a stripe bends most is where the sail is deepest.
enum Cloth {
    static func image(battens: Int, width: Int = 512, height: Int = 1024) -> CGImage? {
        let W = CGFloat(width), H = CGFloat(height)
        guard let g = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                                space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        // the context's y runs up the sail, as the mesh's v does
        g.setFillColor(red: 0.945, green: 0.937, blue: 0.91, alpha: 1)
        g.fill(CGRect(x: 0, y: 0, width: W, height: H))
        // panel seams: sewn twice, a narrow darker band
        g.setStrokeColor(red: 0.27, green: 0.31, blue: 0.35, alpha: 0.3)
        g.setLineWidth(1.6)
        for i in 1..<16 {
            let y = CGFloat(i) / 16 * H
            g.move(to: CGPoint(x: 0, y: y)); g.addQuadCurve(to: CGPoint(x: W, y: y + 4), control: CGPoint(x: W / 2, y: y - 12))
            g.strokePath()
            g.move(to: CGPoint(x: 0, y: y + 5)); g.addQuadCurve(to: CGPoint(x: W, y: y + 9), control: CGPoint(x: W / 2, y: y - 7))
            g.strokePath()
        }
        // battens in their pockets, luff to leech, and the pockets' ends at the leech
        for i in stride(from: 1, through: battens, by: 1) {
            let y = CGFloat(i) / (CGFloat(battens) + 0.6) * H
            g.setFillColor(red: 0.24, green: 0.26, blue: 0.28, alpha: 0.42)
            g.fill(CGRect(x: 0, y: y - 6, width: W, height: 12))
            g.setFillColor(red: 0.2, green: 0.22, blue: 0.24, alpha: 0.6)
            g.fill(CGRect(x: W - 34, y: y - 9, width: 34, height: 18))
        }
        // draft stripes: dark and bold, to judge the depth and where it lies
        g.setStrokeColor(red: 0.05, green: 0.12, blue: 0.26, alpha: 1)
        g.setLineWidth(8)
        for f in [0.25, 0.5, 0.75] as [CGFloat] {
            let y = f * H + 20
            g.move(to: CGPoint(x: 0, y: y)); g.addLine(to: CGPoint(x: W, y: y)); g.strokePath()
        }
        // the tape round the edges
        g.setStrokeColor(red: 0.24, green: 0.26, blue: 0.28, alpha: 0.4)
        g.setLineWidth(14)
        g.stroke(CGRect(x: 0, y: 0, width: W, height: H))
        return g.makeImage()
    }
}

/// One telltale: a strand of wool near the luff on one side of the sail, or a ribbon off the leech.
/// It streams aft while the air flows cleanly past it. The leeward wool lifts and wanders when the sail stalls
/// (sheeted too hard, or steered too far off); the windward wool lifts and flaps when it luffs (too close, or eased too far);
/// a leech ribbon curls round behind the sail when it stalls or the leech is closed, and flaps when it luffs (sail/rig.js).
@MainActor
final class Telltale {
    enum Kind { case wind, lee, leech }
    let main: Bool
    private let kind: Kind
    private let pivot = Entity()
    private let at: SIMD3<Float>, aft: SIMD3<Float>, out: SIMD3<Float>
    private let phase = Float.random(in: 0...9)

    init(on sail: Entity, sail s: Surface, at v: Float, kind: Kind, length: Float, main: Bool) {
        self.kind = kind; self.main = main
        let u: Float = kind == .leech ? 1 : min(0.08, 0.35 / max(s.chord(v), 0.5))     // a hand's breadth back from the luff
        let n = s.normal(u, v), side: Float = kind == .lee ? 1 : kind == .wind ? -1 : 0
        at = s.point(u, v) + n * 0.015 * side
        aft = s.aft(u, v)
        out = kind == .wind ? -n : n
        let colour: UIColor = kind == .wind ? UIColor(red: 0.85, green: 0.2, blue: 0.17, alpha: 1)
            : kind == .lee ? UIColor(red: 0.12, green: 0.62, blue: 0.33, alpha: 1) : UIColor(red: 0.94, green: 0.63, blue: 0.13, alpha: 1)
        let yarn = ModelEntity(mesh: .generateBox(size: [length, 0.012, kind == .leech ? 0.025 : 0.012]), materials: [UnlitMaterial(color: colour)])     // wool a little thicker than life, to read at a distance
        yarn.position = [length / 2, 0, 0]
        pivot.addChild(yarn)
        pivot.position = at
        sail.addChild(pivot)
    }

    func blow(luff: Float, stall: Float, at t: Float) {
        let trouble: Float
        let lift: Float
        switch kind {
        case .lee: trouble = min(1, stall * 2.2); lift = trouble * 0.9
        case .wind: trouble = min(1, luff * 1.6); lift = trouble * 0.8
        case .leech: trouble = min(1, stall * 2 + luff); lift = min(1, stall * 2) * 1.6
        }
        let flap = (0.06 + trouble * 0.9) * sin(t * (7 + trouble * 6) + phase) + 0.04 * sin(t * 17 + phase * 2)
        let d = simd_normalize(aft + out * (lift + flap * (kind == .leech ? 1 : 0.7)) + [0, flap * 0.15 - trouble * 0.1, 0])
        pivot.orientation = simd_quatf(from: [1, 0, 0], to: d)
    }
}

/// The model's own moving pieces, which tools/export.html keeps apart from the rest of her: the boom swings about
/// the mast with the main, and the stowed sails (the main on the boom, the headsail furled) show only while they're down;
/// the wheels spin about their axles and a tiller swings with the rudder, as sail/rig.js moves them.
/// A boat converted from a snapshot in models/ has none of them, and keeps her boom on the centreline.
@MainActor
struct Spars {
    private var boom: Entity?, mainStow: Entity?, jibStows: [Entity] = []
    private var mast: SIMD3<Float> = .zero          // where the boom pivots, in boat space
    private var wheels: [(entity: Entity, at: SIMD3<Float>, tilt: Float)] = []
    private var tiller: (entity: Entity, at: SIMD3<Float>)?
    private var car: Entity?                        // the traveller car: slides across its track to the boom's side
    private var track: Float = 0, carMax: Float = 1
    private var leadCars: [Entity?] = [nil, nil]   // the headsail cars on their tracks, port and starboard
    private var selfCar: (entity: Entity, at: SIMD3<Float>)?    // a self-tacker's car, which slides across under the clew
    private var jibLead: Float = 0, jibSelf: (s: Float, half: Float, bow: Float)?
    static let wheelTurns: Float = 1.25             // turns of the wheel from amidships to hard over (sail/rig.js)

    init(_ boat: Entity?, plan: SailPlan? = nil, parts: [String: PartInfo]? = nil) {
        boom = boat?.findEntity(named: "boom")
        mainStow = boat?.findEntity(named: "mainStow")
        jibStows = (plan?.jibStows ?? []).compactMap { boat?.findEntity(named: $0) }
        if let plan { mast = [0, 0, -plan.neck.y]; track = plan.track; carMax = plan.carMax }
        car = boat?.findEntity(named: "car_main")
        leadCars = ["car_p", "car_s"].map { boat?.findEntity(named: $0) }
        if let plan { jibLead = plan.jibLead; jibSelf = plan.jibSelf }
        if let e = boat?.findEntity(named: "car_self"), let at = parts?["car_self"]?.at, at.count == 3 { selfCar = (e, [at[0], at[1], at[2]]) }
        for (name, info) in parts ?? [:] {
            guard let e = boat?.findEntity(named: name), let at = info.point else { continue }
            if name.hasPrefix("wheel") { wheels.append((e, at, info.tilt ?? 0)) } else if name == "rudder" { tiller = (e, at) }
        }
    }

    /// As sail/rig.js: the boom comes in to the centreline as the main comes down.
    static func boomAngle(_ s: SailState, sailing: Bool) -> Float {
        sailing ? s.boom * min(max(s.hoisted * 4, 0), 1) : 0
    }

    func update(_ s: SailState, sailing: Bool, clew: SIMD3<Float>? = nil) {
        let angle = Self.boomAngle(s, sailing: sailing)
        if let boom {
            let turn = simd_quatf(angle: angle * .pi / 180, axis: [0, 1, 0])
            boom.orientation = turn
            boom.position = mast - turn.act(mast)
        }
        // the traveller car, to the boom's side by as much of its track as the traveller lets the boom off (sail/rig.js)
        if let car {
            let side: Float = angle > 0 ? 1 : angle < 0 ? -1 : 0
            car.position.x = sailing ? side * track * min(max(Float(s.car) / carMax, 0), 1) : 0
        }
        // the headsail cars, as sail/rig.js moves them: the leeward one forward or aft on its track with the lead;
        // or a self-tacker's car across its track, under the clew
        let set = sailing && s.headsail >= 0
        for (i, c) in leadCars.enumerated() {
            let lee = (i == 0) == (s.jibSide < 0)
            c?.position.z = set && lee && jibSelf == nil ? -Float(s.lead) * jibLead : 0
        }
        if let (e, at) = selfCar {
            if set, let T = jibSelf, let clew {
                let x = min(max(clew.x * 0.9, -T.half), T.half)
                e.position = [x - at.x, 0, -(T.s + T.bow * x * x) + at.z]
            } else { e.position = .zero }
        }
        // the wheel turns about its own, slightly tilted, axle
        let turn = sailing ? -Float(s.wheel) * Self.wheelTurns * 2 * .pi : 0
        for w in wheels {
            let m = Transform(translation: w.at).matrix * Transform(rotation: simd_quatf(angle: w.tilt, axis: [1, 0, 0])).matrix
                * Transform(rotation: simd_quatf(angle: turn, axis: [0, 0, 1])).matrix
                * Transform(rotation: simd_quatf(angle: -w.tilt, axis: [1, 0, 0])).matrix * Transform(translation: -w.at).matrix
            w.entity.transform = Transform(matrix: m)
        }
        // the rudder and its tiller about the stock
        if let tiller {
            let a = sailing ? s.rudder : 0, z = tiller.at.z
            tiller.entity.orientation = simd_quatf(angle: a, axis: [0, 1, 0])
            tiller.entity.position = [-sin(a) * z, 0, z - cos(a) * z]
        }
        mainStow?.isEnabled = !sailing || (s.hoisted < 0.04 && abs(angle) < 0.5)
        for j in jibStows { j.isEnabled = !sailing || s.unfurled < 0.05 }
    }
}
