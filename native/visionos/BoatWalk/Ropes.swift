import RealityKit
import simd
import UIKit

/// The sheets, drawn as ropes the way sail/rig.js draws them: straight between the points they pass, as a sheet under
/// load is. The mainsheet runs from its block under the boom to its tails' ends, two parts of it, moving with the
/// traveller; the headsail's working sheet runs from the clew to its car, then through its blocks aft to the winch,
/// and its slack sheet is left out. Where the model has no car of its own, a block is drawn at the lead, and every
/// bend after it gets a small fitting.
@MainActor
final class Ropes {
    let group = Entity()
    private let sheeting: Sheeting
    private var mainParts: [[ModelEntity]] = []      // the mainsheet's two parts, up to two lengths each
    private var jibParts: [ModelEntity] = []          // the working headsail sheet, a length between each pair of points
    private var fittings: [ModelEntity] = []
    private let car: ModelEntity                      // the headsail sheet's block, where the model has no car there
    private var leads: [SIMD3<Float>] = []            // where the headsail sheets turn down, port and starboard
    private let ownCar: Bool                          // the model has its own car at the lead, which Spars slides
    private let neck: SIMD2<Float>, clew: SIMD2<Float>
    private let jibLead: Float, jibSelf: (s: Float, half: Float, bow: Float)?
    private let track: Float, carMax: Float
    // a symmetric spinnaker's rigging, as sail/rig.js draws it (blue): a monohull's pole, its guy, lift and downhaul;
    // a catamaran's two tack lines to her bows
    private var pole: ModelEntity?
    private var guy: [ModelEntity] = [], lift: [ModelEntity] = [], down: [ModelEntity] = [], tackLines: [[ModelEntity]] = []
    private var poleFoot: SIMD3<Float> = .zero, liftAt: SIMD3<Float> = .zero, downAt: SIMD3<Float> = .zero
    private var rails: [SIMD3<Float>] = [], bows: [SIMD3<Float>] = []
    // the trysail's sheet, to the quarter to leeward; and the whisker pole that holds a headsail out to windward, with its lift
    private var trySheet: [ModelEntity] = [], quarters: [SIMD3<Float>] = []
    private let whisker: ModelEntity, whiskerLift: ModelEntity, liftHeight: Float

    /// deck: where a line dropped down from a point (boat space) meets her deck, for a lead the sheeting doesn't give.
    init(_ sheeting: Sheeting, plan: SailPlan, parts: [String: PartInfo]?, deck: (SIMD3<Float>, Float) -> Float?) {
        self.sheeting = sheeting
        neck = plan.neck; clew = plan.clew; jibLead = plan.jibLead; jibSelf = plan.jibSelf; track = plan.track; carMax = plan.carMax
        let r = sheeting.r
        let unit = MeshResource.generateCylinder(height: 1, radius: 1)
        let rope = SimpleMaterial(color: UIColor(red: 0.91, green: 0.894, blue: 0.847, alpha: 1), roughness: 0.9, isMetallic: false)
        let red = SimpleMaterial(color: UIColor(red: 0.71, green: 0.282, blue: 0.227, alpha: 1), roughness: 0.9, isMetallic: false)
        let black = SimpleMaterial(color: UIColor(red: 0.09, green: 0.098, blue: 0.106, alpha: 1), roughness: 0.5, isMetallic: false)
        let length = { (m: SimpleMaterial) -> ModelEntity in
            let e = ModelEntity(mesh: unit, materials: [m]); e.scale = [r, 1, r]; e.isEnabled = false; return e
        }
        func lead(_ side: Sheeting.Side) -> SIMD3<Float> {
            if let lead = side.lead { return lead }
            guard let d = side.deck else { return .zero }
            return [d.t, deck([d.t, d.from, -d.s], d.from + 1).map { max($0, d.low) } ?? d.low, -d.s]
        }
        let alloy = SimpleMaterial(color: UIColor(red: 0.79, green: 0.8, blue: 0.82, alpha: 1), roughness: 0.35, isMetallic: true)
        whisker = ModelEntity(mesh: unit, materials: [alloy]); whisker.isEnabled = false
        whiskerLift = length(rope)
        liftHeight = plan.jib.map { $0.tack.x + ($0.head.x - $0.tack.x) * 0.45 } ?? 0
        if let t = sheeting.trysail { trySheet = [length(rope), length(rope)]; quarters = t.sides.map(lead) }
        if sheeting.main != nil { mainParts = (0..<2).map { _ in (0..<2).map { _ in length(rope) } } }
        if let j = sheeting.jib {
            jibParts = (0..<(j.sides.map(\.tails.count).max() ?? 0) + 3).map { _ in length(red) }
            leads = j.sides.map(lead)
        }
        let size = sheeting.block
        car = ModelEntity(mesh: .generateSphere(radius: size * 0.7), materials: [black]); car.isEnabled = false
        fittings = (0..<6).map { _ in let e = ModelEntity(mesh: .generateSphere(radius: size * 0.45), materials: [black]); e.isEnabled = false; return e }
        ownCar = jibSelf != nil ? parts?["car_self"] != nil : sheeting.jib?.fitted == true
        for e in mainParts.flatMap({ $0 }) + jibParts + fittings + trySheet + [car, whisker, whiskerLift] { group.addChild(e) }

        if plan.jibPole, let k = plan.kite, let j = plan.jib {
            let blue = SimpleMaterial(color: UIColor(red: 0.184, green: 0.373, blue: 0.659, alpha: 1), roughness: 0.9, isMetallic: false)
            func at(_ t: Float, _ s: Float, _ from: Float, _ low: Float) -> SIMD3<Float> {
                [t, deck([t, from, -s], from + 1).map { max($0, low) } ?? low, -s]
            }
            if k.beam > 0 {
                bows = [-1, 1].map { at($0 * k.beam, j.tack.y - 0.45, j.tack.x + 0.5, k.deck - 0.4) }
                tackLines = (0..<2).map { _ in [length(blue)] }
            } else {
                let metal = SimpleMaterial(color: UIColor(red: 0.79, green: 0.8, blue: 0.82, alpha: 1), roughness: 0.35, isMetallic: true)
                let p = ModelEntity(mesh: .generateCylinder(height: 1, radius: min(max(k.len * 0.009, 0.028), 0.055)), materials: [metal])
                p.isEnabled = false
                pole = p
                poleFoot = [0, j.tack.x, -k.s]
                liftAt = [0, j.tack.x + (j.head.x - j.tack.x) * 0.4, -k.s - 0.3]
                downAt = at(0, k.s + k.len * 0.55, j.tack.x - 0.2, k.deck - 0.2)
                if let r = k.rail { rails = [-1, 1].map { at($0 * r.x, r.y, k.deck + 1.2, k.deck - 0.1) + [0, 0.12, 0] } }
                guy = (0..<8).map { _ in length(blue) }
                lift = [length(blue)]; down = [length(blue)]
            }
            for e in guy + lift + down + tackLines.flatMap({ $0 }) + (pole.map { [$0] } ?? []) { group.addChild(e) }
        }
    }

    /// The spinnaker's pole and lines, from where the physics holds its tack (sail/rig.js _pole).
    private func kite(_ s: SailState) {
        let all = guy + lift + down + tackLines.flatMap { $0 }
        guard s.headsail >= 0, s.unfurled > 0.03, simd_length(s.hold) > 0.01 else {
            all.forEach { $0.isEnabled = false }; pole?.isEnabled = false
            return
        }
        let T = s.hold, win = s.jibSide > 0 ? 0 : 1                                // win: the windward side, 0 port
        if !bows.isEmpty {
            for (i, l) in tackLines.enumerated() { Self.lay(l, along: [T, bows[i]], r: sheeting.r) }
            return
        }
        if let pole {
            let d = T - poleFoot, L = simd_length(d)
            pole.isEnabled = L > 0.1
            if L > 0.1 {
                pole.position = (poleFoot + T) / 2
                pole.scale = [1, L, 1]
                pole.orientation = simd_quatf(from: [0, 1, 0], to: d / L)
            }
        }
        // the guy: held only once the pole is across; let go while it is gybed
        if abs(s.poleSide) > 0.9, rails.count == 2, leads.count == 2, let j = sheeting.jib {
            Self.lay(guy, along: [T, rails[win], leads[win]] + j.sides[win].tails, r: sheeting.r)
        } else { guy.forEach { $0.isEnabled = false } }
        Self.lay(lift, along: [T, liftAt], r: sheeting.r)
        Self.lay(down, along: [T, downAt], r: sheeting.r)
    }

    /// The whisker pole, from its foot on the mast to the clew it holds out (sail/rig.js _whisker).
    private func pole(_ s: SailState, clew: SIMD3<Float>?) {
        guard s.poleOut > 0.02, s.headsail >= 0 else { whisker.isEnabled = false; whiskerLift.isEnabled = false; return }
        var end = s.poleEnd
        if s.poleOut > 0.6, let clew, clew.x * end.x > 0 { end = clew }          // once it is out it goes where the sail goes
        Self.lay([whisker], along: [s.poleFoot, end], r: sheeting.r * 5)
        Self.lay([whiskerLift], along: [s.poleFoot + (end - s.poleFoot) * 0.9, [0, liftHeight, s.poleFoot.z]], r: sheeting.r)
    }

    /// clew, trysail: where the headsail's clew is, and the trysail's, when they're set.
    func update(_ s: SailState, clew jibClew: SIMD3<Float>?, trysail: SIMD3<Float>?) {
        pole(s, clew: jibClew)
        if let c = trysail, quarters.count == 2 {
            let q = quarters[s.mainSide > 0 ? 1 : 0]
            Self.lay(trySheet, along: [c] + (sheeting.trysail?.over.flatMap { Self.bend(c, q, $0) }.map { [$0] } ?? []) + [q], r: sheeting.r * 1.2)
        } else { trySheet.forEach { $0.isEnabled = false } }
        if pole != nil || !bows.isEmpty { kite(s) }
        let angle = Spars.boomAngle(s, sailing: true)
        // ---- the mainsheet, from its block under the boom down to its ends, which slide with the traveller
        if let m = sheeting.main, !m.ends.isEmpty, s.hoisted > 0.04 || abs(angle) >= 0.5 {
            let a = angle * .pi / 180, E = neck.y - clew.y, d = E * m.block
            let block: SIMD3<Float> = [sin(a) * d, neck.x + (clew.x - neck.x) * d / E - m.drop, -neck.y + cos(a) * d]
            let side: Float = angle > 0 ? 1 : angle < 0 ? -1 : 0
            let slide = side * track * min(max(Float(s.car) / max(carMax, 0.01), 0), 1)
            for (i, parts) in mainParts.enumerated() {
                var end = m.ends[i % m.ends.count]
                if m.ends.count < 2 { end.x += i == 1 ? 0.03 : -0.03 }
                end.x += slide
                var route = [block, end]
                if let e = m.over, let o = Self.bend(block, end, e) { route.insert(o, at: 1) }
                Self.lay(parts, along: route, r: sheeting.r)
            }
        } else { mainParts.flatMap { $0 }.forEach { $0.isEnabled = false } }

        // ---- the headsail's working sheet: clew, car, then its blocks aft to the winch
        guard let j = sheeting.jib, s.headsail >= 0, let p = jibClew, leads.count == 2 else {
            (jibParts + fittings + [car]).forEach { $0.isEnabled = false }
            return
        }
        let i = s.jibSide > 0 ? 1 : 0
        var q = leads[i]
        if let T = jibSelf {
            q.x = min(max(p.x * 0.9, -T.half), T.half)
            q.z = -(T.s + T.bow * q.x * q.x)
        } else { q.z -= Float(s.lead) * jibLead }
        var route = [p, q] + j.sides[i].tails
        if let e = j.over, let o = Self.bend(p, q, e) { route.insert(o, at: 1) }
        Self.lay(jibParts, along: route, r: sheeting.r)
        car.isEnabled = !ownCar
        car.position = q
        let first = route.firstIndex(of: q).map { $0 + 1 } ?? route.count
        for (k, f) in fittings.enumerated() {
            let at = first + k
            f.isEnabled = at < route.count - 1
            if f.isEnabled { f.position = route[at] }
        }
    }

    /// Lay a rope's lengths along its points; the lengths it doesn't need are hidden.
    static func lay(_ parts: [ModelEntity], along points: [SIMD3<Float>], r: Float) {
        for (k, e) in parts.enumerated() {
            guard k + 1 < points.count else { e.isEnabled = false; continue }
            let a = points[k], b = points[k + 1], d = b - a, L = simd_length(d)
            guard L > 1e-4 else { e.isEnabled = false; continue }
            var u = d / L
            if u.y < 0 { u = -u }                                  // a cylinder is the same either way up
            e.isEnabled = true
            e.position = (a + b) / 2
            e.scale = [r, L, r]
            e.orientation = simd_quatf(from: [0, 1, 0], to: u)
        }
    }

    /// Where the line from p to q would pass below an edge of the boat, the point on that edge; else nil (sail/rig.js bend).
    static func bend(_ p: SIMD3<Float>, _ q: SIMD3<Float>, _ e: Edge) -> SIMD3<Float>? {
        var t = e.t
        if let x = t, x < 0 { if p.x > 0 { return nil }; t = -x }
        let f: Float
        if let s = e.s { f = (-s - p.z) / (q.z - p.z) }
        else if let t { f = ((p.x < 0 ? -1 : p.x > 0 ? 1 : 0) * t - p.x) / (q.x - p.x) }
        else { return nil }
        guard f > 0.01, f < 0.99 else { return nil }
        var at = p + (q - p) * f
        if at.y >= e.y { return nil }
        at.y = e.y
        return at
    }
}
