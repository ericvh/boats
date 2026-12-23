import RealityKit
import simd
import UIKit

/// The mainsail and headsail, shaped every frame as sail/rig.js shapes them from the physics: each sail's camber, deepest about
/// 40% back from the luff and flattened by the outhaul, backstay and cunningham (or deepened by the headsail cars); its twist,
/// the head falling off more than the foot as the sheet is eased against the traveller and the vang; the cloth shaking from
/// the luff back when it luffs, except where the battens hold it; a main's full battens left curved the old way after a tack
/// in light air. Hoisting, reefing and furling show as they happen: the main comes down the mast and gathers on the boom,
/// and the headsail rolls up from the clew.
/// The cloth shows its shape as a real sail does: seams across it, the main's battens, and draft stripes, which bend with
/// the camber; and telltales on the luffs and leeches stream, lift or flap with the flow.
@MainActor
final class Sails {
    let group = Entity()
    private var main: SailCloth?
    private var jib: SailCloth?
    private var trysail: SailCloth?               // in the main's place in a gale
    private var stack: ModelEntity?               // the main lying on the boom, reefed or lowered (sail/rig.js)
    private let plan: SailPlan
    private var last: TimeInterval?
    /// Where the headsail's clew is now, boat space, or nil when she has none set.
    var jibClew: SIMD3<Float>? { jib.flatMap { $0.entity.isEnabled ? $0.point(1, 0) : nil } }
    /// Where the trysail's clew is now, boat space, or nil when it isn't set.
    var trysailClew: SIMD3<Float>? { trysail.flatMap { $0.entity.isEnabled ? $0.point(1, 0) : nil } }
    private var tales: [Telltale] = []
    private var shown: Set<String> = ["headLuff", "headLeech", "mainLuff", "mainLeech", "shrouds"], size = "normal"
    private let vane = Entity()                     // the arrow at the masthead, into the apparent wind (sail/rig.js)
    private var yarns: [Entity] = []                // wool on the shrouds at about eye height, port and starboard

    init(plan: SailPlan) {
        self.plan = plan
        group.name = "sails"
        let m = SailCloth(kind: "main", luff: (plan.neck, plan.head), clew: plan.clew, area: plan.mainArea, battens: plan.battens, nu: 14, nv: 26, pivot: plan.pivot, throat: plan.throat)
        m.entity.name = "main"
        group.addChild(m.entity)
        main = m
        let len: Float = plan.mono ? 0.16 : 0.3
        // wool a hand's breadth back from the luff, both sides; ribbons on the leech at the batten ends
        for v in [0.3, 0.55, 0.8] as [Float] { for side in [Telltale.Kind.wind, .lee] { tales.append(Telltale(in: group, at: v, kind: side, length: len, main: true)) } }
        let nb = max(plan.battens.n, 3)
        for k in 1...nb { tales.append(Telltale(in: group, at: Float(k) / (Float(nb) + 0.6), kind: .leech, length: len * 1.3, main: true)) }
        if let j = plan.jib {
            let kite = plan.jibPole ? plan.kite?.foot ?? 0 : 0
            let s = SailCloth(kind: plan.jibKind, luff: (j.tack, j.head), clew: j.clew, area: plan.jibArea, battens: .init(), nu: kite > 0 ? 18 : 14, nv: 24, kite: kite)
            s.entity.name = "jib"
            group.addChild(s.entity)
            jib = s
            if kite == 0 { for v in [0.14, 0.3, 0.5, 0.7] as [Float] { for side in [Telltale.Kind.wind, .lee] { tales.append(Telltale(in: group, at: v, kind: side, length: len, main: false)) } }
            for v in [0.25, 0.5, 0.75] as [Float] { tales.append(Telltale(in: group, at: v, kind: .leech, length: len * 1.3, main: false)) } }
        }
        if let t = plan.trysail {
            let s = SailCloth(kind: "trysail", luff: (t.tack, t.head), clew: t.clew, area: t.area, battens: .init(), nu: 12, nv: 16)
            s.entity.name = "trysail"
            s.entity.isEnabled = false
            group.addChild(s.entity)
            trysail = s
        }
        // the masthead arrow, as sail/rig.js makes it: a shaft, a head forward and a fin aft, in orange
        let k: Float = plan.mono ? 0.45 : 1.1, orange = UnlitMaterial(color: UIColor(red: 1, green: 0.353, blue: 0.212, alpha: 1))
        let pieces: [(MeshResource, SIMD3<Float>)] = [(.generateBox(size: [0.024, 0.024, 1]), [0, 0, 0]),
                                                      (.generateCone(height: 0.2, radius: 0.06), [0, 0, -0.55]),
                                                      (.generateBox(size: [0.012, 0.16, 0.24]), [0, 0, 0.42])]
        for (mesh, at) in pieces {
            let e = ModelEntity(mesh: mesh, materials: [orange])
            e.position = at
            if at.z < -0.1 { e.orientation = simd_quatf(angle: -.pi / 2, axis: [1, 0, 0]) }      // the cone points forward
            vane.addChild(e)
        }
        vane.scale = [k, k, k]
        vane.position = [0, plan.mast.x + (plan.mono ? 0.35 : 1.1), -plan.mast.y]
        group.addChild(vane)
        let red = UnlitMaterial(color: UIColor(red: 0.85, green: 0.2, blue: 0.17, alpha: 1))
        for sd in [Float(-1), 1] {
            let pivot = Entity(), wool = ModelEntity(mesh: .generateBox(size: [0.012, 0.012, plan.mono ? 0.22 : 0.4]), materials: [red])
            wool.position = [0, 0, (plan.mono ? 0.22 : 0.4) / 2]
            pivot.addChild(wool)
            pivot.position = [sd * plan.shroud.x, plan.shroud.y, plan.shroud.z]
            group.addChild(pivot)
            yarns.append(pivot)
        }
        let canvas = SimpleMaterial(color: UIColor(red: 0.545, green: 0.565, blue: 0.584, alpha: 1), roughness: 0.9, isMetallic: false)
        let st = ModelEntity(mesh: .generateBox(width: 2, height: 2, depth: 3, cornerRadius: 0.95), materials: [canvas])
        st.name = "mainStack"
        group.addChild(st)
        stack = st
    }

    /// Which sets of telltales to show, and how large, as the menu's View page has them (sail/rig.js: longer by the root of it, as thick by the whole).
    func show(_ sets: Set<String>, size: String) {
        guard sets != shown || size != self.size else { return }
        shown = sets; self.size = size
        let k: Float = size == "huge" ? 4 : size == "large" ? 2.2 : 1
        for t in tales { t.scale = [sqrt(k), k, k] }
        for y in yarns { y.scale = [k, k, sqrt(k)]; y.isEnabled = sets.contains("shrouds") }
    }

    func update(_ s: SailState) {
        let now = Date().timeIntervalSinceReferenceDate
        let dt = Float(min(max(now - (last ?? now), 0), 0.1))
        last = now
        let up = s.hoisted, keep = s.keep, angle = Spars.boomAngle(s, sailing: true)
        if let main {
            main.entity.isEnabled = up > 0.04
            if main.entity.isEnabled {
                main.update(dt, angle: angle, side: s.mainSide, luff: Float(s.mainLuff), stall: Float(s.mainStall), draw: max(0.03, up * keep),
                            flat: s.mainDepth, wind: s.mainWind, twist: s.mainTwist, aback: s.aback)
            }
        }
        if let trysail {
            trysail.entity.isEnabled = s.tryUp > 0.04
            if trysail.entity.isEnabled {
                trysail.update(dt, angle: s.trysail, side: s.mainSide, luff: Float(s.mainLuff), stall: Float(s.mainStall), draw: s.tryUp, flat: 1, wind: s.mainWind, twist: 0, aback: 0)
            }
        }
        // the main gathered on the boom: more of it as it is reefed or lowered (sail/rig.js)
        if let stack {
            let stowed = up < 0.04 && abs(angle) < 0.5
            stack.isEnabled = !stowed
            let M = plan, E = M.pivot - M.clew.y, a = angle * .pi / 180
            let bulk = (M.mono ? min(0.085, 0.03 * E) : min(0.2, 0.04 * E)) * (0.35 + 0.65 * sqrt(min(max(1 - up * keep, 0), 1)))
            let d = E * 0.5, lift = (M.mono ? 0.06 : 0.13) + bulk * 0.75
            stack.position = [sin(a) * d, M.neck.x + (M.clew.x - M.neck.x) * d / E + lift, -M.pivot + cos(a) * d]
            stack.orientation = simd_quatf(angle: a, axis: [0, 1, 0]) * simd_quatf(angle: -atan2(M.clew.x - M.neck.x, E), axis: [1, 0, 0])
            stack.scale = [bulk, bulk * 1.15, E * 0.31]
        }
        if let jib {
            jib.entity.isEnabled = s.unfurled > 0.03 && s.headsail >= 0
            if jib.entity.isEnabled, plan.jibPole {
                jib.fly(dt, angle: s.jib, side: s.jibSide, luff: Float(s.jibLuff), stall: Float(s.jibStall), draw: s.unfurled, wind: s.jibWind, hold: s.hold)
            } else if jib.entity.isEnabled {
                jib.update(dt, angle: s.jib, side: s.jibSide, luff: Float(s.jibLuff), stall: Float(s.jibStall), draw: s.unfurled,
                           flat: s.jibDepth, wind: s.jibWind, twist: s.jibTwist, aback: 0)
            }
        }
        // the masthead arrow turns into the apparent wind; the shrouds' wool streams away from it, limp in light air
        let awa = Float(s.awa) * .pi / 180, V = Float(s.aws)
        vane.orientation = simd_quatf(angle: -awa, axis: [0, 1, 0])
        for (i, y) in yarns.enumerated() {
            let calm = min(max(1.1 - V / 9, 0), 0.95), flap = min(max(V / 60, 0.03), 0.35) * sin(Float(now.truncatingRemainder(dividingBy: 1000)) * 9 + Float(i) * 2)
            let d = simd_normalize(SIMD3<Float>(-sin(awa) + flap, -calm * 2, cos(awa) + flap * 0.5))
            y.orientation = simd_quatf(from: [0, 0, 1], to: d)
        }
        // the telltales ride on the cloth; the main's only on what is set of it, and the headsail's only while it is mostly out
        let t = Float(now.truncatingRemainder(dividingBy: 1000))
        let set = max(0.05, up * keep)
        for w in tales {
            let sail = w.main ? main : jib
            guard shown.contains(w.set), let sail, sail.entity.isEnabled, w.main ? up * keep > w.v + 0.05 : s.unfurled > 0.5 else { w.hide(); continue }
            let v = w.main ? w.v / set : w.v
            let side = w.main ? s.mainSide : s.jibSide, twist = w.main ? s.mainTwist : s.jibTwist
            // a leech too closed (sheeted hard, too little twist) stalls the upper ribbons, as sail/rig.js has it
            let closed = w.kind == .leech ? min(max((w.v - 0.35) * max(0, 5 - twist) / 6, 0), 0.8) : 0
            w.place(on: sail, v: v, side: side)
            w.blow(luff: Float(w.main ? s.mainLuff : s.jibLuff), stall: Float(w.main ? s.mainStall : s.jibStall) + closed / 2, at: t)
        }
    }
}

/// One sail as sail/rig.js's Sail draws it: a grid of points, rows from the foot to the head and columns from the luff to the leech,
/// laid out again every frame. The leech's round (and a main's square top) are made to give the sail its specified area.
@MainActor
final class SailCloth {
    static let camber: [String: Float] = ["storm": 0.08, "trysail": 0.09, "main": 0.1, "jib": 0.11, "genoa": 0.14, "code0": 0.15, "gennaker": 0.23, "spinnaker": 0.3, "symmetric": 0.24]
    static let twistOf: [String: Float] = ["storm": 8, "trysail": 8, "main": 9, "jib": 10, "genoa": 12, "code0": 12, "gennaker": 14, "spinnaker": 10, "symmetric": 0]
    static let short: Float = 0.32           // a batten that does not run right across reaches this share of the chord in from the leech

    let entity: ModelEntity
    let kind: String
    let nu: Int, nv: Int
    private let f: SIMD2<Float>, h: SIMD2<Float>, clew: SIMD2<Float>     // [height, metres forward of the stern]
    private let P: Float, foot: Float
    private var top: Float = 0.02, round: Float = 0
    private let battens: SailPlan.Battens
    private let mesh: LowLevelMesh
    private var points: [SIMD3<Float>]
    private var normals: [SIMD3<Float>]
    private var t = Float.random(in: 0...9)
    private let pivot: Float?                    // a main: the mast it swings about, which on a lateen rig stands aft of the tack
    private let throat: SIMD2<Float>?            // a sprit sail: where its luff leaves the mast for the peak
    private let kiteFoot: Float                  // a symmetric spinnaker's foot (0: any other sail)
    private var ends: (SIMD3<Float>, SIMD3<Float>)?       // its two lower corners, port and starboard, easing across in a gybe

    init(kind: String, luff: (SIMD2<Float>, SIMD2<Float>), clew: SIMD2<Float>, area: Float, battens: SailPlan.Battens, nu: Int, nv: Int, kite: Float = 0, pivot: Float? = nil, throat: SIMD2<Float>? = nil) {
        self.kind = kind; self.nu = nu; self.nv = nv; self.battens = battens; kiteFoot = kite
        self.pivot = pivot; self.throat = throat
        f = luff.0; h = luff.1; self.clew = clew
        P = h.x - f.x
        foot = f.y - clew.y
        points = Array(repeating: .zero, count: (nu + 1) * (nv + 1))
        normals = points
        var top: Float = 0.02, round: Float = 0
        if kind == "main", throat == nil, P > 0, foot > 0 { top = min(max(2 * (area / (P * foot) - 0.075) - 1, 0.03), 0.45) }
        let shape = (kind: kind, f: f, h: h, clew: clew, P: P, foot: foot, top: top, throat: throat)
        let a0 = Self.base(shape, 0), a1 = Self.base(shape, 1)
        if area > 0, abs(a1 - a0) > 1e-4 { round = min(max((area - a0) / (a1 - a0), -0.12), 0.9) }
        self.top = top; self.round = round

        var desc = LowLevelMesh.Descriptor()
        desc.vertexCapacity = points.count
        desc.indexCapacity = nu * nv * 6
        desc.indexType = .uint32
        desc.vertexAttributes = [
            .init(semantic: .position, format: .float3, offset: 0),
            .init(semantic: .normal, format: .float3, offset: 12),
            .init(semantic: .uv0, format: .float2, offset: 24),
        ]
        desc.vertexLayouts = [.init(bufferIndex: 0, bufferStride: 32)]
        mesh = try! LowLevelMesh(descriptor: desc)
        let w = UInt32(nu + 1)
        mesh.withUnsafeMutableIndices { raw in
            let out = raw.bindMemory(to: UInt32.self)
            var k = 0
            for r in 0..<UInt32(nv) {
                for c in 0..<UInt32(nu) {
                    let a = r * w + c
                    for i in [a, a + w, a + 1, a + 1, a + w, a + w + 1] { out[k] = i; k += 1 }
                }
            }
        }
        // room for the sail swung right out either way, and its belly
        let reach = max(abs(foot), P * 0.35, kite * 1.6) + 1.5, fwd = max(f.y, h.y, clew.y) + kite
        mesh.parts.replaceAll([LowLevelMesh.Part(indexCount: nu * nv * 6, topology: .triangle,
                                                 bounds: BoundingBox(min: [-reach, min(f.x, clew.x) - 1, -fwd - reach], max: [reach, h.x + 1, -min(f.y, h.y, clew.y) + reach]))])
        entity = ModelEntity(mesh: try! MeshResource(from: mesh), materials: [Self.material(battens: kind == "main" ? battens.n : 0, storm: kind == "storm" || kind == "trysail")])
    }

    private typealias Shape = (kind: String, f: SIMD2<Float>, h: SIMD2<Float>, clew: SIMD2<Float>, P: Float, foot: Float, top: Float, throat: SIMD2<Float>?)
    private func chord(_ v: Float, _ b: Float) -> Float { Self.chord((kind, f, h, clew, P, foot, top, throat), v, b) }
    /// Where the luff is at fraction v of the height, metres forward of the stern.
    private static func luffAt(_ S: Shape, _ v: Float) -> Float {
        guard let C = S.throat else { return S.f.y + (S.h.y - S.f.y) * v }
        let t = (C.x - S.f.x) / (S.h.x - S.f.x)
        return v < t ? S.f.y + (C.y - S.f.y) * v / t : C.y + (S.h.y - C.y) * (v - t) / (1 - t)
    }
    /// Width of the flat sail at fraction v of the way up, fore and aft, from the luff to the leech, with a leech round of b.
    private static func chord(_ S: Shape, _ v: Float, _ b: Float) -> Float {
        let mix = { (a: Float, b: Float, f: Float) in a + (b - a) * f }
        let leech = S.kind == "main" ? mix(S.clew.y, S.h.y - S.top * S.foot, v) : mix(S.clew.y, S.h.y, v)
        return max(0, luffAt(S, v) - leech + b * S.foot * sin(.pi * pow(v, 0.9)))
    }
    /// The flat area with a leech round of b.
    private static func base(_ S: Shape, _ b: Float) -> Float {
        let n = 60, (kind, f, h, clew, P, foot) = (S.kind, S.f, S.h, S.clew, S.P, S.foot)
        if kind != "main" {
            var A: Float = 0
            for i in 0..<n { A += sin(.pi * pow((Float(i) + 0.5) / Float(n), 0.9)) / Float(n) }
            return 0.5 * abs((h.x - f.x) * (clew.y - f.y) - (h.y - f.y) * (clew.x - f.x)) + b * foot * A * (h.x - clew.x)
        }
        var A: Float = 0
        for i in 0..<n { A += chord(S, (Float(i) + 0.5) / Float(n), b) * (P / Float(n)) }
        return A
    }

    /// Boat-space point of the grid, u along the chord and v up the sail, both 0..1.
    func point(_ u: Float, _ v: Float) -> SIMD3<Float> { points[index(u, v)] }
    func normal(_ u: Float, _ v: Float) -> SIMD3<Float> { normals[index(u, v)] }
    func index(_ u: Float, _ v: Float) -> Int {
        Int((min(max(v, 0), 1) * Float(nv)).rounded()) * (nu + 1) + Int((min(max(u, 0), 1) * Float(nu)).rounded())
    }

    /// As sail/rig.js's Sail.update. angle: degrees off the centreline, + to starboard; side: the leeward side; luff, stall: 0..1;
    /// draw: what share of the sail is set (main: hoisted and reefed share of the luff; headsail: unfurled share of the area);
    /// flat: the physics' depth; wind: apparent wind on it, m/s; twist: degrees more; aback: battens still curved the old way.
    func update(_ dt: Float, angle: Float, side: Float, luff: Float, stall: Float, draw: Float, flat: Float, wind: Float, twist: Float, aback: Float) {
        let main = kind == "main", whole = kind == "storm" || kind == "trysail", up = whole ? max(0.03, draw) : 1
        let light = kind == "gennaker" || kind == "spinnaker" || kind == "symmetric"
        t += dt * min(max(0.5 + wind * 0.22, 1), 5)
        let roll = main || whole ? 0 : (1 - sqrt(min(max(draw, 0), 1))) * foot
        let hold = battens.hold
        let d = (Self.camber[kind] ?? 0.11) * (main || !light ? 0.45 + 0.55 * flat : 1) * (1 - 0.65 * luff * (1 - 0.6 * hold))
        let tw = (Self.twistOf[kind] ?? 10) * (1 + abs(angle) / 60) + twist
        let shake = (luff * 0.085 + 0.004 + stall * 0.006) * (1 - 0.5 * hold)
        // battens: stiff along their length, so the cloth at each one keeps the sail's curve and does not shake. aback: how many at
        // the top are still curved the old way, after a tack in light air; the cloth above them is cambered to windward
        let nb = battens.n, full = battens.full, gap = 1 / (Float(nb) + 0.6)
        let turn = aback > 0 ? (Float(nb) - aback + 0.5) / (Float(nb) + 0.6) : 2
        let rise = clew.x - f.x, spar = angle * .pi / 180
        for j in 0...nv {
            let q = Float(j) / Float(nv), v = main ? 1 - draw + draw * q : q
            let yl = main ? f.x + P * draw * q : mix(f.x, h.x, v * up), sl = main ? Self.luffAt((kind, f, h, clew, P, foot, top, throat), q * draw) : mix(f.y, h.y, v * up)
            let ch = max(0.015, chord(v, round) - roll)
            let a = (angle + side * tw * sin(v * .pi / 2)) * .pi / 180, ca = cos(a), sa = sin(a)
            let sag = light ? side * 0.075 * P * sin(.pi * v) : main ? 0 : side * 0.008 * P * sin(.pi * v)
            let deep = d * (light ? 0.5 + 0.5 * sin(.pi * min(1, v + 0.12)) : 1)
            let k = nb > 0 ? min(max(Int((q / gap).rounded()), 1), nb) : 0
            let near: Float = k > 0 ? exp(-pow((q - Float(k) / (Float(nb) + 0.6)) / (0.22 * gap), 2)) : 0
            let across = k > nb - full
            let way = 1 - 2 * smooth((q - turn) / (0.7 * gap) + 0.5)
            // how far ahead of the mast this piece of the luff stands: it swings about the mast with its spar
            let fore = pivot.map { sl - $0 } ?? 0, swing = SIMD2<Float>(-sin(spar) * fore, (1 - cos(spar)) * fore)
            for i in 0...nu {
                let u = Float(i) / Float(nu)
                let still = 1 - 0.92 * near * (across ? 1 : smooth((u - 1 + Self.short) / 0.08 + 1))
                let wave = still * (shake * u * sin(t * 9 - u * 8 + v * 5) + shake * 0.5 * u * sin(t * 14.3 - u * 13 - v * 9))
                let out = (side * way * deep * belly(u) + wave) * ch, back = u * ch
                points[j * (nu + 1) + i] = [sag + sa * back + ca * out + swing.x, yl + rise * u * (1 - v), -sl + ca * back - sa * out + swing.y]
            }
        }
        finish { j in
            let q = Float(j) / Float(nv), a = (angle + side * tw * sin((main ? 1 - draw + draw * q : q) * .pi / 2)) * .pi / 180
            return SIMD3<Float>(cos(a), 0, -sin(a)) * side
        }
    }

    /// As sail/rig.js's Kite.update: a symmetric spinnaker, its tack held out at the end of the pole (or a catamaran's tack line),
    /// its clew out along the sail's angle, the two corners easing across when she gybes; the head at the masthead, the foot
    /// lifting as it fills, the windward edge curling first as it luffs. hold: the held corner, boat space.
    func fly(_ dt: Float, angle: Float, side: Float, luff: Float, stall: Float, draw: Float, wind: Float, hold: SIMD3<Float>) {
        t += dt * min(max(0.5 + wind * 0.22, 1), 5)
        let a = angle * .pi / 180, k: Float = dt > 0 && ends != nil ? 1 - exp(-dt * 1.6) : 1
        let T = hold, C = SIMD3<Float>(hold.x + sin(a) * kiteFoot, clew.x - luff * 0.1 * kiteFoot, hold.z + cos(a) * kiteFoot)
        let (port, stbd) = side > 0 ? (T, C) : (C, T)
        if let e = ends { ends = (e.0 + (port - e.0) * k, e.1 + (stbd - e.1) * k) } else { ends = (port, stbd) }
        let (A, B) = side > 0 ? ends! : (ends!.1, ends!.0)
        let H = SIMD3<Float>(0, h.x, -h.y)
        var chord = B - A; chord.y = 0
        let W = simd_length(chord); chord = W > 1e-4 ? chord / W : [0, 0, 1]
        let n = SIMD3<Float>(side * chord.z, 0, -side * chord.x), rise = h.x - f.x, set = 0.12 + 0.88 * min(max(draw, 0), 1)
        let full = Self.camber["symmetric"]! * (1 - 0.45 * luff), shake = luff * 0.06 + 0.004 + stall * 0.006
        for j in 0...nv {
            let v = Float(j) / Float(nv), w = pow(max(0, 1 - pow(v, 1.8)), 0.8) * set
            let fly = 0.15 * rise * sin(.pi * pow(v, 0.85)) * set * (1 - 0.4 * luff)
            for i in 0...nu {
                let u = Float(i) / Float(nu), g = 0.5 + (u - 0.5) * w
                let curl = luff * 0.16 * max(0, 1 - u / 0.35) * sin(.pi * min(1, v + 0.15))       // the windward edge falls in first
                let out = (full * 4 * u * (1 - u) * (w / set) - curl + shake * sin(t * 9 - u * 8 + v * 5) * sin(.pi * u)) * W * set + fly
                let x = mix(A.x + (B.x - A.x) * g, H.x, v) + n.x * out
                let y = mix(A.y + (B.y - A.y) * g, H.y, v) + 0.1 * W * 4 * u * (1 - u) * pow(1 - v, 3)
                let z = mix(A.z + (B.z - A.z) * g, H.z, v) + n.z * out
                points[j * (nu + 1) + i] = [x, y, z]
            }
        }
        finish { _ in n }
    }

    /// Normals across the grid, turned to the side the sail fills to (lee: that side, for each row), and the mesh's vertices.
    private func finish(lee: (Int) -> SIMD3<Float>) {
        let w = nu + 1
        for j in 0...nv {
            let lee = lee(j)
            for i in 0...nu {
                let du = points[j * w + min(i + 1, nu)] - points[j * w + max(i - 1, 0)]
                let dv = points[min(j + 1, nv) * w + i] - points[max(j - 1, 0) * w + i]
                var n = simd_cross(dv, du)
                let l = simd_length(n)
                n = l > 1e-9 ? n / l : lee
                normals[j * w + i] = simd_dot(n, lee) < 0 ? -n : n
            }
        }
        mesh.withUnsafeMutableBytes(bufferIndex: 0) { raw in
            let o = raw.bindMemory(to: Float.self)
            for j in 0...nv {
                for i in 0...nu {
                    let k = j * w + i, p = points[k], n = normals[k], b = k * 8
                    o[b] = p.x; o[b + 1] = p.y; o[b + 2] = p.z
                    o[b + 3] = n.x; o[b + 4] = n.y; o[b + 5] = n.z
                    o[b + 6] = Float(i) / Float(nu); o[b + 7] = Float(j) / Float(nv)
                }
            }
        }
    }

    private func mix(_ a: Float, _ b: Float, _ f: Float) -> Float { a + (b - a) * f }
    private func smooth(_ x: Float) -> Float { let u = min(max(x, 0), 1); return u * u * (3 - 2 * u) }
    private func belly(_ u: Float) -> Float { pow(u, 0.75) * pow(1 - u, 1.05) * 3.4 }      // fullest about 40% back from the luff

    private static func material(battens: Int, storm: Bool) -> PhysicallyBasedMaterial {
        var cloth = PhysicallyBasedMaterial()
        let dye: UIColor = storm ? UIColor(red: 1, green: 0.44, blue: 0.12, alpha: 1) : .white       // storm sails are orange, to be seen
        if let tex = Paint.texture("cloth \(battens)", { Cloth.image(battens: battens) }) {
            cloth.baseColor = .init(tint: dye, texture: .init(tex))
        } else {
            cloth.baseColor = .init(tint: storm ? dye : UIColor(red: 0.95, green: 0.95, blue: 0.93, alpha: 1))
        }
        cloth.roughness = 0.75
        cloth.faceCulling = .none
        cloth.sheen = .init(tint: .init(white: 0.4, alpha: 1))
        return cloth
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
/// It rides on the cloth where sail/rig.js puts it: the wool two columns back from the luff, the ribbons on the leech.
@MainActor
final class Telltale {
    enum Kind { case wind, lee, leech }
    let main: Bool
    let kind: Kind
    let v: Float
    private let pivot = Entity()
    private var aft: SIMD3<Float> = [0, 0, 1], out: SIMD3<Float> = [1, 0, 0]
    private let phase = Float.random(in: 0...9)

    init(in group: Entity, at v: Float, kind: Kind, length: Float, main: Bool) {
        self.kind = kind; self.main = main; self.v = v
        let colour: UIColor = kind == .wind ? UIColor(red: 0.85, green: 0.2, blue: 0.17, alpha: 1)
            : kind == .lee ? UIColor(red: 0.12, green: 0.62, blue: 0.33, alpha: 1) : UIColor(red: 0.94, green: 0.63, blue: 0.13, alpha: 1)
        let yarn = ModelEntity(mesh: .generateBox(size: [length, 0.012, kind == .leech ? 0.025 : 0.012]), materials: [UnlitMaterial(color: colour)])     // wool a little thicker than life, to read at a distance
        yarn.position = [length / 2, 0, 0]
        pivot.addChild(yarn)
        pivot.isEnabled = false
        group.addChild(pivot)
    }

    func hide() { pivot.isEnabled = false }
    /// Which of the menu's sets it belongs to (src/settings.js TALES).
    var set: String { (main ? "main" : "head") + (kind == .leech ? "Leech" : "Luff") }
    var scale: SIMD3<Float> { get { pivot.scale } set { pivot.scale = newValue } }

    /// Put it on the sail at height v (0..1 of what is set): side, the side the sail fills to.
    func place(on sail: SailCloth, v: Float, side: Float) {
        pivot.isEnabled = true
        let u = kind == .leech ? 1 : Float(2) / Float(sail.nu)
        let p = sail.point(u, v), n = sail.normal(u, v)               // n: out of the sail on its leeward side
        let behind = kind == .leech ? sail.point(Float(sail.nu - 2) / Float(sail.nu), v) : p
        let ahead = kind == .leech ? p : sail.point(Float(6) / Float(sail.nu), v)
        let dir = ahead - behind
        aft = simd_length(dir) > 1e-5 ? simd_normalize(dir) : [0, 0, 1]
        let s: Float = kind == .lee ? 1 : kind == .wind ? -1 : 0
        pivot.position = p + n * 0.02 * s
        out = kind == .wind ? -n : n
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
    private var rudders: [(entity: Entity, at: SIMD3<Float>)] = []     // with her tiller; a beach cat has one on each hull
    private var tillerBar: (entity: Entity, length: Float)?     // and a bar between their tillers, which keeps square to her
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
        if let plan { mast = [0, 0, -plan.pivot]; track = plan.track; carMax = plan.carMax }
        car = boat?.findEntity(named: "car_main")
        leadCars = ["car_p", "car_s"].map { boat?.findEntity(named: $0) }
        if let plan { jibLead = plan.jibLead; jibSelf = plan.jibSelf }
        if let e = boat?.findEntity(named: "car_self"), let at = parts?["car_self"]?.at, at.count == 3 { selfCar = (e, [at[0], at[1], at[2]]) }
        for (name, info) in parts ?? [:] {
            guard let e = boat?.findEntity(named: name), let at = info.point else { continue }
            if name.hasPrefix("wheel") { wheels.append((e, at, info.tilt ?? 0)) } else if ["rudder", "rudder0", "rudder1"].contains(name) { rudders.append((e, at)) }
            else if name == "tillerbar" { tillerBar = (e, info.length ?? 0.8) }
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
        let helm = sailing ? s.rudder : 0
        for r in rudders {
            let p = r.at
            r.entity.orientation = simd_quatf(angle: helm, axis: [0, 1, 0])
            r.entity.position = [p.x - cos(helm) * p.x - sin(helm) * p.z, 0, p.z - cos(helm) * p.z + sin(helm) * p.x]
        }
        if let (e, length) = tillerBar { e.position = [-sin(helm) * length, 0, (1 - cos(helm)) * length] }
        mainStow?.isEnabled = !sailing || (s.hoisted < 0.04 && abs(angle) < 0.5)
        for j in jibStows { j.isEnabled = !sailing || s.unfurled < 0.05 }
    }
}
