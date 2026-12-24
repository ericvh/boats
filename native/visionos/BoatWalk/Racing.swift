import Foundation
import JavaScriptCore
import Observation
import simd

/// The race and the other boats as the panel has them: what you've chosen, kept between launches, and how it goes.
/// The sailing and the judging are sim/fleet.js; Regatta.swift draws them.
@MainActor @Observable
final class RaceModel {
    static let most = 5                        // other boats: fleet.js MOST

    /// How many other boats sail near you, and whether they're boats like yours or a mixture near her size.
    var others = Int(Saved.double("others") ?? 0) { didSet { Saved.set(Double(others), "others"); muster() } }
    var mixed = Saved.bool("othersMixed") ?? false { didSet { Saved.set(mixed, "othersMixed"); muster() } }
    var card = Saved.string("raceCard") ?? "W1" { didSet { Saved.set(card, "raceCard") } }
    var beat = Saved.string("raceBeat") ?? "short" { didSet { Saved.set(beat, "raceBeat") } }
    var start = Saved.string("raceStart") ?? "three" { didSet { Saved.set(start, "raceStart") } }
    var prep = Saved.string("racePrep") ?? "P" { didSet { Saved.set(prep, "racePrep") } }
    /// A beam over the next mark and a band along the line, which no real course has.
    var aids = Saved.bool("raceAids") ?? true { didSet { Saved.set(aids, "raceAids") } }

    /// How the race goes, refreshed a few times a second; nil when there is none.
    private(set) var status: RaceStatus?
    /// What was last said: by the committee, or of boats that touched.
    private(set) var said = ""
    private(set) var choices = RaceChoices()
    /// Bumped when other boats come out or go in, for Regatta to draw them afresh.
    @ObservationIgnored private(set) var fleet = 0
    /// Sounds not yet made (Regatta.swift): the committee's horn, and knocks.
    @ObservationIgnored var sounds: [RaceSound] = []
    @ObservationIgnored private var physics: Physics?
    /// The boats a mixture is picked from, the next time other boats are put in the water.
    @ObservationIgnored var ids: [String] = []
    @ObservationIgnored private var quiet: Double = 0
    @ObservationIgnored private var since: Double = 0

    /// Yours has put to sea. ids: the boats to pick a mixture from.
    func putToSea(_ physics: Physics, ids: [String]) {
        self.physics = physics
        self.ids = ids
        if choices.cards.isEmpty { choices = physics.raceChoices() }
        muster()
    }

    func comeIn() {
        physics = nil
        status = nil
        said = ""
        sounds = []
        fleet += 1
    }

    /// The boats to draw are others now: people have come or gone (Together.swift).
    func changed() { fleet += 1 }

    /// Put your own choice of boats back in the water.
    func muster() {
        guard let physics else { return }
        physics.muster(others, mixed: mixed, ids: ids)
        fleet += 1
        refresh()
    }

    func begin() {
        guard let physics else { return }
        let no = physics.race(card: card, beat: beat, start: start, prep: prep)
        if !no.isEmpty { say(no, for: 8) }
        refresh()
    }

    /// 'skip', 'postpone', 'resume', 'abandon', or 'stop': take the course away.
    func ask(_ what: String) {
        physics?.raceAsk(what)
        if what == "stop" { said = "" }
        refresh()
    }

    /// Each frame while sailing.
    func tick(_ dt: Double) {
        guard let physics else { return }
        if quiet > 0 { quiet -= dt; if quiet <= 0, !said.isEmpty { said = "" } }
        since += dt
        guard since > 0.2 else { return }
        since = 0
        for e in physics.heard() {
            switch e {
            case let .said(text, secs): say(text, for: secs)
            case let .sound(s): sounds.append(s)
            }
        }
        refresh()
    }

    private func say(_ text: String, for secs: Double) { said = text; quiet = max(secs, 2) }
    private func refresh() {
        let now = physics?.raceStatus()
        if now != status { status = now }
    }
}

/// fleet.js status().
struct RaceStatus: Equatable {
    struct Row: Equatable, Identifiable { var id: Int, name: String, text: String, me: Bool }
    var text = "", course = "", bias = "", flags = "", legs = ""
    var over = false, postponed = false, before = false, canSkip = false
    var runs = true                            // you are the race committee, not somebody you sail with
    var face: [String] = []                    // the signal boat's course board, two lines
    var log: [String] = []
    var order: [Row] = []
}

/// What there is to choose from in laying a race, from the web simulator's race card (sail/race.js): key, name and, for a flag, its meaning.
struct RaceChoices {
    struct Choice: Identifiable { var id: String, name: String, means = "" }
    var cards: [Choice] = [], beats: [Choice] = [], starts: [Choice] = [], preps: [Choice] = []
}

enum RaceSound {
    /// The committee's horn: each blast's start and length, seconds; how far off, metres.
    case horn([SIMD2<Float>], far: Float)
    /// Hulls touching, closing at so many metres a second.
    case bump(Float)
}
enum RaceNews { case said(String, for: Double), sound(RaceSound) }

/// Another boat, for drawing: sim.js others().
struct OtherBoat { var id: Int, name: String, boat: String, top: Float }

/// What the committee has in the water: fleet.js view(), in the order it gives it.
struct RaceView {
    struct Buoy { var shown: Bool, at: SIMD3<Float>, tilt: SIMD2<Float> }     // tilt about x and z, radians
    static let flags = ["orange", "blue", "black", "P", "I", "U", "X", "N", "AP", "class"]
    var buoys: [Buoy]                          // marks 1, 2 and 3, then the pin
    var boat: SIMD3<Float>, turn: SIMD3<Float>      // the signal boat; pitch, yaw, roll
    var beam: SIMD2<Float>?                    // over the next mark: x, z
    var band: (at: SIMD2<Float>, half: Float, turn: Float)?      // along the starting line
    var up: [Float]                            // how far up each of `flags` is, 0...1
    var stream: Float                          // the way they stream, radians about y

    init?(_ v: [Double]) {
        guard v.count >= 49 else { return nil }
        let f = v.map { Float($0) }
        buoys = (0..<4).map { let i = $0 * 6; return Buoy(shown: f[i] > 0.5, at: [f[i + 1], f[i + 2], f[i + 3]], tilt: [f[i + 4], f[i + 5]]) }
        boat = [f[24], f[25], f[26]]; turn = [f[27], f[28], f[29]]
        beam = f[30] > 0.5 ? [f[31], f[32]] : nil
        band = f[33] > 0.5 ? ([f[34], f[35]], f[36], f[37]) : nil
        up = Array(f[38..<48]); stream = f[48]
    }
}

/// The other boats and the race, asked of sim.js.
extension Physics {
    private func call(_ name: String, _ args: [Any] = []) -> JSValue? { sim?.invokeMethod(name, withArguments: args) }
    private func numbers(_ v: JSValue?) -> [Double] { (v?.toArray() as? [NSNumber])?.map(\.doubleValue) ?? [] }

    func muster(_ n: Int, mixed: Bool, ids: [String]) { _ = call("muster", [n, mixed, ids]) }

    func otherBoats() -> [OtherBoat] {
        (call("others")?.toArray() as? [[String: Any]] ?? []).compactMap { d in
            guard let id = d["id"] as? NSNumber, let name = d["name"] as? String, let boat = d["boat"] as? String else { return nil }
            return OtherBoat(id: id.intValue, name: name, boat: boat, top: (d["top"] as? NSNumber)?.floatValue ?? 12)
        }
    }

    /// How each of them lies now, as step() gives yours.
    func othersNow(_ count: Int) -> [SailState] {
        guard count > 0 else { return [] }
        let v = numbers(call("othersNow")), n = v.count / count
        guard n >= 21 else { return [] }
        return (0..<count).compactMap { SailState(Array(v[($0 * n)..<(($0 + 1) * n)])) }
    }

    func otherPlan(_ i: Int) -> SailPlan? { sailPlan(call("otherRig", [i])) }

    func raceChoices() -> RaceChoices {
        guard let d = call("raceChoices")?.toDictionary() else { return RaceChoices() }
        let list = { (key: String) in (d[key] as? [[String]] ?? []).filter { $0.count > 1 }.map { RaceChoices.Choice(id: $0[0], name: $0[1], means: $0.count > 2 ? $0[2] : "") } }
        return RaceChoices(cards: list("cards"), beats: list("beats"), starts: list("starts"), preps: list("preps"))
    }

    /// Lay a course to windward and begin the starting sequence. Says why not, or "".
    func race(card: String, beat: String, start: String, prep: String) -> String { call("race", [card, beat, start, prep])?.toString() ?? "" }
    func raceAsk(_ what: String) { _ = call("raceAsk", [what]) }

    func raceView() -> RaceView? {
        guard let v = call("raceView"), v.isArray else { return nil }
        return RaceView(numbers(v))
    }

    func raceStatus() -> RaceStatus? {
        guard let v = call("raceStatus"), v.isObject, let d = v.toDictionary() else { return nil }
        let text = { (k: String) in d[k] as? String ?? "" }, yes = { (k: String) in (d[k] as? NSNumber)?.boolValue ?? false }
        var s = RaceStatus()
        s.text = text("text"); s.course = text("course"); s.bias = text("bias"); s.flags = text("flags"); s.legs = text("legs")
        s.over = yes("over"); s.postponed = yes("postponed"); s.before = yes("before"); s.canSkip = yes("canSkip"); s.runs = yes("runs")
        s.face = d["face"] as? [String] ?? []
        s.log = d["log"] as? [String] ?? []
        s.order = (d["order"] as? [[String: Any]] ?? []).compactMap { r in
            guard let id = r["id"] as? NSNumber, let name = r["name"] as? String, let text = r["text"] as? String else { return nil }
            return .init(id: id.intValue, name: name, text: text, me: (r["me"] as? NSNumber)?.boolValue ?? false)
        }
        return s
    }

    /// What there is to say and hear since this was last asked.
    func heard() -> [RaceNews] {
        (call("heard")?.toArray() as? [[String: Any]] ?? []).compactMap { d in
            let n = { (k: String) in (d[k] as? NSNumber)?.doubleValue }
            if let text = d["text"] as? String { return .said(text, for: n("secs") ?? 6) }
            if let bump = n("bump") { return .sound(.bump(Float(bump))) }
            guard let list = d["sounds"] as? [[NSNumber]] else { return nil }
            return .sound(.horn(list.filter { $0.count == 2 }.map { [$0[0].floatValue, $0[1].floatValue] }, far: Float(n("far") ?? 0)))
        }
    }
}
