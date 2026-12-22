import AudioToolbox
import AVFAudio
import RealityKit
import simd

/// The committee's air horn, as sail/sound.js signal() makes it: two reeds a third apart, one doubled a shade sharp so that it beats, each
/// blast coming in a little flat and sagging as the air runs out. It is meant to carry across the whole course over the wind, so it
/// fades slowly with distance, losing its top rather than its weight. And the knock of hulls that touch.
/// Each sound is worked out before it is played, away from the main thread, and comes from the way it should.
@MainActor
final class Horn {
    let entity = Entity()                      // where the sound comes from: near you, towards the signal boat
    private var playing: [AudioGeneratorController] = []

    init() {
        entity.name = "horn"
        entity.components.set(SpatialAudioComponent(gain: 0, directivity: .beam(focus: 0)))
    }

    func sound(_ s: RaceSound, from boat: SIMD3<Float>?, eye: SIMD3<Float>) {
        let away = (boat ?? eye) - eye, d = simd_length(away)
        if case .horn = s, d > 0.1 { entity.position = eye + away / d * min(d, 2) } else { entity.position = eye - [0, 1.2, 0] }      // close to, for its loudness is worked out below
        Task {
            let samples = await Task.detached(priority: .userInitiated) { () -> [Float] in
                switch s {
                case let .horn(blasts, far): return Self.blow(blasts, far: far)
                case let .bump(speed): return Self.knock(speed)
                }
            }.value
            guard !samples.isEmpty else { return }
            let tape = Tape(samples)
            guard let c = try? entity.playAudio(configuration: AudioGeneratorConfiguration(layoutTag: kAudioChannelLayoutTag_Mono), tape.handler) else { return }
            playing.append(c)
            try? await Task.sleep(for: .seconds(Double(samples.count) / Double(Self.rate) + 0.5))
            c.stop()
            playing.removeAll { $0 === c }
        }
    }

    func stop() {
        for c in playing { c.stop() }
        playing = []
    }

    nonisolated private static let rate: Float = 48_000

    nonisolated private static func blow(_ blasts: [SIMD2<Float>], far: Float) -> [Float] {
        guard let end = blasts.map({ $0.x + $0.y }).max() else { return [] }
        let wait = 0.03 + far / 340, loud = min(max(500 / (500 + far), 0.25), 1) * 0.6
        let n = Int((wait + end + 0.2) * rate)
        var out = [Float](repeating: 0, count: n)
        let reeds: [(f: Float, k: Float)] = [(440, 0.3), (442.5, 0.17), (554, 0.23)]
        // a low pass that comes down with distance, after the bell's brassy ring at 1150 Hz
        var ring = Biquad.peak(1150, q: 1.2, gain: 5, rate: rate), low = Biquad.low(min(max(4200 - far * 2.2, 1100), 4200), rate: rate)
        var phase: [Float] = [0, 0.3, 0.6]
        for b in blasts {
            let first = Int((wait + b.x) * rate), last = min(n, first + Int((b.y + 0.08) * rate))
            guard first < last else { continue }
            for i in first..<last {
                let t = Float(i - first) / rate
                let level = min(t / 0.04, 1) * min(max((b.y + 0.08 - t) / 0.12, 0), 1)
                let bend = t < 0.09 ? 0.93 + 0.07 * t / 0.09 : t > b.y - 0.04 ? 1 - 0.04 * min((t - b.y + 0.04) / 0.12, 1) : 1
                var x: Float = 0
                for (r, reed) in reeds.enumerated() {
                    phase[r] += reed.f * bend / rate
                    if phase[r] >= 1 { phase[r] -= 1 }
                    x += (2 * phase[r] - 1) * reed.k
                }
                out[i] = low.run(ring.run(x)) * level * loud
            }
        }
        return out
    }

    /// Hulls touching: a dull thump, harder the faster they closed (m/s).
    nonisolated private static func knock(_ speed: Float) -> [Float] {
        let n = Int(0.6 * rate), loud = min(0.25 + speed * 0.25, 0.9)
        var low = Biquad.low(420, rate: rate)
        return (0..<n).map { (i: Int) -> Float in
            let t = Float(i) / rate, pitch: Float = 58 + 40 * exp(-t * 30)
            let thump: Float = sin(2 * Float.pi * pitch * t) * exp(-t * 9)
            let crack: Float = low.run(Float.random(in: -1...1)) * 0.8 * exp(-t * 22)
            return (thump + crack) * loud * min(t / 0.002, 1)
        }
    }

    /// A sound played through once. Only the audio thread reads it, once it is made.
    private final class Tape: @unchecked Sendable {
        private let samples: [Float]
        private var at = 0
        init(_ samples: [Float]) { self.samples = samples }

        nonisolated var handler: Audio.GeneratorRenderHandler {
            return { silence, _, frames, data in
                let list = UnsafeMutableAudioBufferListPointer(data), count = Int(frames), left = max(0, min(count, self.samples.count - self.at))
                for buffer in list {
                    guard let raw = buffer.mData else { continue }
                    let out = raw.assumingMemoryBound(to: Float.self)
                    for i in 0..<count { out[i] = i < left ? self.samples[self.at + i] : 0 }
                }
                self.at += left
                silence.pointee = ObjCBool(left == 0)
                return noErr
            }
        }
    }
}

/// One filter (RBJ's cookbook, as the Web Audio API's BiquadFilterNode).
private struct Biquad {
    var b0: Float, b1: Float, b2: Float, a1: Float, a2: Float
    private var x1: Float = 0, x2: Float = 0, y1: Float = 0, y2: Float = 0

    private init(_ b: (Float, Float, Float), _ a: (Float, Float, Float)) {
        b0 = b.0 / a.0; b1 = b.1 / a.0; b2 = b.2 / a.0; a1 = a.1 / a.0; a2 = a.2 / a.0
    }
    static func low(_ f: Float, rate: Float) -> Biquad {
        let w = 2 * Float.pi * f / rate, c = cos(w), alpha = sin(w) / (2 * pow(10, 1 / 20))
        return Biquad(((1 - c) / 2, 1 - c, (1 - c) / 2), (1 + alpha, -2 * c, 1 - alpha))
    }
    static func peak(_ f: Float, q: Float, gain: Float, rate: Float) -> Biquad {
        let w = 2 * Float.pi * f / rate, c = cos(w), alpha = sin(w) / (2 * q), A = pow(10, gain / 40)
        return Biquad((1 + alpha * A, -2 * c, 1 - alpha * A), (1 + alpha / A, -2 * c, 1 - alpha / A))
    }
    mutating func run(_ x: Float) -> Float {
        let y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2 = x1; x1 = x; y2 = y1; y1 = y
        return y
    }
}
