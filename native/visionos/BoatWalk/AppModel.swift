import Foundation
import Observation

/// A place to stand, as the web walkthrough lists it: t metres to starboard, s metres forward of the stern,
/// y the rough floor height, heading degrees clockwise from the bow.
struct Place: Codable, Identifiable, Hashable, Sendable {
    let id: String
    let label: String
    let t: Float
    let s: Float
    let y: Float
    let heading: Float

    /// The same point in boat space (x to starboard, y up, -z forward), as in the glTF.
    var point: SIMD3<Float> { [t, y, -s] }
}

/// A moving piece's own data, from the boat's code (Kit.as): a wheel's centre [t, y, s], radius and tilt; a rudder's stock;
/// a daggerboard's top and (if the model has the whole of it) tip, as modelled; the pin a swing keel hangs from (root).
struct PartInfo: Codable, Hashable, Sendable {
    let at: [Float]?
    let r: Float?
    let tilt: Float?
    let top: Float?, tip: Float?, root: Float?
    let length: Float?                          // a beach cat's tiller bar: from the rudder stocks forward to it
    /// `at` in boat space (x to starboard, y up, -z forward).
    var point: SIMD3<Float>? { at.flatMap { $0.count >= 3 ? [$0[0], $0[1], -$0[2]] : nil } }
}

/// One of her instrument screens, from the boat's code (K.screen): what it shows (chart, wind, num, a number display, or compass),
/// its corners [t, y, s], the way it faces (boat space), and for a number display, what it reads first.
struct ScreenInfo: Codable, Hashable, Sendable {
    let kind: String
    let pts: [[Float]]
    let face: [Float]
    let read: String?
}

/// Her length overall and beam, metres, from the boat's code (spec).
struct HullInfo: Codable, Hashable, Sendable {
    let loa: Double?
    let beam: Double?
}

/// One bundled boat: Boats/<id>.usdz and Boats/<id>.json, written by tools/convert.py.
struct Boat: Codable, Identifiable, Hashable, Sendable {
    let id: String
    let name: String
    let places: [Place]
    let parts: [String: PartInfo]?
    let screens: [ScreenInfo]?
    let hull: HullInfo?
    var base: String? = nil                // a boat of your own (tools/export.py): the boat she is made from, whose figures she sails on

    /// Where she is steered from, as the web simulator has it (src/sail/app.js): square behind the wheel nearest her helm,
    /// 58 cm aft of it, facing forward; by the tiller of a boat with one. Its id is that of the place it stands in for.
    var steer: Place? {
        guard let at = places.first(where: { $0.id == "wheel" })                    // the ones with a "helm" that is their whole forward cockpit
                ?? places.first(where: { $0.id == "helm" && abs($0.heading) < 90 })  // not a view aft
                ?? places.first(where: { $0.id == "cockpit" }) else { return nil }
        let wheel = (parts ?? [:]).filter { $0.key.hasPrefix("wheel") }.compactMap(\.value.point)
            .min { abs($0.x - at.t) < abs($1.x - at.t) }
        return Place(id: at.id, label: at.label, t: wheel?.x ?? at.t, s: wheel.map { -$0.z - 0.58 } ?? at.s, y: at.y, heading: 0)
    }

    /// Steered with a tiller: it is behind or beside you, where the headset can't see your hand on it.
    var hasTiller: Bool { parts?["rudder"] != nil && !(parts ?? [:]).keys.contains { $0.hasPrefix("wheel") } }

    var modelURL: URL? { Bundle.main.url(forResource: id, withExtension: "usdz", subdirectory: "Boats") }

    static func bundled() -> [Boat] {
        guard let urls = Bundle.main.urls(forResourcesWithExtension: "json", subdirectory: "Boats") else { return [] }
        let decoder = JSONDecoder()
        return urls.compactMap { try? decoder.decode(Boat.self, from: Data(contentsOf: $0)) }
            .sorted { $0.name < $1.name }
    }
}

/// The settings kept between launches, as the web page keeps its own: the boat and how she is loaded, the wind, current and sea,
/// sound and the readout.
enum Saved {
    private static let d = UserDefaults.standard
    static func set(_ v: Any, _ key: String) { d.set(v, forKey: "boatwalk." + key) }
    static func string(_ key: String) -> String? { d.string(forKey: "boatwalk." + key) }
    static func bool(_ key: String) -> Bool? { d.object(forKey: "boatwalk." + key) as? Bool }
    static func strings(_ key: String) -> [String]? { d.stringArray(forKey: "boatwalk." + key) }
    static func double(_ key: String) -> Double? { d.object(forKey: "boatwalk." + key) as? Double }
}

@MainActor @Observable
final class AppModel {
    let boats: [Boat]                      // every boat the app was built with
    let groups: [BoatGroup]                // and the same boats by their groups (Harbor.swift)
    /// Boats left out of your harbor, by id, as the web page keeps them: a boat the app gains later is in it until you take her out.
    var notInHarbor = Set(Saved.strings("notInHarbor") ?? []) {
        didSet {
            Saved.set(notInHarbor.sorted(), "notInHarbor")
            racing.ids = rivals
        }
    }
    var boatID: String { didSet { if berth == nil { Saved.set(boatID, "boat") } } }
    /// Crew on a friend's boat (Together.swift): what you were started again in, and the boat of your own to go back to.
    @ObservationIgnored private var berth: RoomStatus.Berth?
    @ObservationIgnored private var mine: String?
    /// Where to stand aboard; changed by the place buttons, or set to nil when a tap on the deck moves you.
    var placeID: String?
    /// Bumped to ask the immersive view to stand at placeID again, even if it has not changed.
    var standRequest = 0
    var aboard = false
    var readoutOn = Saved.bool("readout") ?? true { didSet { Saved.set(readoutOn, "readout") } }   // the small heads-up readout while sailing
    var soundOn = Saved.bool("sound") ?? true { didSet { Saved.set(soundOn, "sound") } }            // her sounds while sailing (Sounds.swift)
    /// A bar to steer by in front of you while sailing (HelmBar): on a boat with a tiller, until you say otherwise.
    var helmBarChoice = Saved.bool("helmBar") { didSet { if let helmBarChoice { Saved.set(helmBarChoice, "helmBar") } } }
    var helmBar: Bool {
        get { helmBarChoice ?? boat?.hasTiller ?? false }
        set { helmBarChoice = newValue }
    }
    /// Go with her as she heels and pitches, so that she keeps still round you and the horizon tilts; or keep the horizon level.
    var heelWithBoat = Saved.bool("heelWithBoat") ?? true { didSet { Saved.set(heelWithBoat, "heelWithBoat") } }
    /// What you have asked of your own place aboard: to turn (degrees to the right), to take a step ("f", "b", "l" or "r", by where
    /// you look), or to sit or stand. AboardView does them, and says here whether you sit.
    enum Move { case turn(Float), step(String), sit(Bool) }
    @ObservationIgnored var moves: [Move] = []
    var moveRequest = 0
    var sitting = false
    func move(_ m: Move) { moves.append(m); moveRequest += 1 }
    var panelShown = false                 // the panel's window is open (it can be hidden while you're aboard)
    var modelShown = false                 // the model on the table is there to be seen
    var status = ""

    // Sailing: the web simulator's physics, run in JavaScriptCore.
    let physics: Physics
    let racing = RaceModel()               // the other boats, and racing them (Racing.swift)
    let together = TogetherModel()         // sailing with other people (Together.swift)
    var sailing = false
    var windKnots: Double = Saved.double("wind") ?? 14 { didSet { Saved.set(windKnots, "wind") } }
    /// How far the wind has blown over open water, which sets the waves, as the web page's ?sea=; or flat water.
    var seaKind = Saved.string("sea") ?? "bay" { didSet { Saved.set(seaKind, "sea") } }
    static let seas = [("flat", "Flat"), ("sheltered", "Sheltered"), ("bay", "Bay"), ("open", "Open sea")]
    /// Where the wind blows from, how gusty it is, and the current, as the web page's Weather page sets them.
    var windFrom: Double = Saved.double("from") ?? 0 { didSet { Saved.set(windFrom, "from") } }
    var gust: Double = Saved.double("gust") ?? 0.5 { didSet { Saved.set(gust, "gust") } }
    static let gusts = [(0.0, "None"), (0.5, "Some"), (1.1, "Squally")]
    var current: Double = Saved.double("current") ?? 0 { didSet { Saved.set(current, "current") } }
    var currentTo: Double = Saved.double("currentTo") ?? 90 { didSet { Saved.set(currentTo, "currentTo") } }
    /// How the seas run, the tide (metres from low to high water) and whether the current is its stream, and whether she sails among
    /// the made-up islands: set on the menu while she sails (Menu.swift), and kept for the next time.
    var seaMix = Saved.string("mix") ?? "regular" { didSet { Saved.set(seaMix, "mix") } }
    var tide: Double = Saved.double("tide") ?? 0 { didSet { Saved.set(tide, "tide") } }
    var tidal = Saved.bool("tidal") ?? false { didSet { Saved.set(tidal, "tidal") } }
    var islands = Saved.bool("islands") ?? false { didSet { Saved.set(islands, "islands") } }
    /// Her engines and boards.
    var gear = Gear()
    /// Loaded for a passage, kept for each boat; and her figures and polars so.
    var loaded = false
    var about: About?
    /// The waves' significant height (m), refreshed with the readout.
    var waveHeight: Double = 0
    var handHelm = false
    var wheel: Double = 0
    /// The menu while she sails: the web page's own pages (Menu.swift).
    let menu = MenuModel()
    /// The traveller's reach, degrees of boom angle (0: she has none, or it is made fast).
    var carMax: Double = 0
    /// What the crew would say about how she's going, refreshed with the readout.
    var hint = ""
    /// What the instruments show, refreshed a few times a second.
    var readout = SailState()
    /// Milliseconds the physics took for the last frame, averaged.
    var physicsMs: Double = 0
    /// Frame times aboard, measured when asked (Timing.swift), and what they were measured on.
    let timing = Timing()
    var conditions: String {
        let what = sailing ? "sailing, \(Int(windKnots)) kn, \(seaKind) sea, \(racing.others) other boats" : "moored"
        return "\(boat?.name ?? boatID), \(what)"
    }

    init() {
        let boats = Boat.bundled(), physics = Physics()
        for b in boats { if let base = b.base { physics.own(b.id, base: base) } }
        self.boats = boats
        self.physics = physics
        groups = BoatGroup.sort(boats, by: physics.groups())
        let saved = Saved.string("boat"), first = boats.first { $0.id == saved } ?? boats.first { $0.id == "cruisingcat51" } ?? boats.first
        boatID = first?.id ?? ""
        placeID = first?.places.first?.id
        look()
    }

    var boat: Boat? { boats.first { $0.id == boatID } }
    var place: Place? { boat?.places.first { $0.id == placeID } }
    var canSail: Bool { physics.canSail(boatID) }

    /// Go aboard a friend's boat as crew, or follow her into another boat: start again in it, join the room again and look for her.
    func crew(on to: RoomStatus.Berth) {
        guard sailing, let room = together.status?.room, boats.contains(where: { $0.id == to.boat }) else { return }
        if mine == nil { mine = boatID }
        berth = to
        change(to: to.boat, room: room)
        physics.crewSeek(to.word)
    }
    /// Back in a boat of your own, by your choice or her skipper's.
    func ashore(_ why: String) {
        guard let own = mine else { return }
        let room = together.status?.room
        berth = nil; mine = nil
        if sailing { change(to: own, room: room) } else { boatID = own }
        if !why.isEmpty { together.say(why) }
    }
    private func change(to id: String, room: String?) {
        stopSailing()
        boatID = id
        placeID = boat?.places.first?.id
        look()
        standRequest += 1
        startSailing()
        if let room, sailing { together.join(room, self) }
    }

    func choose(boat id: String) {
        if let own = mine { berth = nil; mine = nil; Saved.set(own, "boat") }      // chosen by hand: no longer anybody's crew
        let wasSailing = sailing, room = together.status?.room
        if sailing { stopSailing() }
        boatID = id
        placeID = boat?.places.first?.id
        look()
        standRequest += 1
        if wasSailing { startSailing() }
        if let room, sailing { together.join(room, self) }          // the others see you in your new boat
    }

    /// Read how this boat was last loaded, and her figures and polars so.
    private func look() {
        loaded = Saved.bool("loaded." + boatID) ?? false
        about = physics.about(boatID, loaded: loaded, loa: boat?.hull?.loa ?? 0, beam: boat?.hull?.beam ?? 0)
    }

    /// Load her for a passage, or go back to light ship. Under way, she starts again, as on the web page.
    func load(_ on: Bool) {
        guard on != loaded else { return }
        Saved.set(on, "loaded." + boatID)
        look()
        if sailing {
            let at = placeID, room = together.status?.room
            stopSailing()
            startSailing()
            if let at { placeID = at }
            if let room, sailing { together.join(room, self) }
        }
        standRequest += 1
    }

    func startSailing() {
        var c = Conditions(from: windFrom, gust: gust, current: current, currentTo: currentTo, loaded: loaded,
                           mix: seaMix, tide: tide, tidal: tidal, islands: islands)
        c.opts = berth?.opts
        guard physics.start(boatID, tws: windKnots, twa: 60, sea: seaKind, c) else {
            status = physics.error ?? "The simulator has no physics for this boat."
            return
        }
        handHelm = false
        wheel = 0
        gear = physics.gear() ?? Gear()
        sailing = true
        racing.putToSea(physics, ids: rivals)
        // stand behind the wheel, or by the tiller, to sail her
        if let steer = boat?.steer { stand(at: steer.id) } else { standRequest += 1 }
    }

    func stopSailing() {
        physics.stop()
        racing.comeIn()
        together.comeIn()
        menu.comeIn()
        sailing = false
        readout = SailState()
        waveHeight = 0
        standRequest += 1
    }

    func takeHelm(_ byHand: Bool) {
        handHelm = byHand
        if byHand { wheel = readout.wheel; physics.steerByHand() } else { physics.holdWind() }
    }

    /// The wheel or tiller has been let go: the pilot takes her on the wind she's on, unless the View page says it stays put.
    func letGo() { if menu.now.mate { takeHelm(false) } }

    /// Put the helm hard over and let go: the pilot tacks or gybes her, from the angle she was on to the same on the other side.
    func turnByHand(from twa: Double) {
        handHelm = false
        physics.holdWind(twa)
        physics.tack()
    }

    func setWind(_ knots: Double) {
        windKnots = knots
        if sailing { physics.wind(knots) }
    }

    func setWind(from degrees: Double) {
        windFrom = Compass.wrap(degrees)
        if sailing { physics.wind(from: windFrom) }
    }

    func setGust(_ g: Double) {
        gust = g
        if sailing { physics.gusts(g) }
    }

    func setCurrent(_ knots: Double, to degrees: Double) {
        current = knots
        currentTo = Compass.wrap(degrees)
        tidal = false
        if sailing { physics.current(knots, to: currentTo) }
    }

    /// Ease (+) or sheet in (-) by degrees: you're trimming now.
    func sheet(_ which: String, by degrees: Double) {
        physics.sheet(which, by: degrees)
    }

    /// Move the headsail cars forward (+) or aft (-).
    func lead(by d: Double) {
        physics.lead(by: d)
    }

    /// Let the traveller down (+) or pull it up (-) by degrees.
    func traveller(by degrees: Double) {
        physics.traveller(by: degrees)
    }

    func setSea(_ kind: String) {
        seaKind = kind
        if sailing { physics.sea(kind) }
    }

    /// What the menu has set of the weather and the place, for the next time she casts off: only what has changed, as each is saved.
    func keep(_ m: MenuNow) {
        func set<T: Equatable>(_ to: ReferenceWritableKeyPath<AppModel, T>, _ v: T) { if self[keyPath: to] != v { self[keyPath: to] = v } }
        set(\.windKnots, m.knots.rounded()); set(\.windFrom, m.from); set(\.gust, m.gust)
        set(\.seaKind, m.sea); set(\.seaMix, m.mix)
        set(\.tidal, m.tidal); set(\.tide, m.tide); set(\.islands, m.islands)
        if !m.tidal { set(\.current, m.current); set(\.currentTo, m.currentTo) }       // the tide's own stream is always on the move
    }

    func stand(at id: String) {
        placeID = id
        standRequest += 1
    }
}
