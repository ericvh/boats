import Foundation
import JavaScriptCore
import Observation

/// Sailing with other people, in this app or on the web page: a room, the line to the relay, and who is there.
/// What is said on the line, the shared clock and wind and where each boat is are sim/together.js; the network is here.
@MainActor @Observable
final class TogetherModel {
    /// Your name, as the others see it.
    var name = Saved.string("sailor") ?? "" { didSet { Saved.set(name, "sailor"); tell() } }
    /// What the boats may have in a race you lay for others: the crew to trim, and an autopilot.
    var crewMay = Saved.bool("raceCrew") ?? false { didSet { Saved.set(crewMay, "raceCrew"); tell() } }
    var pilotMay = Saved.bool("racePilot") ?? false { didSet { Saved.set(pilotMay, "racePilot"); tell() } }

    /// The room you're in; nil when you sail alone.
    private(set) var status: RoomStatus?
    /// Why you're not in one, if you asked to be.
    private(set) var problem = ""
    let voice = VoiceModel()                   // the others' voices, and yours (Voice.swift)
    @ObservationIgnored private var physics: Physics?
    @ObservationIgnored private var line: Line?
    @ObservationIgnored private var since: Double = 0

    private var allow: [String] { (crewMay ? ["trim"] : []) + (pilotMay ? ["steer"] : []) }

    /// Join a room by its code or a link to it; or with "" open a new one.
    func join(_ code: String, _ model: AppModel) {
        guard model.sailing else { return }
        physics = model.physics
        problem = model.physics.together(code, name: name, allow: allow, ids: model.boats.map(\.id).filter(model.physics.canSail))
        refresh(model)
        if let status { voice.join(status.room, model.physics) }
    }

    func leave(_ model: AppModel) {
        physics?.leaveRoom()
        send()
        alone(model)
    }

    /// She has stopped sailing: her line goes with her.
    func comeIn() {
        voice.comeIn(from: status?.room)
        line?.close()
        line = nil
        status = nil
        problem = ""
        physics = nil
    }

    /// Each frame while sailing.
    func tick(_ dt: Double, _ model: AppModel) {
        guard physics != nil else { return }
        send()
        voice.tick(dt, joined: status?.joining == false)
        since += dt
        guard since > 0.25 else { return }
        since = 0
        refresh(model)
    }

    private func refresh(_ model: AppModel) {
        let now = physics?.roomStatus()
        guard now != status else { return }
        let key = status?.key
        status = now
        guard let now else { return alone(model) }
        if now.key != key { model.racing.changed() }
        // a race with others may take the helm or the sheets from the crew
        if now.trims != model.crewTrims { model.crewTrims = now.trims }
        if now.hand != model.handHelm {
            model.handHelm = now.hand
            if now.hand { model.wheel = model.readout.wheel }
        }
    }

    /// Alone again, with your own wind, sea and company.
    private func alone(_ model: AppModel) {
        voice.leave()
        line?.close()
        line = nil
        status = nil
        physics = nil
        guard model.sailing else { return }
        model.physics.wind(model.windKnots)
        model.physics.sea(model.seaKind)
        model.physics.wind(from: model.windFrom)
        model.physics.gusts(model.gust)
        model.physics.current(model.current, to: model.currentTo)
        model.racing.muster()
    }

    private func tell() { physics?.sayWho(name, allow: allow) }

    /// Hand what the simulator has to say to the line.
    private func send() {
        for m in physics?.roomOut() ?? [] {
            switch m.what {
            case let .open(url):
                line?.close()
                line = Line(m.line, url) { [weak self] n, news in self?.hear(n, news) }
            case let .text(s): if line?.n == m.line { line?.send(.string(s)) }
            case let .data(d): if line?.n == m.line { line?.send(.data(d)) }
            case .close: if line?.n == m.line { line?.close(); line = nil }
            }
        }
    }

    private func hear(_ n: Int, _ news: Line.News) {
        switch news {
        case .open: physics?.roomHear(n, "open", "")
        case let .text(s): physics?.roomHear(n, "text", s)
        case let .data(d): physics?.roomHear(n, "data", d.map { Int($0) })
        case let .closed(code): physics?.roomHear(n, "close", code)
        case .refused:                         // relay/worker.js ALLOWED: it was published before this app was let in
            problem = "The relay does not let this app in yet: it needs publishing again (relay/worker.js)."
            physics?.leaveRoom()
        }
    }
}

/// sim/together.js status().
struct RoomStatus: Equatable {
    struct Sailor: Equatable, Identifiable { var id: Int, name: String, text: String }
    var room = "", joining = false, host = false
    var leader = ""                            // whose wind and race they are, if not yours
    var key = ""                               // changes when the boats to draw do
    var hand = false, trims = true             // who has the helm and the sheets of your boat
    var declined = false                       // there is a race, and you've left it
    var boats: [Sailor] = []

    /// The way in for somebody with a browser; the code alone does for this app.
    var link: URL { URL(string: "https://ericvh.github.io/boats/sail.html?with=\(room)")! }
}

/// One WebSocket to the relay. Everything about it happens on the main thread but the waiting.
@MainActor
private final class Line {
    enum News { case open, text(String), data(Data), closed(Int), refused }
    let n: Int
    private let task: URLSessionWebSocketTask
    private var over = false

    init(_ n: Int, _ url: URL, heard: @escaping @MainActor (Int, News) -> Void) {
        self.n = n
        var ask = URLRequest(url: url)
        ask.setValue("boatwalk://app", forHTTPHeaderField: "Origin")         // who is asking: the relay lets in only those it knows
        task = URLSession.shared.webSocketTask(with: ask)
        task.resume()
        Task { [weak self, task] in
            var open = false
            while true {
                do {
                    let m = try await task.receive()
                    guard let self, !self.over else { return }
                    if !open { open = true; heard(n, .open) }                // the relay speaks first
                    switch m {
                    case let .string(s): heard(n, .text(s))
                    case let .data(d): heard(n, .data(d))
                    @unknown default: break
                    }
                } catch {
                    guard let self, !self.over else { return }
                    self.over = true
                    let refused = (task.response as? HTTPURLResponse)?.statusCode == 403
                    return heard(n, refused ? .refused : .closed(task.closeCode.rawValue))
                }
            }
        }
    }

    func send(_ m: URLSessionWebSocketTask.Message) {
        guard !over else { return }
        Task { [task] in try? await task.send(m) }
    }

    func close() {
        guard !over else { return }
        over = true
        task.cancel(with: .normalClosure, reason: nil)
    }
}

/// The room, asked of sim.js.
extension Physics {
    struct RoomNews {
        enum What { case open(URL), text(String), data(Data), close }
        let line: Int, what: What
    }

    func together(_ code: String, name: String, allow: [String], ids: [String]) -> String {
        let bytes = (0..<8).map { _ in Int(UInt8.random(in: 0...255)) }      // for a new room's code: Swift's own generator, which can't be guessed
        return sim?.invokeMethod("together", withArguments: [code, bytes, ["name": name, "allow": allow] as [String: Any], ids])?.toString() ?? ""
    }
    func sayWho(_ name: String, allow: [String]) { _ = sim?.invokeMethod("sayWho", withArguments: [name, allow]) }
    func leaveRoom() { _ = sim?.invokeMethod("leaveRoom", withArguments: []) }
    func roomHear(_ line: Int, _ kind: String, _ what: Any) { _ = sim?.invokeMethod("roomHear", withArguments: [line, kind, what]) }

    func roomOut() -> [RoomNews] {
        guard let v = sim?.invokeMethod("roomOut", withArguments: []), v.isArray else { return [] }
        return (v.toArray() as? [[Any]] ?? []).compactMap { m in
            guard m.count == 3, let n = (m[0] as? NSNumber)?.intValue, let kind = m[1] as? String else { return nil }
            switch kind {
            case "open": return (m[2] as? String).flatMap(URL.init(string:)).map { RoomNews(line: n, what: .open($0)) }
            case "text": return (m[2] as? String).map { RoomNews(line: n, what: .text($0)) }
            case "data": return (m[2] as? [NSNumber]).map { RoomNews(line: n, what: .data(Data($0.map(\.uint8Value)))) }
            default: return RoomNews(line: n, what: .close)
            }
        }
    }

    func roomStatus() -> RoomStatus? {
        guard let v = sim?.invokeMethod("roomStatus", withArguments: []), v.isObject, let d = v.toDictionary() else { return nil }
        let text = { (k: String) in d[k] as? String ?? "" }, yes = { (k: String) in (d[k] as? NSNumber)?.boolValue ?? false }
        var s = RoomStatus()
        s.room = text("room"); s.joining = text("state") != "on"; s.host = yes("host"); s.leader = text("leader"); s.key = text("key")
        s.hand = yes("hand"); s.trims = yes("trims"); s.declined = yes("declined")
        s.boats = (d["boats"] as? [[String: Any]] ?? []).compactMap { b in
            guard let id = b["id"] as? NSNumber, let name = b["name"] as? String, let text = b["text"] as? String else { return nil }
            return .init(id: id.intValue, name: name, text: text)
        }
        return s
    }

    /// One of the islands a room is sailed among: rings of points from her middle, and their colours.
    struct Isle { let at: SIMD3<Float>, reach: Float, rings: Int, round: Int, points: [SIMD3<Float>], colours: [UInt8] }

    func isles() -> [Isle] {
        (sim?.invokeMethod("isles", withArguments: [])?.toArray() as? [[String: Any]] ?? []).compactMap { d in
            let n = { (k: String) in (d[k] as? NSNumber)?.floatValue ?? 0 }
            guard let p = (d["points"] as? [NSNumber])?.map(\.floatValue), let c = d["colours"] as? [NSNumber] else { return nil }
            return Isle(at: [n("x"), 0, n("z")], reach: n("reach"), rings: Int(n("rings")), round: Int(n("round")),
                        points: stride(from: 0, to: p.count - 2, by: 3).map { [p[$0], p[$0 + 1], p[$0 + 2]] }, colours: c.map(\.uint8Value))
        }
    }
}
