// Physics pilot, Swift: the same kernels as ../js/kernel.js.   swiftc -Ounchecked kernel.swift
import Foundation

let TAU = 2 * Double.pi
struct Rng { var s: UInt32; mutating func next() -> Double { s = s &* 1664525 &+ 1013904223; return Double(s) / 4294967296 } }
struct Sea { var n: Int; var a, cx, cz, w, p: [Double] }
func makeSea(_ n: Int, _ seed: UInt32) -> Sea {
    var r = Rng(s: seed), sea = Sea(n: n, a: .init(repeating: 0, count: n), cx: .init(repeating: 0, count: n), cz: .init(repeating: 0, count: n), w: .init(repeating: 0, count: n), p: .init(repeating: 0, count: n))
    for i in 0..<n {
        let th = (r.next() - 0.5) * 2, wv = 0.4 + r.next() * 1.6, k = wv * wv / 9.81
        sea.a[i] = 0.6 / Double(n).squareRoot() * (0.5 + r.next()); sea.cx[i] = cos(th) * k; sea.cz[i] = sin(th) * k; sea.w[i] = wv; sea.p[i] = r.next() * TAU
    }
    return sea
}
var CL = [Double](repeating: 0, count: 37), CD = [Double](repeating: 0, count: 37)
let NC = 12, NS = 8, NP = NC * NS
let A = UnsafeMutablePointer<Double>.allocate(capacity: NP * NP), rhs = UnsafeMutablePointer<Double>.allocate(capacity: NP), G = UnsafeMutablePointer<Double>.allocate(capacity: NP)
let qa = UnsafeMutablePointer<Double>.allocate(capacity: NP * 3), qb = UnsafeMutablePointer<Double>.allocate(capacity: NP * 3)
let cp = UnsafeMutablePointer<Double>.allocate(capacity: NP * 3), nrm = UnsafeMutablePointer<Double>.allocate(capacity: NP * 3)

@inline(__always) func seg(_ px: Double, _ py: Double, _ pz: Double, _ ax: Double, _ ay: Double, _ az: Double, _ bx: Double, _ by: Double, _ bz: Double, _ o: inout (Double, Double, Double)) {
    let r1x = px - ax, r1y = py - ay, r1z = pz - az, r2x = px - bx, r2y = py - by, r2z = pz - bz
    let cx = r1y * r2z - r1z * r2y, cy = r1z * r2x - r1x * r2z, cz = r1x * r2y - r1y * r2x, c2 = cx * cx + cy * cy + cz * cz
    let r1 = (r1x * r1x + r1y * r1y + r1z * r1z).squareRoot(), r2 = (r2x * r2x + r2y * r2y + r2z * r2z).squareRoot()
    if c2 < 1e-10 || r1 < 1e-6 || r2 < 1e-6 { return }
    let r0x = bx - ax, r0y = by - ay, r0z = bz - az
    let k = ((r0x * r1x + r0y * r1y + r0z * r1z) / r1 - (r0x * r2x + r0y * r2y + r0z * r2z) / r2) / (4 * Double.pi * c2)
    o.0 += k * cx; o.1 += k * cy; o.2 += k * cz
}
func vlm(_ aws: Double, _ t: Double) -> Double {
    let c = 3.0, H = 10.0, camb = 0.1 * c * (1 + 0.05 * sin(t)), alpha = 0.2, vx = aws * cos(alpha), vz = aws * sin(alpha)
    func zAt(_ x: Double) -> Double { camb * sin(Double.pi * x / c) }
    func dz(_ x: Double) -> Double { camb * Double.pi / c * cos(Double.pi * x / c) }
    for s in 0..<NS { for q in 0..<NC {
        let i = s * NC + q, x0 = Double(q) * c / Double(NC), h = c / Double(NC), y0 = Double(s) * H / Double(NS), y1 = Double(s + 1) * H / Double(NS), xq = x0 + 0.25 * h, xc = x0 + 0.75 * h
        qa[i * 3] = xq; qa[i * 3 + 1] = y0; qa[i * 3 + 2] = zAt(xq); qb[i * 3] = xq; qb[i * 3 + 1] = y1; qb[i * 3 + 2] = zAt(xq)
        cp[i * 3] = xc; cp[i * 3 + 1] = (y0 + y1) / 2; cp[i * 3 + 2] = zAt(xc)
        let nx = -dz(xc), l = (nx * nx + 1).squareRoot(); nrm[i * 3] = nx / l; nrm[i * 3 + 1] = 0; nrm[i * 3 + 2] = 1 / l
    } }
    let far = 1000.0
    for j in 0..<NP {
        let px = cp[j * 3], py = cp[j * 3 + 1], pz = cp[j * 3 + 2]
        for i in 0..<NP {
            let ax = qa[i * 3], ay = qa[i * 3 + 1], az = qa[i * 3 + 2], bx = qb[i * 3], by = qb[i * 3 + 1], bz = qb[i * 3 + 2]
            var o = (0.0, 0.0, 0.0)
            seg(px, py, pz, ax + far, ay, az, ax, ay, az, &o); seg(px, py, pz, ax, ay, az, bx, by, bz, &o); seg(px, py, pz, bx, by, bz, bx + far, by, bz, &o)
            A[j * NP + i] = o.0 * nrm[j * 3] + o.1 * nrm[j * 3 + 1] + o.2 * nrm[j * 3 + 2]
        }
        rhs[j] = -(vx * nrm[j * 3] + vz * nrm[j * 3 + 2])
    }
    for k in 0..<NP {
        var m = k; for i in (k + 1)..<max(k + 1, NP) where abs(A[i * NP + k]) > abs(A[m * NP + k]) { m = i }
        if m != k { for j in 0..<NP { let tt = A[k * NP + j]; A[k * NP + j] = A[m * NP + j]; A[m * NP + j] = tt }; let tt = rhs[k]; rhs[k] = rhs[m]; rhs[m] = tt }
        let d = A[k * NP + k]
        for i in (k + 1)..<max(k + 1, NP) { let f = A[i * NP + k] / d; if f == 0 { continue }; for j in k..<NP { A[i * NP + j] -= f * A[k * NP + j] }; rhs[i] -= f * rhs[k] }
    }
    for k in stride(from: NP - 1, through: 0, by: -1) { var s = rhs[k]; for j in (k + 1)..<max(k + 1, NP) { s -= A[k * NP + j] * G[j] }; G[k] = s / A[k * NP + k] }
    var lift = 0.0; for i in 0..<NP { lift += 1.2 * aws * G[i] * (H / Double(NS)) }
    return lift
}
func step(_ b: UnsafeMutablePointer<Double>, _ sea: Sea, _ M: Int, _ t: Double, _ dt: Double, _ sail: Bool) {
    let ch = cos(b[2]), sh = sin(b[2]), L = 8.0
    var F = 0.0, Mp = 0.0, Mr = 0.0
    sea.a.withUnsafeBufferPointer { a in sea.cx.withUnsafeBufferPointer { cx in sea.cz.withUnsafeBufferPointer { cz in sea.w.withUnsafeBufferPointer { w in sea.p.withUnsafeBufferPointer { p in
        for j in 0..<M {
            let lx = (Double(j) / Double(M - 1) - 0.5) * L, lz = j % 2 == 1 ? 1.2 : -1.2, wx = b[0] + lx * ch - lz * sh, wz = b[1] + lx * sh + lz * ch
            var eta = 0.0; for i in 0..<sea.n { eta += a[i] * cos(cx[i] * wx + cz[i] * wz - w[i] * t + p[i]) }
            let d = eta - b[6] - lx * b[7] - lz * b[8]; F += d; Mp += d * lx; Mr += d * lz
        }
    } } } } }
    F /= Double(M); Mp /= Double(M); Mr /= Double(M)
    let twa = 0.8 - b[2] * 0.1, awx = 7 * cos(twa) + b[3], awy = 7 * sin(twa), aws = hypot(awx, awy), awa = atan2(awy, awx)
    let fi = min(abs(awa) / Double.pi * 36, 35.999), i0 = Int(fi.rounded(.down)), f = fi - Double(i0)
    let cl = CL[i0] + (CL[i0 + 1] - CL[i0]) * f, cd = CD[i0] + (CD[i0 + 1] - CD[i0]) * f, q = 0.5 * 1.2 * aws * aws * 30
    var lift = q * cl; if sail { lift = 0.5 * lift + 0.5 * vlm(aws, t) }
    let drag = q * cd, drive = lift * sin(awa) - drag * cos(awa), side = lift * cos(awa) + drag * sin(awa)
    let u = b[3], du = (drive - 20 * u * u - 0.4 * u * u * u * u) / 2000, dv = (side * 0.2 - 400 * b[4]) / 2000, dr = (-b[5] * 300 + side * 0.001) / 8000
    let ddh = 9.81 * F * 3 - 2 * b[9], ddp = Mp * 0.5 - 1.5 * b[10] - 4 * b[7], ddr = Mr * 0.8 - b[11] - 3 * b[8] + side * 1e-5
    b[3] += du * dt; b[4] += dv * dt; b[5] += dr * dt; b[9] += ddh * dt; b[10] += ddp * dt; b[11] += ddr * dt
    b[2] += b[5] * dt; b[0] += (b[3] * ch - b[4] * sh) * dt; b[1] += (b[3] * sh + b[4] * ch) * dt
    b[6] += b[9] * dt; b[7] += b[10] * dt; b[8] += b[11] * dt
}
for k in 0...36 { let f = Double(k) / 36; CL[k] = 1.3 * sin(Double.pi * min(f * 1.8, 1)); CD[k] = 0.08 + 1.1 * f * f }
for (mode, frames) in [("base", 600), ("spectral", 60), ("vlm", 60)] { for n in [1, 10, 20] {
    let sea = makeSea(mode == "spectral" ? 1024 : 12, 7), M = mode == "spectral" ? 64 : 8, sail = mode == "vlm"
    let bs = UnsafeMutablePointer<Double>.allocate(capacity: n * 12)
    func run(_ count: Int) {
        bs.initialize(repeating: 0, count: n * 12); for i in 0..<n { bs[i * 12] = Double(i * 30); bs[i * 12 + 2] = 0.3 + Double(i) * 0.01; bs[i * 12 + 3] = 3 }
        var t = 0.0; for _ in 0..<count { for i in 0..<n { step(bs + i * 12, sea, M, t, 1.0 / 60, sail) }; t += 1.0 / 60 }
    }
    run(10); let t0 = DispatchTime.now().uptimeNanoseconds; run(frames)
    let ms = Double(DispatchTime.now().uptimeNanoseconds - t0) / 1e6 / Double(frames)
    var sum = 0.0; for k in 0..<(n * 12) { sum += bs[k] }
    print(String(format: "swift %@ %d %.4f %.12g", mode, n, ms, sum))
} }
