import Foundation
import JavaScriptCore
import simd

/// One step of the simulator, as sim/sim.js step() returns it.
struct SailState {
    var origin: SIMD3<Float> = .zero          // the model's origin in the world: stern, centreline, waterline
    var rotation = simd_quatf(ix: 0, iy: 0, iz: 0, r: 1)
    var boom: Float = 0, jib: Float = 0       // degrees off the centreline, + to starboard
    var mainSide: Float = -1, jibSide: Float = -1
    var bsp: Double = 0, heading: Double = 0, heel: Double = 0
    var tws: Double = 0, twa: Double = 0, aws: Double = 0, awa: Double = 0
    var wheel: Double = 0, hoisted: Float = 1, unfurled: Float = 1
    var rudder: Float = 0                     // radians, + turning her to starboard
    var mainSheet: Double = 0, jibSheet: Double = 0   // the sheets: the angle each sail is let out to, degrees
    var crewTrims = true
    var mainLuff: Double = 0, mainStall: Double = 0, jibLuff: Double = 0, jibStall: Double = 0
    var headsail = 0                          // which of her headsails is set (-1: none)
    var car: Double = 0                       // the traveller: the boom's angle off the centreline with the sheet hard in, degrees
    var lead: Double = 0                      // the headsail cars: -1 right aft .. 1 right forward
    // what sail/rig.js shapes the sails from
    var keep: Float = 1                       // how much of the main's luff the reefs leave set
    var mainDepth: Float = 1, mainTwist: Float = 0     // depth 0.6..1 of the sail's own camber; twist, degrees more at the head
    var jibDepth: Float = 1, jibTwist: Float = 0
    var mainWind: Float = 5, jibWind: Float = 5        // the apparent wind on each sail, m/s
    var aback: Float = 0                      // the main's battens still curved the old way after a tack in light air
    // a symmetric spinnaker: the corner its pole (or tack line) holds to windward, boat space, and the pole's side (-1 port .. 1 starboard)
    var hold: SIMD3<Float> = .zero
    var poleSide: Float = 0

    init() {}
    init?(_ v: [Double]) {
        guard v.count >= 21 else { return nil }
        let f = v.map { Float($0) }
        origin = [f[0], f[1], f[2]]
        rotation = simd_quatf(ix: f[3], iy: f[4], iz: f[5], r: f[6])
        boom = f[7]; jib = f[8]; mainSide = f[9] < 0 ? -1 : 1; jibSide = f[10] < 0 ? -1 : 1
        bsp = v[11]; heading = v[12]; heel = v[13]; tws = v[14]; twa = v[15]; aws = v[16]; awa = v[17]
        wheel = v[18]; hoisted = f[19]; unfurled = f[20]
        if v.count >= 30 {
            rudder = f[21]; mainSheet = v[22]; jibSheet = v[23]; crewTrims = v[24] > 0.5
            mainLuff = v[25]; mainStall = v[26]; jibLuff = v[27]; jibStall = v[28]; headsail = Int(v[29])
        }
        if v.count >= 31 { car = v[30] }
        if v.count >= 32 { lead = v[31] }
        if v.count >= 40 {
            keep = f[32]; mainDepth = f[33]; mainTwist = f[34]; jibDepth = f[35]; jibTwist = f[36]
            mainWind = f[37]; jibWind = f[38]; aback = f[39]
        }
        if v.count >= 44 { hold = [f[40], f[41], -f[42]]; poleSide = f[43] }
    }
}

/// Where the sheets come to their winches (boat space), from sail/sheeting.js: the mainsheet's tails, and the set
/// headsail's port and starboard winches (none for a self-tacker).
struct Winches {
    var main: [SIMD3<Float>] = []
    var jib: [SIMD3<Float>] = []              // port, then starboard
}

/// An edge of the boat a sheet bears on when it runs far out (sail/sheeting.js `over`): the line across her at s
/// (metres forward of the stern), or along her at t off the centreline (t < 0: on the port side only), at height y.
struct Edge {
    var s: Float?
    var t: Float?
    var y: Float
}

/// How the sheets run, from sail/sheeting.js, in boat space; see sheets() in sim/sim.js.
struct Sheeting {
    struct Main { var block: Float, drop: Float, ends: [SIMD3<Float>], over: Edge? }
    struct Side {
        var lead: SIMD3<Float>?
        var deck: (t: Float, s: Float, from: Float, low: Float)?
        var tails: [SIMD3<Float>]
    }
    struct Jib { var sides: [Side], over: Edge?, fitted: Bool }       // sides: port, then starboard
    var r: Float = 0.005
    var block: Float = 0.042                 // the size of the blocks and fittings drawn
    var main: Main?
    var jib: Jib?
}

/// Where the sails' corners are: [height, metres forward of the stern], from the simulator's specs.
struct SailPlan {
    var neck: SIMD2<Float>, head: SIMD2<Float>, clew: SIMD2<Float>
    var jib: (tack: SIMD2<Float>, head: SIMD2<Float>, clew: SIMD2<Float>)?
    var mainArea: Float = 0, jibArea: Float = 0          // flat areas, m2: the leech's round is made to give them
    var jibKind = "jib"                        // jib, genoa, code0, gennaker... as specs.js has them
    var jibPole = false                        // a spinnaker set from a pole
    var kite: Kite?                            // and how it is rigged
    /// A symmetric spinnaker's rigging, from specs.js: a monohull's pole, or a catamaran's tack lines to her bows.
    struct Kite {
        var foot: Float = 5
        var beam: Float = 0                    // a catamaran: each bow off the centreline (no pole)
        var len: Float = 0, s: Float = 0       // a monohull's pole: its length, and the mast's front, metres forward of the stern
        var deck: Float = 1                    // her deck's height
        var rail: SIMD2<Float>?                // where the guy is hauled down to the rail: [half beam, metres forward of the stern]
    }
    var battens = Battens()
    var mono = true
    var shroud: SIMD3<Float> = [1, 2.3, -4]  // the starboard shroud at about eye height, boat space (wool on it, and the port one)
    var side: SIMD2<Float> = [1, 4]          // where her hull is widest: [half beam, metres forward of the stern]
    struct Battens {
        var n = 0
        var full = 0                           // how many of them run right across
        var hold: Float = 0                    // how well they keep the sail's shape (aero.js battenHold)
    }
    var jibStows: [String] = []                // the model's pieces for the headsail furled or stowed, hidden while she's set
    var track: Float = 0                       // half the traveller's track, metres
    var carMax: Float = 1                      // the traveller's reach: the boom's angle off with the car right down, degrees
    var jibLead: Float = 0                     // how far the headsail cars move on their tracks for lead 1, metres (0: a self-tacker)
    var jibSelf: (s: Float, half: Float, bow: Float)?   // a self-tacker's track across the boat: at s + bow * t * t, out to half either side
}

/// The web simulator's own physics (src/sail: Boat, Weather, Crew), run in JavaScriptCore.
@MainActor
final class Physics {
    private let context = JSContext()!
    private(set) var sim: JSValue?                // Racing.swift asks it for the other boats and the race
    private(set) var error: String?
    private(set) var ids: Set<String> = []

    init() {
        context.exceptionHandler = { [weak self] _, exception in
            MainActor.assumeIsolated { self?.error = exception?.toString() }
        }
        guard let url = Bundle.main.url(forResource: "physics", withExtension: "js", subdirectory: "Boats"),
              let source = try? String(contentsOf: url, encoding: .utf8) else {
            error = "physics.js is missing: run tools/convert.py"
            return
        }
        context.evaluateScript(source, withSourceURL: url)
        sim = context.objectForKeyedSubscript("Sim")
        ids = Set((sim?.invokeMethod("ids", withArguments: [])?.toArray() as? [String]) ?? [])
    }

    func canSail(_ id: String) -> Bool { ids.contains(id) }

    /// sea: "flat", "sheltered", "bay" or "open" (sim.js start).
    func start(_ id: String, tws: Double, twa: Double, sea: String) -> Bool {
        sim?.invokeMethod("start", withArguments: [id, tws, twa, sea])?.toBool() ?? false
    }

    /// The waves for a sea centred at (x, z) in the world: their significant height, and for each wave kx, kz,
    /// amplitude and phase at that centre, for SeaWaves.metal.
    func waves(x: Double, z: Double) -> (height: Double, waves: [SIMD4<Float>])? {
        guard let v = sim?.invokeMethod("waves", withArguments: [x, z])?.toArray() as? [Double], v.count >= 5 else { return nil }
        let waves = stride(from: 1, to: v.count - 3, by: 4).map { SIMD4<Float>(Float(v[$0]), Float(v[$0 + 1]), Float(v[$0 + 2]), Float(v[$0 + 3])) }
        return (v[0], waves)
    }

    func stop() { _ = sim?.invokeMethod("stop", withArguments: []) }

    /// Move on by dt seconds; wheel -1...1 steers by hand, nil leaves it to the pilot.
    func step(_ dt: Double, wheel: Double?) -> SailState? {
        let arg: Any = wheel.map { $0 as Any } ?? NSNull()
        guard let out = sim?.invokeMethod("step", withArguments: [dt, arg])?.toArray() as? [NSNumber] else { return nil }
        return SailState(out.map(\.doubleValue))
    }

    func sailPlan() -> SailPlan? { sailPlan(sim?.invokeMethod("rig", withArguments: [])) }
    /// A boat's sails from what sim.js rig() gives for her.
    func sailPlan(_ rig: JSValue?) -> SailPlan? {
        guard let rig, rig.isObject, let r = rig.toDictionary(),
              let main = r["main"] as? [String: Any] else { return nil }
        let v = { (a: Any?) -> SIMD2<Float> in let a = a as? [Double]; return SIMD2(Float(a?[0] ?? 0), Float(a?[1] ?? 0)) }
        var plan = SailPlan(neck: v(main["neck"]), head: v(main["head"]), clew: v(main["clew"]))
        plan.track = Float(main["track"] as? Double ?? 0)
        plan.carMax = Float(main["carMax"] as? Double ?? 1)
        plan.mainArea = Float(main["area"] as? Double ?? 0)
        plan.mono = r["mono"] as? Bool ?? true
        if let w = r["shroud"] as? [Double], w.count == 3 { plan.shroud = [Float(w[0]), Float(w[1]), -Float(w[2])] }
        if let w = r["side"] as? [Double], w.count == 2 { plan.side = [Float(w[0]), Float(w[1])] }
        if let b = main["battens"] as? [String: Any] {
            plan.battens = .init(n: b["n"] as? Int ?? 0, full: b["full"] as? Int ?? 0, hold: Float(b["hold"] as? Double ?? 0))
        }
        if let j = r["jib"] as? [String: Any] {
            plan.jib = (v(j["tack"]), v(j["head"]), v(j["clew"]))
            plan.jibStows = j["stows"] as? [String] ?? []
            plan.jibKind = j["kind"] as? String ?? "jib"
            plan.jibArea = Float(j["area"] as? Double ?? 0)
            plan.jibPole = j["pole"] as? Bool ?? false
            if let k = j["kite"] as? [String: Any] {
                let n = { (key: String) in Float(k[key] as? Double ?? 0) }
                plan.kite = .init(foot: n("foot"), beam: n("beam"), len: n("len"), s: n("s"), deck: n("deck"),
                                  rail: (k["rail"] as? [Double]).flatMap { $0.count == 2 ? SIMD2(Float($0[0]), Float($0[1])) : nil })
            }
            plan.jibLead = Float(j["lead"] as? Double ?? 0)
            if let t = j["self"] as? [String: Any] {
                plan.jibSelf = (Float(t["s"] as? Double ?? 0), Float(t["half"] as? Double ?? 0), Float(t["bow"] as? Double ?? 0))
            }
        }
        return plan
    }

    func steerByHand() { _ = sim?.invokeMethod("steerByHand", withArguments: []) }
    func holdWind(_ twa: Double? = nil) { _ = sim?.invokeMethod("holdWind", withArguments: twa.map { [$0] } ?? []) }
    func nudge(_ degrees: Double) { _ = sim?.invokeMethod("nudge", withArguments: [degrees]) }
    func tack() { _ = sim?.invokeMethod("tack", withArguments: []) }
    func wind(_ knots: Double) { _ = sim?.invokeMethod("wind", withArguments: [knots]) }

    /// Trim by hand: which "main" or "jib", by degrees (+ eases, - sheets in). The crew stops trimming.
    func sheet(_ which: String, by degrees: Double) { _ = sim?.invokeMethod("sheet", withArguments: [which, degrees]) }
    /// Let the traveller down (+) or pull it up (-) by degrees of boom angle. The crew stops trimming.
    func traveller(by degrees: Double) { _ = sim?.invokeMethod("traveller", withArguments: [degrees]) }
    /// Move the headsail cars forward (+) or aft (-), lead -1 right aft .. 1 right forward. The crew stops trimming.
    func lead(by d: Double) { _ = sim?.invokeMethod("lead", withArguments: [d]) }
    func crewTrims(_ on: Bool) { _ = sim?.invokeMethod("autoTrim", withArguments: [on]) }
    /// What the crew would say now ("Mainsail is luffing. Sheet in or bear away."), or "".
    func hint() -> String { sim?.invokeMethod("hint", withArguments: [])?.toString() ?? "" }

    func winches() -> Winches? {
        guard let r = sim?.invokeMethod("winches", withArguments: [])?.toDictionary() else { return nil }
        let at = { (a: Any?) -> SIMD3<Float>? in
            guard let v = a as? [Double], v.count >= 3 else { return nil }
            return [Float(v[0]), Float(v[1]), -Float(v[2])]                     // [t, y, s] to boat space
        }
        var w = Winches(main: (r["main"] as? [Any] ?? []).compactMap(at))
        if let j = r["jib"] as? [String: Any], let port = at(j["port"]), let stbd = at(j["stbd"]) { w.jib = [port, stbd] }
        return w
    }
    func sheets() -> Sheeting? {
        guard let r = sim?.invokeMethod("sheets", withArguments: [])?.toDictionary() else { return nil }
        let f = { (a: Any?) -> Float? in (a as? Double).map(Float.init) }
        let at = { (a: Any?) -> SIMD3<Float>? in
            guard let v = a as? [Double], v.count >= 3 else { return nil }
            return [Float(v[0]), Float(v[1]), -Float(v[2])]                     // [t, y, s] to boat space
        }
        let edge = { (a: Any?) -> Edge? in
            guard let e = a as? [String: Any], let y = f(e["y"]) else { return nil }
            return Edge(s: f(e["s"]), t: f(e["t"]), y: y)
        }
        var out = Sheeting(r: f(r["r"]) ?? 0.005, block: f(r["block"]) ?? 0.042)
        if let m = r["main"] as? [String: Any] {
            out.main = .init(block: f(m["block"]) ?? 1, drop: f(m["drop"]) ?? 0.1, ends: (m["ends"] as? [Any] ?? []).compactMap(at), over: edge(m["over"]))
        }
        if let j = r["jib"] as? [String: Any] {
            let side = { (a: Any?) -> Sheeting.Side in
                let d = a as? [String: Any] ?? [:], deck = d["deck"] as? [String: Any]
                return .init(lead: at(d["lead"]),
                             deck: deck.map { (f($0["t"]) ?? 0, f($0["s"]) ?? 0, f($0["from"]) ?? 1, f($0["low"]) ?? 0) },
                             tails: (d["tails"] as? [Any] ?? []).compactMap(at))
            }
            out.jib = .init(sides: [side(j["port"]), side(j["stbd"])], over: edge(j["over"]), fitted: j["fitted"] as? Bool ?? false)
        }
        return out
    }
    /// Her headsails by name and area; the one the crew wants set (-1: none); whether the crew picks.
    func headsails() -> (names: [String], want: Int, auto: Bool)? {
        guard let r = sim?.invokeMethod("headsails", withArguments: [])?.toDictionary(), let list = r["list"] as? [[String: Any]] else { return nil }
        let names = list.map { h in "\(h["name"] as? String ?? "Headsail") \(Int(((h["area"] as? Double) ?? 0).rounded())) m²" }
        return (names, (r["want"] as? NSNumber)?.intValue ?? -1, r["auto"] as? Bool ?? true)
    }
    /// Set headsail i (-1: none), as the web page's Sails page does; nil leaves it to the crew.
    func setSail(_ i: Int?) { _ = sim?.invokeMethod("setSail", withArguments: [i.map { $0 as Any } ?? NSNull()]) }
    func sea(_ kind: String) { _ = sim?.invokeMethod("sea", withArguments: [kind]) }
}
