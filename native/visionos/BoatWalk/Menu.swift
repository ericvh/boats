import Foundation
import JavaScriptCore
import Observation
import simd

/// A page of the menu, as the web page lists it: rows, each a line of text over some buttons, or a slider that stands at one of them.
struct MenuRow: Equatable {
    struct Item: Equatable {
        var text: String
        var on = false                         // the choice in force
        var big = false                        // the one thing to do here
        var off = false                        // somebody else's to press
    }
    var label = ""
    var items: [Item] = []
    var slide: [String] = []                   // the names of a slider's two ends, if that is what it is
}

/// sim/menu.js now(): the weather and the helm as they stand, and the settings the app draws by.
struct MenuNow: Equatable {
    var knots = 0.0, from = 0.0, gust = 0.0, sea = "bay", mix = "regular"
    var current = 0.0, currentTo = 0.0, tidal = false, tide = 0.0
    var level = 0.0                            // the tide now, metres over the middle of its range
    var islands = false                        // you sail among the islands when you sail alone
    var shore = false                          // and they are there now, as they are in a room
    var mate = true                            // the pilot takes the helm when you let go of it
    var turn = "Tack"                          // or gybe
    var tales: Set<String> = [], taleSize = "normal"
    var aids = true                            // the beam over the next mark and the band along the line
    var around = ""                            // the picture all round in place of the drawn sky and land, or none
}

/// The menu while she sails. Its pages are the web page's own (src/sail/controls.js), made and worked by sim/menu.js in the simulator;
/// this keeps the page that is open up to date, passes on what is pressed, and does what only the app can.
@MainActor @Observable
final class MenuModel {
    /// Pages the web page has no like of here: people to sail with are found through the app's own line, and the app's odds and ends.
    static let together = "together", app = "app"
    private static let icons = ["sail": "sailboat", "trim": "slider.horizontal.3", "shape": "wind", "race": "flag.checkered", "weather": "cloud.sun", "life": "fish", "hazards": "tornado", "anchor": "link",
                                "storm": "cloud.bolt.rain", "place": "map", "boat": "person.3", "view": "eye"]
    struct Page: Identifiable, Equatable { var id: String, name: String, icon: String }

    private(set) var pages: [Page] = []
    var page = Saved.string("page") ?? "sail" { didSet { Saved.set(page, "page"); since = .infinity } }
    private(set) var rows: [MenuRow] = []
    private(set) var now = MenuNow()
    @ObservationIgnored private var since = Double.infinity       // seconds since the page was last made

    func comeIn() {
        rows = []
        now = MenuNow()
        since = .infinity
    }

    /// Each frame while sailing. The page is made afresh twice a second, and only a change in it is shown: buttons drawn again every
    /// frame can't be pinched.
    func tick(_ dt: Double, _ model: AppModel) {
        since += dt
        guard since > 0.5 else { return }
        refresh(model)
    }

    /// Button i of row r, which said `text`, has been pinched.
    func press(_ r: Int, _ i: Int, _ text: String, _ model: AppModel) {
        for (what, value) in model.physics.menuPress(r, i, text) { carryOut(what, value, model) }
        if model.sailing { refresh(model) }
    }

    private func refresh(_ model: AppModel) {
        since = 0
        if pages.isEmpty {
            let named = { (id: String, name: String) in Page(id: id, name: name, icon: Self.icons[id] ?? "circle.grid.2x2") }
            pages = model.physics.menuPages().map { named($0.0, $0.1) }
            pages.insert(Page(id: Self.together, name: "Together", icon: "person.2.wave.2"), at: min(4, pages.count))
            pages.append(Page(id: Self.app, name: "App", icon: "gearshape"))
        }
        let fresh = model.physics.menuNow()
        if fresh != now { now = fresh }
        if model.together.status == nil { model.keep(now) }
        guard model.panelShown, page != Self.together, page != Self.app else { return }
        let made = model.physics.menuPage(page, know: [
            "boats": model.harbor.flatMap(\.boats).filter { model.physics.canSail($0.id) }.map { ["id": $0.id, "name": $0.name] },
            "places": (model.boat?.places ?? []).map { ["id": $0.id, "label": $0.label] },
            "place": model.placeID ?? "", "loaded": model.loaded,
            "heel": model.heelWithBoat, "sound": model.soundOn, "readout": model.readoutOn, "bar": model.helmBar, "sitting": model.sitting,
        ])
        if made != rows { rows = made }
    }

    private func carryOut(_ what: String, _ value: Any?, _ model: AppModel) {
        let on = (value as? NSNumber)?.boolValue ?? false
        switch what {
        case "stand": if let id = value as? String { model.stand(at: id) }
        case "heel": model.heelWithBoat = on
        case "sound": model.soundOn = on
        case "readout": model.readoutOn = on
        case "bar": model.helmBar = on
        case "boat": if let id = value as? String { model.choose(boat: id) }
        case "load": model.load(on)
        case "others": model.racing.others = (value as? NSNumber)?.intValue ?? 0
        case "mixed": model.racing.mixed = on
        case "muster": model.racing.muster()
        case "turn": model.move(.turn((value as? NSNumber)?.floatValue ?? 0))
        case "step": if let way = value as? String { model.move(.step(way)) }
        case "sit": model.move(.sit(on))
        default: break
        }
    }
}

/// The menu, asked of sim.js.
extension Physics {
    func menuPages() -> [(String, String)] {
        (sim?.invokeMethod("menuPages", withArguments: [])?.toArray() as? [[String]] ?? []).filter { $0.count == 2 }.map { ($0[0], $0[1]) }
    }

    /// The rows of a page now. know: what it shows that only the app knows (menu.js know).
    func menuPage(_ page: String, know: [String: Any]) -> [MenuRow] {
        (sim?.invokeMethod("menuPage", withArguments: [page, know])?.toArray() as? [[Any]] ?? []).map { r in
            let items = (r.count > 1 ? r[1] as? [[Any]] : nil) ?? []
            let yes = { (b: [Any], i: Int) in b.count > i && (b[i] as? NSNumber)?.boolValue == true }
            return MenuRow(label: r.first as? String ?? "", items: items.map { .init(text: $0.first as? String ?? "", on: yes($0, 1), big: yes($0, 2), off: yes($0, 3)) }, slide: (r.count > 2 ? r[2] as? [String] : nil) ?? [])
        }
    }

    /// Press a button of the page last asked for. What the app is asked to do itself comes back.
    func menuPress(_ row: Int, _ item: Int, _ text: String) -> [(String, Any?)] {
        (sim?.invokeMethod("menuPress", withArguments: [row, item, text])?.toArray() as? [[Any]] ?? []).compactMap { a in
            (a.first as? String).map { ($0, a.count > 1 ? a[1] : nil) }
        }
    }

    func menuNow() -> MenuNow {
        guard let v = sim?.invokeMethod("menuNow", withArguments: []), v.isObject, let d = v.toDictionary() else { return MenuNow() }
        let n = { (k: String) in (d[k] as? NSNumber)?.doubleValue ?? 0 }, yes = { (k: String) in (d[k] as? NSNumber)?.boolValue ?? false }, s = { (k: String) in d[k] as? String ?? "" }
        var m = MenuNow()
        m.knots = n("knots"); m.from = n("from"); m.gust = n("gust"); m.sea = s("sea"); m.mix = s("mix")
        m.current = n("kn"); m.currentTo = n("to"); m.tidal = yes("tidal"); m.tide = n("tide"); m.level = n("level")
        m.islands = yes("islands"); m.shore = yes("shore"); m.mate = yes("mate"); m.turn = s("turn")
        m.tales = Set(d["tales"] as? [String] ?? []); m.taleSize = s("taleSize"); m.aids = yes("aids"); m.around = s("around")
        return m
    }

    /// The time of day the Place page has chosen: "dawn", "day", "dusk" or "night" (sim.js light).
    func light() -> String { sim?.invokeMethod("light", withArguments: [])?.toString() ?? "day" }

    /// The picture all round, if there is one: which, and its sun's bearing and height, degrees (sim.js surroundings).
    func surroundings() -> (id: String, sun: SIMD2<Float>)? {
        guard let v = sim?.invokeMethod("surroundings", withArguments: []), v.isObject, let d = v.toDictionary(),
              let id = d["id"] as? String, let sun = d["sun"] as? [NSNumber], sun.count == 2 else { return nil }
        return (id, [sun[0].floatValue, sun[1].floatValue])
    }

    /// Come up or turn to starboard (+) by degrees, and tack or gybe: the Sail page's own buttons.
    func turn(by degrees: Double) { _ = sim?.invokeMethod("turnBy", withArguments: [degrees]) }
    func turnAbout() { _ = sim?.invokeMethod("turn", withArguments: []) }
    /// Begin again beside another boat in the room.
    func alongside(_ id: Int) { _ = sim?.invokeMethod("alongside", withArguments: [id]) }

    /// The web page keeps its settings in the browser's localStorage (src/settings.js): here they go with the app's own. The first time,
    /// they take over what the app kept itself, and every set of telltales is shown, as the app always has.
    func keepSettings(in context: JSContext) {
        let key = "boats.settings", store = UserDefaults.standard
        if store.string(forKey: key) == nil {
            var first: [String: Any] = ["tales": ["headLuff", "headLeech", "mainLuff", "mainLeech", "shrouds"], "raceStart": Saved.string("raceStart") ?? "three", "raceAids": Saved.bool("raceAids") ?? true]
            for k in ["raceCard", "raceBeat", "racePrep"] { if let v = Saved.string(k) { first[k] = v } }
            first["raceAllow"] = (Saved.bool("raceCrew") == true ? ["trim"] : []) + (Saved.bool("racePilot") == true ? ["steer"] : [])
            if let data = try? JSONSerialization.data(withJSONObject: first) { store.set(String(decoding: data, as: UTF8.self), forKey: key) }
        }
        let get: @convention(block) (String) -> Any = { UserDefaults.standard.string(forKey: $0) ?? NSNull() }
        let set: @convention(block) (String, String) -> Void = { UserDefaults.standard.set($1, forKey: $0) }
        guard let storage = JSValue(newObjectIn: context) else { return }
        storage.setObject(get, forKeyedSubscript: "getItem" as NSString)
        storage.setObject(set, forKeyedSubscript: "setItem" as NSString)
        context.setObject(storage, forKeyedSubscript: "localStorage" as NSString)
    }
}
