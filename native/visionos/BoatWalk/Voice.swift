import AVFAudio
import JavaScriptCore
import LiveKitWebRTC
import Observation
import RealityKit

/// Voice in sailing together, with people in this app and in browsers: a voice comes from where the other boat lies, fading with
/// distance, or over the radio, loud and clear however far off. Who calls whom and what is said of it are sim/voice.js, which is
/// the web page's own; the connections and the microphone (Switchboard) and what you hear (Ear) are here.
@MainActor @Observable
final class VoiceModel {
    /// How it is, or nil when you're not in a room.
    private(set) var status: VoiceStatus?
    /// Whether boats nearby hear you without the radio's button.
    var open = Saved.bool("voiceOpen") ?? true { didSet { Saved.set(open, "voiceOpen"); physics?.voiceDo("open", open) } }

    @ObservationIgnored private var physics: Physics?
    @ObservationIgnored private let board = Switchboard()
    @ObservationIgnored private var since: Double = 0
    @ObservationIgnored private var was: String?       // the room she was in with voice on, if she has stopped sailing in it
    @ObservationIgnored private var resume = false

    func start() { physics?.voiceDo("open", open); physics?.voiceDo("start") }
    func stop() { physics?.voiceDo("stop") }
    /// On the radio, or off it.
    func talk(_ on: Bool) { tell("talk", on) }
    /// The radio's button, down or up: held, it is on for as long; tapped, until it is tapped again (src/sail/voice.js press).
    func press(_ down: Bool) { tell("press", down) }
    /// It was let go where it was pressed. A pinch that turned into a scroll wasn't.
    func tap() { tell("tap") }
    private func tell(_ what: String, _ on: Bool = true) {
        physics?.voiceDo(what, on)
        since = 1                                       // show it at once
    }

    /// You're in a room. In the same one again, in another boat, voice goes on as it was.
    func join(_ room: String, _ physics: Physics) {
        self.physics = physics
        board.clear()
        resume = room == was
        was = nil
    }

    /// She has stopped sailing, in this room if she was in one.
    func comeIn(from room: String?) {
        was = status?.state == "on" ? room : nil
        leave()
    }

    func leave() {
        board.clear()
        physics = nil
        status = nil
        resume = false
    }

    /// Each frame while sailing in a room. joined: the relay has let you in.
    func tick(_ dt: Double, joined: Bool) {
        guard let physics else { return }
        if joined, resume { resume = false; start() }
        for c in physics.voiceOut() { board.run(c) { [weak self] n, kind, what in self?.physics?.voiceNews(n, kind, what) } }
        since += dt
        guard since > 0.1 else { return }
        since = 0
        let now = joined ? physics.voiceStatus() : nil
        if now != status { status = now }
    }

    /// Each frame: put each voice where it comes from. world: what the physics' coordinates are in; eye: where you are in them.
    func hear(in world: Entity, eye: SIMD3<Float>) {
        guard let physics, !board.ears.isEmpty else { return }
        let e = physics.voiceEars()
        for i in stride(from: 0, to: e.count - 6, by: 7) {
            board.ears[Int(e[i])]?.place(radio: e[i + 1] > 0, loud: e[i + 2], top: e[i + 3], at: [e[i + 4], e[i + 5], e[i + 6]], eye: eye, in: world)
        }
    }
}

/// sim/voice.js status().
struct VoiceStatus: Equatable {
    var state = "off"                          // or asking, on
    var text = "", air = ""                    // how it is; who is on the radio
    var mic = false, talking = false
    var quiet = false                          // somebody is on the radio: her own sounds step back
    var boats: [Int: String] = [:]             // how it is with each boat that has voice on
}

/// What sim/voice.js wants done: with connection n, or with the microphone where n is 0.
struct VoiceOrder { let n: Int, what: String, arg: Any, ask: Int }

extension Physics {
    func voiceDo(_ what: String, _ on: Bool = true) { _ = sim?.invokeMethod("voiceDo", withArguments: [what, on]) }
    func voiceNews(_ n: Int, _ kind: String, _ what: Any) { _ = sim?.invokeMethod("voiceNews", withArguments: [n, kind, what]) }
    func voiceEars() -> [Float] { (sim?.invokeMethod("voiceEars", withArguments: [])?.toArray() as? [NSNumber] ?? []).map(\.floatValue) }

    func voiceOut() -> [VoiceOrder] {
        guard let v = sim?.invokeMethod("voiceOut", withArguments: []), v.isArray else { return [] }
        return (v.toArray() as? [[Any]] ?? []).compactMap { m in
            guard m.count == 4, let n = m[0] as? NSNumber, let what = m[1] as? String, let ask = m[3] as? NSNumber else { return nil }
            return VoiceOrder(n: n.intValue, what: what, arg: m[2], ask: ask.intValue)
        }
    }

    func voiceStatus() -> VoiceStatus? {
        guard let v = sim?.invokeMethod("voiceStatus", withArguments: []), v.isObject, let d = v.toDictionary() else { return nil }
        let text = { (k: String) in d[k] as? String ?? "" }, yes = { (k: String) in (d[k] as? NSNumber)?.boolValue ?? false }
        var s = VoiceStatus(state: text("state"), text: text("text"), air: text("air"), mic: yes("mic"), talking: yes("talking"), quiet: yes("quiet"))
        for b in d["boats"] as? [[String: Any]] ?? [] {
            if let id = b["id"] as? NSNumber, let how = b["how"] as? String { s.boats[id.intValue] = how }
        }
        return s
    }
}

// MARK: - the connections

/// WebRTC itself. Made once, when voice is first turned on, and kept; safe from any thread.
private final class Exchange: @unchecked Sendable {
    static let shared = Exchange()
    let factory: LKRTCPeerConnectionFactory
    private let lock = NSLock()
    private var before: (AVAudioSession.Category, AVAudioSession.Mode, AVAudioSession.CategoryOptions)?

    private init() {
        _ = LKRTCInitializeSSL()
        factory = LKRTCPeerConnectionFactory(audioDeviceModuleType: .audioEngine, bypassVoiceProcessing: false,
                                             encoderFactory: nil, decoderFactory: nil, audioProcessingModule: nil)
        factory.audioDeviceModule.duckingLevel = .min          // the echo canceller would turn down the wind, the water and the radio itself
    }

    /// Ready the headset's sound to record as well as play, or put it back as it was. Slow: not on the main thread.
    func recording(_ on: Bool) throws {
        lock.lock()
        defer { lock.unlock() }
        let session = AVAudioSession.sharedInstance()
        if on {
            if before == nil { before = (session.category, session.mode, session.categoryOptions) }
            try session.setCategory(.playAndRecord, mode: .default, options: [.mixWithOthers])
            try session.setActive(true)
        } else if let (category, mode, options) = before {
            before = nil
            try session.setCategory(category, mode: mode, options: options)
        }
    }
}

/// The microphone and the connection to each boat with voice on, worked as sim/voice.js says.
@MainActor
private final class Switchboard {
    typealias News = @MainActor (Int, String, Any) -> Void
    private var lines: [Int: Line] = [:]
    private var mic: LKRTCAudioTrack?
    var ears: [Int: Ear] { lines.compactMapValues(\.ear) }

    func run(_ order: VoiceOrder, news: @escaping News) {
        let done: @MainActor (Any) -> Void = { x in news(order.n, "done", [order.ask, x]) }
        let failed: @MainActor (String) -> Void = { why in news(order.n, "failed", [order.ask, why]) }
        switch order.what {
        case "mic":
            Task {
                let allowed = await AVAudioApplication.requestRecordPermission()
                let ready = await Task.detached { () -> Bool in
                    let exchange = Exchange.shared               // made here: it takes longer than a frame
                    guard allowed else { return false }
                    do { try exchange.recording(true); return true } catch { return false }
                }.value
                if ready {
                    let factory = Exchange.shared.factory, none = LKRTCMediaConstraints(mandatoryConstraints: nil, optionalConstraints: nil)
                    mic = factory.audioTrack(with: factory.audioSource(with: none), trackId: "mic")
                }
                done(ready)
            }
        case "mute": mic?.isEnabled = !((order.arg as? NSNumber)?.boolValue ?? false)
        case "shut": shut()
        case "open": lines[order.n] = Line(order.n, servers: order.arg, news: news)
        case "close": lines.removeValue(forKey: order.n)?.close()
        default:
            if let line = lines[order.n] { line.run(order, mic: mic, done: done, failed: failed) } else if order.ask != 0 { failed("hung up") }
        }
    }

    /// Everything hung up and the microphone shut.
    func clear() {
        for l in lines.values { l.close() }
        lines = [:]
        shut()
    }

    private func shut() {
        guard mic != nil else { return }
        mic = nil
        Task.detached { try? Exchange.shared.recording(false) }
    }
}

/// The connection to one boat. WebRTC gives its news on a thread of its own; all else here is on the main one.
@MainActor
private final class Line: NSObject, LKRTCPeerConnectionDelegate {
    private let n: Int, news: Switchboard.News
    private var pc: LKRTCPeerConnection?
    private(set) var ear: Ear?
    private static var none: LKRTCMediaConstraints { LKRTCMediaConstraints(mandatoryConstraints: nil, optionalConstraints: nil) }

    init(_ n: Int, servers: Any, news: @escaping Switchboard.News) {
        self.n = n
        self.news = news
        super.init()
        let c = LKRTCConfiguration()
        c.sdpSemantics = .unifiedPlan
        c.bundlePolicy = .maxBundle
        c.iceServers = Self.servers(servers)
        pc = Exchange.shared.factory.peerConnection(with: c, constraints: Self.none, delegate: self)
    }

    /// The TURN server's certificate is not checked. WebRTC here knows only its own short list of authorities, which has not Let's
    /// Encrypt's (relay/turn), so it would turn our own server away. Nothing rests on it: the voices are encrypted from end to end
    /// whatever carries them, the password is never sent, and the same server is used without TLS wherever the network allows.
    private static func servers(_ x: Any) -> [LKRTCIceServer] {
        (x as? [[String: Any]] ?? []).compactMap { s in
            guard let urls = s["urls"] as? [String] ?? (s["urls"] as? String).map({ [$0] }) else { return nil }
            return LKRTCIceServer(urlStrings: urls, username: s["username"] as? String, credential: s["credential"] as? String, tlsCertPolicy: .insecureNoCheck)
        }
    }

    func close() {
        ear?.stop()
        ear = nil
        pc?.delegate = nil
        pc?.close()
        pc = nil
    }

    func run(_ order: VoiceOrder, mic: LKRTCAudioTrack?, done: @escaping @MainActor (Any) -> Void, failed: @escaping @MainActor (String) -> Void) {
        guard let pc else { return failed("hung up") }
        let ended = { @Sendable (error: Error?) in
            DispatchQueue.main.async { if let error { failed(error.localizedDescription) } else { done(NSNull()) } }
        }
        let made = { @Sendable (d: LKRTCSessionDescription?, error: Error?) in
            let sdp = d?.sdp, why = error?.localizedDescription ?? "nothing came of it"
            DispatchQueue.main.async { if let sdp { done(sdp) } else { failed(why) } }
        }
        let arg = order.arg as? [String: Any] ?? [:]
        switch order.what {
        case "servers":
            let c = pc.configuration
            c.iceServers = Self.servers(order.arg)
            _ = pc.setConfiguration(c)
        case "talk":
            guard let mic, let sender = pc.add(mic, streamIds: ["voice"]) else { return }
            let p = sender.parameters
            p.encodings.first?.maxBitrateBps = 32_000             // src/sail/voice.js WORDS
            sender.parameters = p
        case "listen":
            let way = LKRTCRtpTransceiverInit()
            way.direction = .recvOnly
            _ = pc.addTransceiver(of: .audio, init: way)
        case "offer": pc.offer(for: Self.none, completionHandler: made)
        case "answer": pc.answer(for: Self.none, completionHandler: made)
        case "local", "remote":
            let d = LKRTCSessionDescription(type: arg["type"] as? String == "offer" ? .offer : .answer, sdp: arg["sdp"] as? String ?? "")
            if order.what == "local" { pc.setLocalDescription(d, completionHandler: ended) } else { pc.setRemoteDescription(d, completionHandler: ended) }
        case "ice":
            let c = LKRTCIceCandidate(sdp: arg["candidate"] as? String ?? "", sdpMLineIndex: (arg["sdpMLineIndex"] as? NSNumber)?.int32Value ?? 0, sdpMid: arg["sdpMid"] as? String)
            pc.add(c, completionHandler: ended)
        case "stats":
            pc.statistics { report in
                let some = ["transport", "candidate-pair", "local-candidate", "remote-candidate"]
                let out = report.statistics.values.filter { some.contains($0.type) }.map { s in
                    (s.values as [String: Any]).merging(["id": s.id, "type": s.type]) { $1 }
                }
                DispatchQueue.main.async { done(out) }
            }
        default: if order.ask != 0 { failed("what is \(order.what)?") }
        }
    }

    // MARK: its news

    nonisolated private func main(_ f: @escaping @MainActor (Line) -> Void) {
        DispatchQueue.main.async { MainActor.assumeIsolated { if self.pc != nil { f(self) } } }
    }

    nonisolated func peerConnection(_: LKRTCPeerConnection, didGenerate c: LKRTCIceCandidate) {
        let what: [String: Any] = ["candidate": c.sdp, "sdpMid": c.sdpMid ?? "0", "sdpMLineIndex": Int(c.sdpMLineIndex)]
        main { $0.news($0.n, "found", what) }
    }
    nonisolated func peerConnection(_: LKRTCPeerConnection, didChange state: LKRTCPeerConnectionState) {
        let names: [LKRTCPeerConnectionState: String] = [.new: "new", .connecting: "connecting", .connected: "connected", .disconnected: "disconnected", .failed: "failed", .closed: "closed"]
        guard let name = names[state] else { return }
        main { $0.news($0.n, "state", name) }
    }
    nonisolated func peerConnection(_: LKRTCPeerConnection, didAdd receiver: LKRTCRtpReceiver, streams _: [LKRTCMediaStream]) {
        guard let track = receiver.track as? LKRTCAudioTrack else { return }
        main { line in
            guard line.ear == nil else { return }
            track.source.volume = 0                               // WebRTC would play it in the middle of your head: the Ear plays it instead
            line.ear = Ear(track)
        }
    }
    nonisolated func peerConnection(_: LKRTCPeerConnection, didChange _: LKRTCSignalingState) {}
    nonisolated func peerConnection(_: LKRTCPeerConnection, didAdd _: LKRTCMediaStream) {}
    nonisolated func peerConnection(_: LKRTCPeerConnection, didRemove _: LKRTCMediaStream) {}
    nonisolated func peerConnectionShouldNegotiate(_: LKRTCPeerConnection) {}
    nonisolated func peerConnection(_: LKRTCPeerConnection, didChange _: LKRTCIceConnectionState) {}
    nonisolated func peerConnection(_: LKRTCPeerConnection, didChange _: LKRTCIceGatheringState) {}
    nonisolated func peerConnection(_: LKRTCPeerConnection, didRemove _: [LKRTCIceCandidate]) {}
    nonisolated func peerConnection(_: LKRTCPeerConnection, didOpen _: LKRTCDataChannel) {}
}

// MARK: - what you hear

/// One voice, with the two ways to the ear that src/sail/voice.js gives it: near, from where her boat lies, and radio, evened out and
/// in both ears alike. Only one is open at a time.
@MainActor
private final class Ear {
    private let near = Entity(), radio = Entity()
    private let nearby = Tape(evened: false), clear = Tape(evened: true)
    private let track: LKRTCAudioTrack, tap: Tap
    private var playing: [AudioGeneratorController] = []

    init(_ track: LKRTCAudioTrack) {
        self.track = track
        tap = Tap([nearby, clear])
        // how loud it is goes by the boats' distance (sim/voice.js), not by where the entity is
        near.components.set(SpatialAudioComponent(gain: 0, directivity: .beam(focus: 0), distanceAttenuation: .rolloff(factor: 0)))
        radio.components.set(ChannelAudioComponent())
        track.add(tap)
    }

    func stop() {
        track.remove(tap)
        for c in playing { c.stop() }
        near.removeFromParent()
        radio.removeFromParent()
    }

    func place(radio on: Bool, loud: Float, top: Float, at: SIMD3<Float>, eye: SIMD3<Float>, in world: Entity) {
        if near.parent !== world {
            world.addChild(near)
            world.addChild(radio)
            if playing.isEmpty {
                for (e, tape) in [(near, nearby), (radio, clear)] {
                    if let c = try? e.playAudio(configuration: AudioGeneratorConfiguration(layoutTag: kAudioChannelLayoutTag_Mono), tape.handler) { playing.append(c) }
                }
            }
        }
        nearby.set(gain: on ? 0 : loud, top: top)
        clear.set(gain: on ? 1 : 0)
        let away = at - eye, d = simd_length(away)
        if loud > 0, d > 0.1 { near.position = eye + away / d * min(d, 20) }      // no further than it need be for a step on deck not to turn it
    }
}

/// Where WebRTC leaves a voice, ten milliseconds at a time, on a thread of its own.
private final class Tap: NSObject, LKRTCAudioRenderer {
    private let tapes: [Tape]
    init(_ tapes: [Tape]) { self.tapes = tapes }

    func render(pcmBuffer b: AVAudioPCMBuffer) {
        let n = Int(b.frameLength), channels = Int(b.format.channelCount)
        guard n > 0, channels > 0 else { return }
        let step = b.format.isInterleaved ? channels : 1          // the first channel: a voice has no more
        let voice: [Float]
        if let f = b.floatChannelData { voice = (0..<n).map { f[0][$0 * step] } }
        else if let i = b.int16ChannelData { voice = (0..<n).map { Float(i[0][$0 * step]) / 32768 } }
        else { return }
        let k = b.format.sampleRate / Double(Tape.rate)
        guard k > 0 else { return }
        let out = k == 1 ? voice : (0..<Int(Double(n) / k)).map { i in
            let x = Double(i) * k, j = min(Int(x), n - 1), f = Float(x - Double(j))
            return voice[j] * (1 - f) + voice[min(j + 1, n - 1)] * f
        }
        for t in tapes { t.write(out) }
    }
}

/// A voice on its way from WebRTC's thread to the one that plays it, with its gain, and its top taken off or (for the radio) its loudness evened out.
final class Tape: @unchecked Sendable {
    static let rate = 48_000
    private static let ready = rate / 25, most = rate / 5          // 40 ms in hand before it is played; past 200 ms it has fallen behind, and skips
    private let evened: Bool, lock = NSLock()
    // under the lock
    private var ring = [Float](repeating: 0, count: rate), head = 0, count = 0
    private var gain: Float = 0, top: Float = 12_000
    // the playing thread's own
    private var level: Float = 0, run = false, low1: Float = 0, low2: Float = 0, loud: Float = 0, even: Float = 1
    private var late = [Float](repeating: 0, count: rate / 200), at = 0      // 5 ms, so that the evening out comes before a loud sound and not after

    init(evened: Bool) { self.evened = evened }

    func set(gain: Float, top: Float = 12_000) {
        lock.lock()
        self.gain = gain; self.top = top
        lock.unlock()
    }

    func write(_ x: [Float]) {
        lock.lock()
        defer { lock.unlock() }
        for v in x { ring[(head + count) % ring.count] = v; if count < ring.count { count += 1 } else { head = (head + 1) % ring.count } }
        if count > Self.most { head = (head + count - Self.ready) % ring.count; count = Self.ready }
    }

    /// The next n samples. False if there was nothing to play.
    func read(into out: UnsafeMutablePointer<Float>, _ n: Int) -> Bool {
        lock.lock()
        let want = gain, top = top
        if !run { run = count >= max(Self.ready, n) }
        let some = run ? min(n, count) : 0
        for i in 0..<some { out[i] = ring[(head + i) % ring.count] }
        head = (head + some) % ring.count
        count -= some
        lock.unlock()
        for i in some..<n { out[i] = 0 }
        if some < n { run = false }
        guard some > 0 else { return false }
        let ease = 1 - exp(-1 / (0.03 * Float(Self.rate))), cut = 1 - exp(-2 * Float.pi * top / Float(Self.rate))
        let up = 1 - exp(-1 / (0.001 * Float(Self.rate))), down = 1 - exp(-1 / (0.15 * Float(Self.rate)))
        for i in 0..<some {
            var x = out[i]
            if evened {                                           // the page's compressor: 6 to 1 over -30 dB, and 15 dB made up
                let a = abs(x)
                loud += (a - loud) * (a > loud ? up : down)
                if i % 16 == 0 { even = pow(10, (15 - max(0, 20 * log10(max(loud, 1e-6)) + 30) * 5 / 6) / 20) }
                swap(&x, &late[at])
                at = (at + 1) % late.count
                x *= even
            } else {
                low1 += (x - low1) * cut
                low2 += (low1 - low2) * cut
                x = low2
            }
            level += (want - level) * ease
            out[i] = min(max(x * level, -1), 1)
        }
        return true
    }

    var handler: Audio.GeneratorRenderHandler {
        return { silence, _, frames, data in
            let list = UnsafeMutableAudioBufferListPointer(data)
            guard let first = list.first?.mData?.assumingMemoryBound(to: Float.self) else { return noErr }
            silence.pointee = ObjCBool(!self.read(into: first, Int(frames)))
            return noErr
        }
    }
}
