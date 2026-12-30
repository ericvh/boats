// A check of the app's Metal kernels that the app's build cannot make: the app compiles them when it starts, on the headset.
// Here they are compiled by a Mac's own Metal and run on a few made-up animals, and what comes out is compared with the same
// sums done here in Swift. The Vision Pro workflow runs it:
//
//     swiftc -O BoatWalk/LifeKernel.swift tools/kernels/main.swift -o /tmp/kernels && /tmp/kernels
//
// It says what it finds in lines GitHub shows on the pull request (::error, ::notice).
import Foundation
import Metal
import simd

func stop(_ what: String) -> Never { print("::error title=Metal kernels::\(what)"); exit(1) }
guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue() else {
    print("::notice title=Metal kernels::No Metal device on this machine, so the kernels were not compiled.")
    exit(0)
}
let library: MTLLibrary
do { library = try device.makeLibrary(source: LifeKernel.source(near: 128, far: 640, tile: 12), options: nil) } catch { stop("LifeKernel does not compile: \(String(describing: error).prefix(900))") }
guard let function = library.makeFunction(name: "lifeSwim"), let kernel = try? device.makeComputePipelineState(function: function) else { stop("LifeKernel has no lifeSwim") }

// the sea's mesh, as Sea.swift makes it
let around = 192, reach: Float = 560, spacing = 2 * Float.pi / Float(around)
let radii = LifeKernel.rings(around: around, reach: reach)
var disc: [SIMD2<Float>] = [.zero]
for r in radii { for i in 0..<around { disc.append([r * cos(Float(i) * spacing), r * sin(Float(i) * spacing)]) } }
var triangles: [(Int, Int, Int)] = []
for i in 0..<around { triangles.append((0, 1 + (i + 1) % around, 1 + i)) }
for k in 0..<(radii.count - 1) { for i in 0..<around { let a = 1 + k * around + i, b = 1 + k * around + (i + 1) % around; triangles += [(a, b, a + around), (b, b + around, a + around)] } }

func seaAt(_ p: SIMD2<Float>, _ waves: [SIMD4<Float>]) -> Float {
    let gap = max(0.3, simd_length(p) * spacing)
    var h: Float = 0
    for c in waves where c.z >= 0.0001 {
        let f = simd_smoothstep(2.2, 4.5, 6.2832 / simd_length(SIMD2(c.x, c.y)) / gap)
        h += c.z * f * cos(c.x * p.x + c.y * p.y + c.w)
    }
    return h
}
/// The mesh's height over q, found the slow way: every triangle near enough is tried.
func truth(_ q: SIMD2<Float>, _ waves: [SIMD4<Float>]) -> Float? {
    let r = simd_length(q)
    var best: (Float, Float)?
    for (a, b, c) in triangles {
        let A = disc[a], B = disc[b], C = disc[c]
        if abs(simd_length(A) - r) > r * 0.1 + 1 { continue }
        let u = B - A, v = C - A, w = q - A, den = u.x * v.y - v.x * u.y
        let s = (w.x * v.y - v.x * w.y) / den, t = (u.x * w.y - w.x * u.y) / den, least = min(s, t, 1 - s - t)
        if best == nil || least > best!.0 { best = (least, (1 - s - t) * seaAt(A, waves) + s * seaAt(B, waves) + t * seaAt(C, waves)) }
    }
    return best.flatMap { $0.0 > -1e-3 ? $0.1 : nil }
}

// a made-up animal: a row of points along it, and some to the sides, above and below
var rest: [Float] = []
var shape: [SIMD3<Float>] = []
for i in 0..<12 { let f = Float(i) / 11 - 0.5; shape += [[0, 0, f * 2], [0.3, 0.1, f * 2], [-0.3, -0.1, f * 2], [0, 0.4, f * 2]] }
for (i, p) in shape.enumerated() { rest += [p.x, p.y, p.z, 0, 1, 0, 2.5 + Float(i % 5), 2.5 + Float(i / 5)] }
let points = shape.count

func run(_ animals: [[Float]], waves: [SIMD4<Float>], under: Bool, sway: Float, bands: Int, eye: SIMD3<Float> = [0, 2.5, 0]) -> [Float] {
    var frame = LifeKernel.Frame()
    frame.points = UInt32(points); frame.count = UInt32(animals.count); frame.waves = UInt32(waves.count)
    frame.rings = UInt32(radii.count); frame.around = UInt32(around); frame.spacing = spacing
    frame.under = under ? 1 : 0; frame.long = 2; frame.sway = sway; frame.span = 0.3; frame.top = 0.4
    frame.bands = Float(bands); frame.looks = 2; frame.picture = [8, 16, 0, 0]; frame.eye = SIMD4(eye, 0); frame.time = 3
    let flat = animals.flatMap { $0 }, list = waves.isEmpty ? [SIMD4<Float>.zero] : waves, none: [Float] = [4]
    guard MemoryLayout<LifeKernel.Frame>.stride == 256, flat.count == animals.count * 16,
          let a = device.makeBuffer(bytes: rest, length: rest.count * 4), let out = device.makeBuffer(length: points * animals.count * 32, options: .storageModeShared),
          let w = device.makeBuffer(bytes: list, length: list.count * 16), let f = device.makeBuffer(bytes: &frame, length: 256), let h = device.makeBuffer(bytes: none, length: 4),
          let an = device.makeBuffer(bytes: flat, length: flat.count * 4), let rr = device.makeBuffer(bytes: radii, length: radii.count * 4),
          let commands = queue.makeCommandBuffer(), let e = commands.makeComputeCommandEncoder() else { stop("could not set the kernel up (its frame is \(MemoryLayout<LifeKernel.Frame>.stride) bytes)") }
    e.setComputePipelineState(kernel)
    for (i, b) in [a, out, w, f, h, an, rr].enumerated() { e.setBuffer(b, offset: 0, index: i) }
    e.dispatchThreads(MTLSize(width: points * animals.count, height: 1, depth: 1), threadsPerThreadgroup: MTLSize(width: min(kernel.maxTotalThreadsPerThreadgroup, 64), height: 1, depth: 1))
    e.endEncoding(); commands.commit(); commands.waitUntilCompleted()
    if let error = commands.error { stop("the kernel would not run: \(error)") }
    return Array(UnsafeBufferPointer(start: out.contents().bindMemory(to: Float.self, capacity: points * animals.count * 8), count: points * animals.count * 8))
}
/// x, y, z, heading, pitch, roll, size, phase, reach, arch, fold, look, the sea's height there, and three to spare.
func animal(_ x: Float, _ y: Float, _ z: Float, yaw: Float = 0, pitch: Float = 0, roll: Float = 0, size: Float = 1, reach: Float = 0, look: Float = 0, surf: Float = 0) -> [Float] {
    [x, y, z, yaw, pitch, roll, size, 1.3, reach, 0, 0, look, surf, 0, 0, 0]
}

var worst: [String: Float] = [:]
func near(_ what: String, _ a: Float, _ b: Float, within: Float) {
    if !a.isFinite || abs(a - b) > within { stop("\(what): the kernel has \(a), and it should be \(b)") }
    worst[what] = max(worst[what] ?? 0, abs(a - b))
}

// out of the water: each point where three.js would put it (turned about y, then x, then z), and its place in the picture
do {
    let A = animal(12, 1.5, -7, yaw: 0.8, pitch: -0.4, roll: 0.3, size: 1.7, look: 1), o = run([animal(0, 0, 0), A], waves: [], under: false, sway: 0, bands: 1)
    let turn = simd_quatf(angle: 0.8, axis: [0, 1, 0]) * simd_quatf(angle: -0.4, axis: [1, 0, 0]) * simd_quatf(angle: 0.3, axis: [0, 0, 1])
    for (i, p) in shape.enumerated() {
        let want = SIMD3<Float>(12, 1.5, -7) + turn.act(p * 1.7), at = (points + i) * 8
        for k in 0..<3 { near("a point out of the water", o[at + k], want[k], within: 1e-3) }
        near("its normal", o[at + 4], turn.act([0, 1, 0]).y, within: 1e-3)
        near("across its picture", o[at + 6], (2.5 + Float(i % 5)) / 8, within: 1e-4)
        near("down its picture", o[at + 7], 1 - (16 + 2.5 + Float(i / 5)) / 32, within: 1e-4)
    }
}
// under it: laid on the sea's mesh, just above it, whatever the waves; and what is out of the water is put under it
let seas: [[SIMD4<Float>]] = [[], [[0.1, 0.05, 0.8, 1]], [[0.1, 0.05, 0.8, 1], [0.9, -0.4, 0.15, 2], [-0.3, 1.9, 0.06, 4], [2.6, 2.2, 0.03, 5]]]
for waves in seas {
    var animals: [[Float]] = []
    for (x, z) in [(0.2, 0.1), (3, -2), (-9, 14), (40, 31), (-120, 60), (15, -300), (0, 0.55), (8.05, 0.01)] as [(Float, Float)] {
        animals.append(animal(x, seaAt([x, z], waves) - 1.5, z, yaw: x, pitch: 0.2, size: 1.2, reach: 0.1, surf: seaAt([x, z], waves)))
    }
    let o = run(animals, waves: waves, under: true, sway: 1, bands: 24)
    for i in 0..<(points * animals.count) {
        let q = SIMD2<Float>(o[i * 8], o[i * 8 + 2])
        guard let sea = truth(q, waves) else { stop("no triangle of the sea over \(q)") }
        near("a point under the water, on the sea with \(waves.count) waves", o[i * 8 + 1], sea + 0.006 + 0.0006 * simd_length(q), within: 0.003)
        if !(o[i * 8 + 6] >= 0 && o[i * 8 + 6] <= 1 && o[i * 8 + 7] >= 0 && o[i * 8 + 7] <= 1) { stop("a point off its picture: \(o[i * 8 + 6]), \(o[i * 8 + 7])") }
    }
    // high out of the water: nothing of it is left on the surface
    let up = run([animal(5, 4, 5, surf: seaAt([5, 5], waves))], waves: waves, under: true, sway: 0, bands: 24)
    for i in 0..<points { guard let sea = truth([up[i * 8], up[i * 8 + 2]], waves) else { continue }; if !(up[i * 8 + 1] < sea - 1) { stop("a point out of the water is drawn on it") } }
}
// deeper, and further off, is fainter: a later copy of the picture
do {
    let o = run([animal(4, -0.3, 0), animal(4, -6, 0), animal(4, -40, 0), animal(200, -0.3, 0)], waves: [], under: true, sway: 0, bands: 24)
    let band = (0..<4).map { (o[$0 * points * 8 + 6] * 24).rounded(.down) }
    if !(band[0] < band[1] && band[1] < band[2] && band[2] == 23 && band[3] > band[0]) { stop("the copies of the picture by depth: \(band)") }
    worst["bands"] = band[0]
}
print("::notice title=Metal kernels::LifeKernel compiles and runs on \(device.name): \(worst.sorted { $0.key < $1.key }.map { "\($0.key) \($0.value)" }.joined(separator: "; "))")
