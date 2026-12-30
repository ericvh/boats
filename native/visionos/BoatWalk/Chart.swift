import RealityKit
import UIKit
import simd

/// What a plotter's chart shows round her (sim.js chart(), and the race's marks): asked of the physics now and then, not every frame.
struct ChartView {
    var at: SIMD2<Float> = .zero               // the middle of `land`: world x (east) and z (south)
    var half: Float = 1500                     // metres from the middle to each edge of it
    var n = 0                                  // `land` is n rows of n; 0 on the open sea, where there is no ground to chart
    var land: [Float] = []                     // the ground's height over the water now, metres; the first row is the furthest north
    var marks: [SIMD2<Float>] = []             // the race's marks
    var pin: SIMD2<Float>?                     // the other end of its line from the signal boat
    var committee: SIMD2<Float>?               // the signal boat
    var boats: [SIMD2<Float>] = []             // the other boats

    /// Metres of water at a spot, or nil where the chart does not reach.
    func depth(_ p: SIMD2<Float>) -> Float? {
        guard n > 1, land.count == n * n else { return nil }
        let f = (p - at) / half * 0.5 + 0.5, i = Int((f.x * Float(n - 1)).rounded()), j = Int((f.y * Float(n - 1)).rounded())
        guard i >= 0, j >= 0, i < n, j < n else { return nil }
        return -land[j * n + i]
    }
}

extension Physics {
    /// The chart round (x, z): the ground from the physics, and whatever of a race is laid. others: where the other boats are.
    func chartView(round x: Float, _ z: Float, others: [SIMD3<Float>]) -> ChartView {
        var c = ChartView()
        c.at = [x, z]
        c.boats = others.map { [$0.x, $0.z] }
        let n = 49
        if let land = (sim?.invokeMethod("chart", withArguments: [x, z, c.half, n])?.toArray() as? [NSNumber])?.map(\.floatValue), land.count == n * n {
            c.n = n
            c.land = land
        }
        if let race = raceView() {
            c.marks = race.buoys.prefix(3).filter(\.shown).map { [$0.at.x, $0.at.z] }
            if let pin = race.buoys.last, race.buoys.count == 4, pin.shown { c.pin = [pin.at.x, pin.at.z] }
            c.committee = [race.boat.x, race.boat.z]
        }
        return c
    }
}

/// The chart page of a plotter: north up, her own place in the middle, the land and the shallows round her, where she has been,
/// the race's marks and the other boats; under it her speed and course over the ground and the depth. A plain chart: the web
/// page's plotter (sail/screens.js) has soundings, the race plan and a range you can change besides.
@MainActor
enum Plot {
    /// Metres from the middle of the page to the nearer edge.
    static let reach: CGFloat = 600
    private static let deep = UIColor(red: 0.04, green: 0.09, blue: 0.15, alpha: 1)
    private static let mark = UIColor(red: 1, green: 0.55, blue: 0.1, alpha: 1)

    static func draw(_ v: SailState, _ c: ChartView, _ track: [SIMD2<Float>], in b: CGRect) {
        guard let g = UIGraphicsGetCurrentContext() else { return }
        let here = SIMD2<Float>(v.origin.x, v.origin.z), mid = CGPoint(x: b.midX, y: b.midY), k = min(b.width, b.height) / 2 / reach
        let at = { (p: SIMD2<Float>) -> CGPoint in CGPoint(x: mid.x + CGFloat(p.x - here.x) * k, y: mid.y + CGFloat(p.y - here.y) * k) }      // south is down the page
        g.saveGState()
        g.clip(to: b)
        deep.setFill()
        g.fill(b)
        if let picture = image(c) {
            // each of its squares is centred on its own point, so the picture reaches half a square beyond the outermost
            let edge = CGFloat(c.half) * (1 + 1 / CGFloat(c.n - 1)), corner = at(c.at)
            g.interpolationQuality = .high
            UIImage(cgImage: picture).draw(in: CGRect(x: corner.x - edge * k, y: corner.y - edge * k, width: 2 * edge * k, height: 2 * edge * k))
        }
        let w = max(1.5, b.width * 0.004)
        // rings every 200 m
        UIColor(white: 1, alpha: 0.13).setStroke()
        for r in stride(from: 200, through: 1000, by: 200) {
            let ring = UIBezierPath(arcCenter: mid, radius: CGFloat(r) * k, startAngle: 0, endAngle: 2 * .pi, clockwise: true)
            ring.lineWidth = w * 0.6
            ring.stroke()
        }
        if track.count > 1 {
            let path = UIBezierPath()
            path.move(to: at(track[0]))
            for p in track.dropFirst() { path.addLine(to: at(p)) }
            path.addLine(to: mid)
            path.lineWidth = w
            UIColor(white: 1, alpha: 0.45).setStroke()
            path.stroke()
        }
        if let boat = c.committee, let pin = c.pin {                    // the line, from the signal boat to the pin
            let line = UIBezierPath()
            line.move(to: at(boat)); line.addLine(to: at(pin))
            line.lineWidth = w
            mark.withAlphaComponent(0.6).setStroke()
            line.stroke()
        }
        for (i, m) in c.marks.enumerated() { dot(at(m), b.width * 0.016, mark, "\(i + 1)") }
        if let pin = c.pin { dot(at(pin), b.width * 0.012, mark, "") }
        if let boat = c.committee { dot(at(boat), b.width * 0.016, Reading.ink, "") }
        for o in c.boats { dot(at(o), b.width * 0.011, Reading.tw, "") }
        // her own boat: an arrowhead the way she heads, and a line ahead of her
        let h = CGFloat(v.heading) * .pi / 180, s = b.width * 0.03
        let ahead = CGPoint(x: sin(h), y: -cos(h)), side = CGPoint(x: cos(h), y: sin(h))
        let course = UIBezierPath()
        course.move(to: mid); course.addLine(to: CGPoint(x: mid.x + ahead.x * s * 5, y: mid.y + ahead.y * s * 5))
        course.lineWidth = w * 0.8
        Reading.accent.withAlphaComponent(0.6).setStroke()
        course.stroke()
        let hull = UIBezierPath()
        hull.move(to: CGPoint(x: mid.x + ahead.x * s, y: mid.y + ahead.y * s))
        hull.addLine(to: CGPoint(x: mid.x - ahead.x * s * 0.7 + side.x * s * 0.55, y: mid.y - ahead.y * s * 0.7 + side.y * s * 0.55))
        hull.addLine(to: CGPoint(x: mid.x - ahead.x * s * 0.35, y: mid.y - ahead.y * s * 0.35))
        hull.addLine(to: CGPoint(x: mid.x - ahead.x * s * 0.7 - side.x * s * 0.55, y: mid.y - ahead.y * s * 0.7 - side.y * s * 0.55))
        hull.close()
        Reading.accent.setFill()
        hull.fill()
        // where the wind blows from, at the edge: an arrowhead pointing in
        let bearing = CGFloat(v.heading + v.twa) * .pi / 180, edge = min(b.width, b.height) * 0.44
        let tip = CGPoint(x: mid.x + sin(bearing) * edge, y: mid.y - cos(bearing) * edge)
        let out = CGPoint(x: sin(bearing), y: -cos(bearing)), across = CGPoint(x: cos(bearing), y: sin(bearing))
        let wind = UIBezierPath()
        wind.move(to: CGPoint(x: tip.x - out.x * s, y: tip.y - out.y * s))
        wind.addLine(to: CGPoint(x: tip.x + across.x * s * 0.45, y: tip.y + across.y * s * 0.45))
        wind.addLine(to: CGPoint(x: tip.x - across.x * s * 0.45, y: tip.y - across.y * s * 0.45))
        wind.close()
        Reading.tw.setFill()
        wind.fill()
        g.restoreGState()
        // the words: north is up and how far apart the rings are; then her speed and course over the ground, and the water under her
        let small = UIFont.monospacedDigitSystemFont(ofSize: max(11, b.height * 0.045), weight: .semibold)
        ("N up \u{00B7} rings 200 m" as NSString).draw(at: CGPoint(x: b.minX + small.pointSize * 0.5, y: b.minY + small.pointSize * 0.3), withAttributes: [.font: small, .foregroundColor: Reading.dim])
        var words = String(format: "SOG %.1f kn  COG %03.0f\u{00B0}", v.sog, Compass.wrap(v.cog))
        if let d = c.depth(here) { words += d > 0 ? String(format: "  Depth %.1f m", d) : "  Aground" }
        let text = NSAttributedString(string: words, attributes: [.font: small, .foregroundColor: Reading.ink])
        let size = text.size(), strip = CGRect(x: b.minX, y: b.maxY - size.height * 1.5, width: b.width, height: size.height * 1.5)
        deep.withAlphaComponent(0.8).setFill()
        g.fill(strip)
        text.draw(at: CGPoint(x: b.minX + small.pointSize * 0.5, y: strip.midY - size.height / 2))
    }

    private static func dot(_ p: CGPoint, _ r: CGFloat, _ colour: UIColor, _ name: String) {
        colour.setFill()
        UIBezierPath(arcCenter: p, radius: r, startAngle: 0, endAngle: 2 * .pi, clockwise: true).fill()
        if !name.isEmpty {
            (name as NSString).draw(at: CGPoint(x: p.x + r * 1.3, y: p.y - r * 1.6), withAttributes: [.font: UIFont.systemFont(ofSize: r * 2.6, weight: .bold), .foregroundColor: colour])
        }
    }

    /// The ground as a picture, a square to each point of it: the land, and the water paler as it shoals.
    private static func image(_ c: ChartView) -> CGImage? {
        guard c.n > 1, c.land.count == c.n * c.n else { return nil }
        var px = [UInt8]()
        px.reserveCapacity(c.land.count * 4)
        for h in c.land {
            let rgb: (UInt8, UInt8, UInt8) = h > 0 ? (143, 128, 77) : h > -2 ? (56, 132, 150) : h > -5 ? (34, 92, 120) : h > -10 ? (20, 56, 82) : (10, 23, 38)
            px += [rgb.0, rgb.1, rgb.2, 255]
        }
        guard let from = CGDataProvider(data: Data(px) as CFData), let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        return CGImage(width: c.n, height: c.n, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: c.n * 4, space: space,
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue), provider: from, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
    }
}
