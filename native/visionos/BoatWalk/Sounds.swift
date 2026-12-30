import AudioToolbox
import AVFAudio
import RealityKit

/// The sounds of her sailing, made as sail/sound.js makes them: from one loop of filtered noise, nothing downloaded.
/// Each comes from where it belongs, spatialized by RealityKit: the wind in the rig from the mast, the water along her
/// from both sides of the hull, a luffing sail flogging where it is, a winch's pawls clicking while a sheet comes in, and
/// the engines' hum from under the cockpit. Levels and filters follow sail/sound.js's update; the winch is this app's own.
@MainActor
final class Sounds {
    let group = Entity()
    private var voices: [Voice] = []
    private let wind = Layer(.band, 380, 0.7), howl = Layer(.band, 720, 9)
    private let wash = [Layer(.low, 900, 0.3), Layer(.low, 900, 0.3)], hiss = [Layer(.high, 2400, 0.3), Layer(.high, 2400, 0.3)]
    private let flog = Layer(.band, 170, 1.1, smoothing: 0.02)
    private let pawls = Layer(.band, 2600, 3, smoothing: 0.01)
    private let motor = Layer(.saw, 160, 1)
    private let flogAt = Entity(), winchAt = Entity()
    private let plan: SailPlan
    private let winches: Winches?
    private var t: Float = 0
    private var sheets: (main: Double, jib: Double)?

    /// engines: how many she has; they are heard from under the cockpit, as one.
    init(plan: SailPlan, winches: Winches?, engines: Int = 0) {
        self.plan = plan
        self.winches = winches
        group.name = "sounds"
        let at = { (p: SIMD2<Float>) -> SIMD3<Float> in [0, p.x, -p.y] }
        // the wind in the rig: from the mast, a third of the way up
        voices.append(Voice(at: at(plan.neck) + [0, (plan.head.x - plan.neck.x) * 0.35, 0], layers: [wind, howl], in: group))
        // the water along her, either side where she is widest, just above the waterline
        for (i, sd) in [Float(-1), 1].enumerated() {
            voices.append(Voice(at: [sd * plan.side.x, 0.3, -plan.side.y], layers: [wash[i], hiss[i]], in: group))
        }
        voices.append(Voice(entity: flogAt, layers: [flog], in: group))
        voices.append(Voice(entity: winchAt, layers: [pawls], in: group))
        if engines > 0 { voices.append(Voice(at: [0, 0.3, -min(2, plan.side.y)], layers: [motor], in: group)) }
    }

    /// Sound on or off.
    var on = true { didSet { for v in voices { v.on = on } } }

    /// Quieter, while somebody is on the radio.
    var quiet = false { didSet { if quiet != oldValue { for v in voices { v.entity.components[SpatialAudioComponent.self]?.gain = quiet ? -10 : 0 } } } }

    func update(_ s: SailState, dt: Float) {
        guard dt > 0 else { return }
        t += dt
        let V = Float(s.aws), U = Float(abs(s.bsp)), c = { (x: Float, a: Float, b: Float) in min(max(x, a), b) }
        wind.set(gain: pow(c(V / 30, 0, 2), 1.7).clamped(0, 1.1) * 0.5, freq: 240 + V * 15)
        howl.set(gain: c((V - 16) / 30, 0, 0.7) * 0.5, freq: 480 + V * 17 + 40 * sin(t * 0.7))
        let slap = 1 + 0.35 * sin(t * 1.1)
        for i in 0..<2 {         // sail/sound.js's one voice, from two places
            wash[i].set(gain: c(U / 9, 0, 1.2) * 0.42 * slap * 0.75, freq: 380 + U * 90)
            hiss[i].set(gain: c((U - 4) / 14, 0, 0.5) * 0.3 * 0.75)
        }
        // a luffing sail flogs, from the middle of it; a battened main less (the physics' luff already allows for its battens)
        let main = s.hoisted > 0.1 ? Float(s.mainLuff) : 0, jib = s.unfurled > 0.1 && s.headsail >= 0 ? Float(s.jibLuff) : 0
        let luff = max(main, jib)
        flog.set(gain: luff * c(V / 18, 0, 1.3) * 1.3 * (0.35 + 0.65 * max(0, sin(t * 21) * sin(t * 6.3 + 1))))
        if jib > main, let j = plan.jib {
            flogAt.position = ([0, j.tack.x, -j.tack.y] + [0, j.head.x, -j.head.y] + [Float(s.jibSide) * 0.6, j.clew.x, -j.clew.y]) / 3
        } else {
            let a = Spars.boomAngle(s, sailing: true) * .pi / 180, d = (plan.neck.y - plan.clew.y) * 0.4
            flogAt.position = [sin(a) * d, plan.neck.x + (plan.head.x - plan.neck.x) * 0.4, -plan.neck.y + cos(a) * d]
        }
        // a sheet coming in clicks the winch's pawls, faster as it comes in faster
        var rate: Float = 0, which: SIMD3<Float>?
        if let last = sheets {
            let m = Float(last.main - s.mainSheet) / dt, j = Float(last.jib - s.jibSheet) / dt    // degrees a second, + sheeting in; the crew's small tweaks don't count
            if m > 2, m >= j { rate = m; which = winches?.main.first }
            if j > 2, j > m { rate = j; which = winches?.jib.count == 2 ? winches?.jib[s.jibSide < 0 ? 0 : 1] : nil }
        }
        sheets = (s.mainSheet, s.jibSheet)
        if let which { winchAt.position = which }
        let run = c(rate / 12, 0, 1)
        pawls.set(gain: which != nil && run > 0.03 ? 0.18 + 0.3 * run : 0, freq: 2600, pulse: 5 + 13 * run)
        // the engines, as sail/sound.js has them: a low hum that rises with the throttle, ahead or astern
        let th = Float(abs(s.throttle))
        motor.set(gain: th > 0.02 ? 0.05 + 0.1 * th : 0, tone: 24 + 46 * th)
    }
}

/// One place a sound comes from: an entity playing a generator that mixes its layers.
@MainActor
private final class Voice {
    let entity: Entity
    private var controller: AudioGeneratorController?

    convenience init(at p: SIMD3<Float>, layers: [Layer], in group: Entity) {
        let e = Entity()
        e.position = p
        self.init(entity: e, layers: layers, in: group)
    }

    init(entity: Entity, layers: [Layer], in group: Entity) {
        self.entity = entity
        group.addChild(entity)
        entity.components.set(SpatialAudioComponent(gain: 0, directivity: .beam(focus: 0)))
        controller = try? entity.playAudio(configuration: AudioGeneratorConfiguration(layoutTag: kAudioChannelLayoutTag_Mono), Layer.render(layers))
    }

    var on = true { didSet { if on { controller?.play() } else { controller?.stop() } } }
}

/// One layer of filtered noise, as sail/sound.js's layer: a biquad filter on the noise loop, and a gain that
/// eases towards where it's set (setTargetAtTime). Set from the main thread; read on the audio thread.
/// A `saw` layer filters a sawtooth of its own instead of the noise, as sail/sound.js's motor does.
private final class Layer: @unchecked Sendable {
    enum Kind { case low, high, band, saw }
    static let rate: Float = 48_000
    /// sail/sound.js's noise: a little brown, a little white, four seconds of it, looped without a click.
    static let noise: [Float] = {
        let n = Int(rate) * 4
        var d = [Float](repeating: 0, count: n), b: Float = 0, r: UInt32 = 0x1234_5678
        for i in 0..<n {
            r = r &* 1_664_525 &+ 1_013_904_223
            let w = Float(r >> 8) / Float(1 << 24) * 2 - 1
            b = 0.97 * b + 0.12 * w
            d[i] = b * 0.9 + w * 0.12
        }
        for i in 0..<4000 { let f = Float(i) / 4000; d[i] = d[i] * f + d[n - 4000 + i] * (1 - f) }
        return d
    }()

    let kind: Kind, q: Float, smoothing: Float
    private var target: Float = 0, freq: Float, pulseHz: Float = 0, tone: Float = 30
    // the audio thread's own
    private var gain: Float = 0, at: Float, phase: Float = 0, toneAt: Float = 30, ramp: Float = 0
    private var x1: Float = 0, x2: Float = 0, y1: Float = 0, y2: Float = 0
    private var b0: Float = 0, b1: Float = 0, b2: Float = 0, a1: Float = 0, a2: Float = 0, built: Float = -1

    init(_ kind: Kind, _ freq: Float, _ q: Float, smoothing: Float = 0.15) {
        self.kind = kind; self.freq = freq; self.q = q; self.smoothing = smoothing; at = freq
        pos = Int.random(in: 0..<(Int(Self.rate) * 3))
    }
    private var pos: Int

    /// gain: as sail/sound.js's; freq: the filter's; pulse: clicks a second (0 for a steady sound); tone: a sawtooth's pitch, Hz.
    func set(gain: Float, freq: Float? = nil, pulse: Float = 0, tone: Float? = nil) {
        target = gain
        if let freq { self.freq = freq }
        if let tone { self.tone = tone }
        pulseHz = pulse
    }

    /// One block of samples, added into out.
    func add(into out: UnsafeMutablePointer<Float>, count: Int) {
        let fs = Self.rate, k = 1 - exp(-1 / (fs * smoothing)), kf = 1 - exp(-Float(count) / (fs * 0.15))
        at += (freq - at) * kf
        toneAt += (tone - toneAt) * kf
        let saw = kind == .saw, rise = toneAt / fs
        if abs(at - built) > 0.5 { build() }
        let noise = Self.noise, n = noise.count, want = target, step = 2 * Float.pi * pulseHz / fs
        if want == 0 && gain < 1e-5 { gain = 0; return }
        for i in 0..<count {
            let x: Float
            if saw {
                ramp += rise; if ramp >= 1 { ramp -= 1 }
                x = 2 * ramp - 1
            } else {
                x = noise[pos]
                pos += 1; if pos == n { pos = 0 }
            }
            let y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
            x2 = x1; x1 = x; y2 = y1; y1 = y
            gain += (want - gain) * k
            var g = gain
            if pulseHz > 0 {
                phase += step; if phase > 2 * .pi { phase -= 2 * .pi }
                let s = max(0, sin(phase)); g *= s * s * s * s * s * s * s * s      // a short sharp click each turn
            }
            out[i] += y * g
        }
    }

    /// The filter's coefficients (RBJ's cookbook, as the Web Audio API's BiquadFilterNode: Q in decibels for low and high pass).
    private func build() {
        built = at
        let w = 2 * Float.pi * min(max(at, 20), Self.rate * 0.45) / Self.rate, cw = cos(w), sw = sin(w)
        let Q = kind == .band ? max(q, 0.05) : pow(10, q / 20)
        let alpha = sw / (2 * Q), a0 = 1 + alpha
        switch kind {
        case .low, .saw: b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2
        case .high: b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2
        case .band: b0 = alpha; b1 = 0; b2 = -alpha
        }
        b0 /= a0; b1 /= a0; b2 /= a0; a1 = -2 * cw / a0; a2 = (1 - alpha) / a0
    }

    /// The generator's render block for some layers: mono, their sum, at sail/sound.js's master level.
    nonisolated static func render(_ layers: [Layer]) -> Audio.GeneratorRenderHandler {
        return { silence, _, frames, data in
            let list = UnsafeMutableAudioBufferListPointer(data)
            let count = Int(frames)
            for buffer in list {
                guard let raw = buffer.mData else { continue }
                let out = raw.assumingMemoryBound(to: Float.self)
                out.initialize(repeating: 0, count: count)
                for l in layers { l.add(into: out, count: count) }
                for i in 0..<count { out[i] *= 0.8 }
            }
            silence.pointee = false
            return noErr
        }
    }
}

private extension Float {
    func clamped(_ a: Float, _ b: Float) -> Float { Swift.min(Swift.max(self, a), b) }
}
