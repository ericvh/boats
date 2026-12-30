import RealityKit
import UIKit

/// The boat's own instrument screens, switched on, as sail/screens.js switches them on: where they are comes from her model
/// (K.screen), and each shows its own page. A number display shows one reading, large; pinch it for the next. A wind
/// screen shows the wind dial, and the readings under it if there's room. A chart plotter shows the chart (Chart.swift);
/// pinch a big screen for its next page: wind, data, chart.
/// A compass is no screen but a card that stays pointing north while she turns round it.
/// Colours and readings are sail/hud.js's and sail/screens.js's.
@MainActor
final class Instruments {
    let group = Entity()
    private var screens: [Screen] = []
    private var cards: [Entity] = []
    private var next = 0, age: Float = 0
    /// What the chart pages show round her, brought up to date now and then by whoever has the physics (AboardView).
    var chart = ChartView()
    private var track: [SIMD2<Float>] = []                // where she has been, world x and z
    /// Some screen shows the chart, so it is worth keeping up to date.
    var chartShown: Bool { screens.contains { $0.kind != "num" && $0.page == "chart" } }

    init(_ list: [ScreenInfo]) {
        group.name = "instruments"
        var count = 0
        for (i, q) in list.enumerated() where q.pts.count == 4 && q.face.count == 3 {
            let v = q.pts.map { SIMD3<Float>($0[0], $0[1], -$0[2]) }
            var n = simd_normalize(simd_cross(v[1] - v[0], v[2] - v[0]))
            if simd_dot(n, SIMD3(q.face[0], q.face[1], q.face[2])) < 0 { n = -n }
            // upright for whoever stands in front of it
            let right = simd_normalize(simd_cross([0, 1, 0], n)), up = simd_cross(n, right), mid = v.reduce(.zero, +) / 4
            let w = 2 * v.map { abs(simd_dot($0 - mid, right)) }.max()!, h = 2 * v.map { abs(simd_dot($0 - mid, up)) }.max()!
            guard w > 0.01, h > 0.01 else { continue }
            if q.kind == "compass" {
                let at = Transform(matrix: simd_float4x4(columns: (SIMD4(right, 0), SIMD4(up, 0), SIMD4(n, 0), SIMD4(mid + n * 0.004, 1))))
                addCompass(at, radius: min(w, h) / 2)
                continue
            }
            let num = q.kind == "num"
            let px = Int(min(1024, max(num ? 220 : 480, w * 2400))), size = CGSize(width: px, height: max(40, Int(Float(px) * h / w)))
            let read = num ? (q.read.flatMap { Reading.order.firstIndex(of: $0) } ?? count % Reading.order.count) : 0
            if num { count += 1 }
            let s = Screen(kind: q.kind, size: size, read: read)
            guard let tex = try? TextureResource(image: s.draw(SailState()), options: .init(semantic: .color)) else { continue }
            var m = UnlitMaterial(texture: tex)
            m.color.tint = .white
            let e = ModelEntity(mesh: .generatePlane(width: w, height: h), materials: [m])
            e.name = "screen-\(i)"
            e.transform = Transform(matrix: simd_float4x4(columns: (SIMD4(right, 0), SIMD4(up, 0), SIMD4(n, 0), SIMD4(mid + n * 0.004, 1))))
            e.components.set(CollisionComponent(shapes: [.generateBox(width: w, height: h, depth: 0.01)]))
            e.components.set(InputTargetComponent())
            s.entity = e; s.texture = tex
            group.addChild(e)
            screens.append(s)
        }
    }

    /// A compass: its card, and the lubber line at the card's forward edge, where the heading is read.
    private func addCompass(_ at: Transform, radius r: Float) {
        guard let image = CompassCard.image(), let tex = try? TextureResource(image: image, options: .init(semantic: .color)) else { return }
        var m = PhysicallyBasedMaterial()
        m.baseColor = .init(tint: .white, texture: .init(tex))
        m.roughness = 0.5
        m.metallic = 0.0
        let card = ModelEntity(mesh: .generatePlane(width: 2 * r, height: 2 * r, cornerRadius: r), materials: [m])
        card.name = "compass-card"
        let line = ModelEntity(mesh: .generatePlane(width: r * 0.07, height: r * 0.2), materials: [Paint.plain(1, 0.69, 0.231, rough: 0.5)])
        line.position = [0, r * 0.89, 0.001]
        let compass = Entity()
        compass.name = "compass"
        compass.transform = at
        compass.addChild(card)
        compass.addChild(line)
        group.addChild(compass)
        cards.append(card)
    }

    /// Turn the compasses, and redraw one screen at a time, each about twice a second (the wind screens four times).
    func update(_ state: SailState, dt: Float) {
        let north = simd_quatf(angle: Float(state.heading) * .pi / 180, axis: [0, 0, 1])      // the heading comes round to the lubber line
        for card in cards { card.orientation = north }
        guard !screens.isEmpty else { return }
        let here = SIMD2<Float>(state.origin.x, state.origin.z)
        if let last = track.last {
            let far = simd_distance(last, here)
            if far > 400 { track = [here] } else if far > 12 { track.append(here); if track.count > 500 { track.removeFirst(100) } }      // put somewhere else: begin again
        } else { track = [here] }
        age += dt
        let each = 0.4 / Float(screens.count)
        while age > each {
            age -= each
            let s = screens[next % screens.count]
            next += 1
            if let tex = s.texture { try? tex.replace(withImage: s.draw(state, chart: chart, track: track), options: .init(semantic: .color)) }
        }
    }

    /// Every plotter on to its next page together, wind, data, chart: a controller's button (Pads.swift).
    func turnPages() {
        for s in screens where s.kind != "num" { s.page = s.page == "wind" ? "data" : s.page == "data" ? "chart" : "wind" }
        age = 1
    }

    /// A pinch on a screen: true if it was one of hers.
    func tap(_ entity: Entity) -> Bool {
        guard let s = screens.first(where: { $0.entity === entity }) else { return false }
        if s.kind == "num" { s.read = (s.read + 1) % Reading.order.count } else { s.page = s.page == "wind" ? "data" : s.page == "data" ? "chart" : "wind" }
        age = 1
        next = screens.firstIndex { $0 === s } ?? next
        return true
    }
}

/// The compass card seen from above, north up, as sail/screens.js draws it.
@MainActor
private enum CompassCard {
    static func image() -> CGImage? {
        let n: CGFloat = 512, R = n / 2, ink = UIColor(red: 0.663, green: 0.89, blue: 0.733, alpha: 1)      // #a9e3bb
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: CGSize(width: n, height: n), format: format).image { ctx in
            let g = ctx.cgContext
            UIColor(red: 0.051, green: 0.082, blue: 0.071, alpha: 1).setFill()                              // #0d1512
            g.fill(CGRect(x: 0, y: 0, width: n, height: n))
            g.translateBy(x: R, y: R)
            for a in stride(from: 0, to: 360, by: 5) {
                let big = a % 30 == 0, inner: CGFloat = big ? 0.8 : a % 10 == 0 ? 0.85 : 0.89
                g.saveGState()
                g.rotate(by: CGFloat(a) * .pi / 180)
                g.setStrokeColor(ink.cgColor)
                g.setLineWidth(big ? 8 : 4)
                g.move(to: CGPoint(x: 0, y: -R * 0.95))
                g.addLine(to: CGPoint(x: 0, y: -R * inner))
                g.strokePath()
                if big {
                    let point = a % 90 == 0, colour = a == 0 ? UIColor(red: 1, green: 0.416, blue: 0.353, alpha: 1) : ink
                    let text = NSAttributedString(string: point ? ["N", "E", "S", "W"][a / 90] : "\(a / 10)", attributes: [
                        .font: UIFont.systemFont(ofSize: R * (point ? 0.34 : 0.2), weight: .bold), .foregroundColor: colour])
                    let size = text.size()
                    text.draw(at: CGPoint(x: -size.width / 2, y: -R * (point ? 0.6 : 0.67) - size.height / 2))
                }
                g.restoreGState()
            }
        }.cgImage
    }
}

/// The readings, as sail/screens.js's READ: name, value, unit, colour.
enum Reading {
    static let order = ["bsp", "aws", "awa", "tws", "twa", "hdg", "vmg", "heel"]
    static let ink = UIColor(red: 0.957, green: 0.965, blue: 0.969, alpha: 1), dim = ink.withAlphaComponent(0.62)
    static let accent = UIColor(red: 0.22, green: 0.839, blue: 0.769, alpha: 1)       // #38d6c4
    static let aw = UIColor(red: 1, green: 0.69, blue: 0.231, alpha: 1)               // #ffb03b
    static let tw = UIColor(red: 0.384, green: 0.784, blue: 1, alpha: 1)              // #62c8ff
    static let bg = UIColor(red: 0.047, green: 0.071, blue: 0.094, alpha: 1)          // #0c1218

    static func of(_ key: String, _ v: SailState) -> (String, String, String, UIColor) {
        let side = { (a: Double) in a < 0 ? "P" : "S" }
        switch key {
        case "bsp": return ("Speed", String(format: "%.1f", v.bsp), "kn", accent)
        case "aws": return ("App. wind", String(format: "%.0f", v.aws), "kn", aw)
        case "awa": return ("App. angle", String(format: "%.0f°", abs(v.awa)), side(v.awa), aw)
        case "tws": return ("True wind", String(format: "%.0f", v.tws), "kn", tw)
        case "twa": return ("True angle", String(format: "%.0f°", abs(v.twa)), side(v.twa), tw)
        case "hdg": return ("Heading", String(format: "%03.0f°", (v.heading.truncatingRemainder(dividingBy: 360) + 360).truncatingRemainder(dividingBy: 360)), "", ink)
        case "vmg": return ("VMG wind", String(format: "%.1f", v.bsp * cos(v.twa * .pi / 180)), "kn", ink)
        default: return ("Heel", String(format: "%.0f°", abs(v.heel)), abs(v.heel) < 0.5 ? "" : side(v.heel), ink)
        }
    }
}

/// One screen's page, drawn as sail/screens.js draws it.
@MainActor
private final class Screen {
    let kind: String, size: CGSize
    var read: Int, page: String
    var entity: Entity?
    var texture: TextureResource?

    init(kind: String, size: CGSize, read: Int) {
        self.kind = kind; self.size = size; self.read = read
        page = kind == "wind" ? "wind" : kind == "chart" ? "chart" : "data"
    }

    func draw(_ v: SailState, chart: ChartView = ChartView(), track: [SIMD2<Float>] = []) -> CGImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        let image = UIGraphicsImageRenderer(size: size, format: format).image { ctx in
            let W = size.width, H = size.height
            Reading.bg.setFill()
            ctx.fill(CGRect(origin: .zero, size: size))
            if kind == "num" {
                Self.cell(Reading.of(Reading.order[read], v), in: CGRect(origin: .zero, size: size))
            } else if page == "wind" {
                let dial = min(W, H * 0.78)
                Self.dial(v, in: CGRect(x: (W - dial) / 2, y: 0, width: dial, height: dial))
                let rest = H - dial
                if rest > H * 0.16 { Self.grid(["bsp", "vmg", "hdg", "heel"], v, in: CGRect(x: 0, y: dial, width: W, height: rest), cols: 4) }
            } else if page == "chart" {
                Plot.draw(v, chart, track, in: CGRect(origin: .zero, size: size))
            } else {
                Self.grid(Reading.order, v, in: CGRect(origin: .zero, size: size), cols: W / H > 1.5 ? 4 : 2)
            }
        }
        return image.cgImage!
    }

    /// A reading: its name small at the top, the value as large as fits, the unit after it.
    static func cell(_ r: (String, String, String, UIColor), in b: CGRect) {
        let p = min(b.width, b.height) * 0.09, big = min(b.height * 0.6, b.width * 0.42), small = max(9, big * 0.36)
        (r.0 as NSString).draw(at: CGPoint(x: b.minX + p, y: b.minY + p * 0.6),
                               withAttributes: [.font: UIFont.systemFont(ofSize: small, weight: .medium), .foregroundColor: Reading.dim])
        var font = UIFont.systemFont(ofSize: big, weight: .bold)
        let room = b.width - 2 * p - (r.2.isEmpty ? 0 : small * CGFloat(r.2.count) * 0.75)
        let width = (r.1 as NSString).size(withAttributes: [.font: font]).width
        if width > room { font = .systemFont(ofSize: big * room / width, weight: .bold) }
        let value = NSAttributedString(string: r.1, attributes: [.font: font, .foregroundColor: r.3])
        let at = CGPoint(x: b.minX + p, y: b.maxY - p * 1.2 - font.lineHeight)
        value.draw(at: at)
        if !r.2.isEmpty {
            let unit = UIFont.systemFont(ofSize: small, weight: .semibold)
            (r.2 as NSString).draw(at: CGPoint(x: at.x + value.size().width + small * 0.2, y: at.y + font.ascender - unit.ascender),
                                   withAttributes: [.font: unit, .foregroundColor: r.3])
        }
    }

    static func grid(_ keys: [String], _ v: SailState, in b: CGRect, cols: CGFloat) {
        let n = max(1, Int(cols)), rows = Int(ceil(Double(keys.count) / Double(n))), cw = b.width / CGFloat(n), ch = b.height / CGFloat(rows)
        UIColor(white: 1, alpha: 0.14).setStroke()
        for (i, k) in keys.enumerated() {
            let r = CGRect(x: b.minX + CGFloat(i % n) * cw, y: b.minY + CGFloat(i / n) * ch, width: cw, height: ch)
            cell(Reading.of(k, v), in: r)
            let path = UIBezierPath(rect: r)
            path.lineWidth = 2
            path.stroke()
        }
    }

    /// The wind dial: the boat from above, the apparent wind's arrow (amber) and the true wind's (blue) round it,
    /// red and green sectors either side of the bow, and the boat speed in the middle.
    static func dial(_ v: SailState, in b: CGRect) {
        let c = CGPoint(x: b.midX, y: b.midY), r = b.width * 0.42
        let ring = UIBezierPath(arcCenter: c, radius: r, startAngle: 0, endAngle: 2 * .pi, clockwise: true)
        ring.lineWidth = b.width * 0.012
        UIColor(white: 1, alpha: 0.25).setStroke()
        ring.stroke()
        for (side, colour) in [(-1.0, UIColor(red: 0.898, green: 0.282, blue: 0.239, alpha: 1)), (1.0, UIColor(red: 0.184, green: 0.714, blue: 0.416, alpha: 1))] {
            let a0 = -CGFloat.pi / 2, a1 = a0 + CGFloat(side) * CGFloat.pi / 3
            let arc = UIBezierPath(arcCenter: c, radius: r, startAngle: min(a0, a1) + 0.15, endAngle: max(a0, a1), clockwise: true)
            arc.lineWidth = b.width * 0.03
            colour.setStroke()
            arc.stroke()
        }
        for k in 0..<36 {     // ticks every 10°
            let a = CGFloat(k) * .pi / 18, l: CGFloat = k % 3 == 0 ? 0.08 : 0.04
            let t = UIBezierPath()
            t.move(to: CGPoint(x: c.x + sin(a) * r, y: c.y - cos(a) * r))
            t.addLine(to: CGPoint(x: c.x + sin(a) * r * (1 - l), y: c.y - cos(a) * r * (1 - l)))
            t.lineWidth = b.width * 0.006
            UIColor(white: 1, alpha: 0.5).setStroke()
            t.stroke()
        }
        // the boat, from above, bow up
        let hull = UIBezierPath()
        hull.move(to: CGPoint(x: c.x, y: c.y - r * 0.42))
        hull.addQuadCurve(to: CGPoint(x: c.x + r * 0.13, y: c.y + r * 0.3), controlPoint: CGPoint(x: c.x + r * 0.16, y: c.y - r * 0.1))
        hull.addLine(to: CGPoint(x: c.x - r * 0.13, y: c.y + r * 0.3))
        hull.addQuadCurve(to: CGPoint(x: c.x, y: c.y - r * 0.42), controlPoint: CGPoint(x: c.x - r * 0.16, y: c.y - r * 0.1))
        UIColor(white: 1, alpha: 0.12).setFill()
        hull.fill()
        // the arrows, pointing in from where each wind comes
        for (angle, colour, len) in [(v.twa, Reading.tw, 0.3), (v.awa, Reading.aw, 0.38)] {
            let a = CGFloat(angle) * .pi / 180, tip = CGPoint(x: c.x + sin(a) * r * 0.62, y: c.y - cos(a) * r * 0.62)
            let tail = CGPoint(x: c.x + sin(a) * r * (0.62 + CGFloat(len)), y: c.y - cos(a) * r * (0.62 + CGFloat(len)))
            let shaft = UIBezierPath()
            shaft.move(to: tail); shaft.addLine(to: tip)
            shaft.lineWidth = b.width * 0.025
            shaft.lineCapStyle = .round
            colour.setStroke()
            shaft.stroke()
            let head = UIBezierPath(), side = CGPoint(x: cos(a), y: sin(a)), back = CGPoint(x: sin(a), y: -cos(a)), s = r * 0.08
            head.move(to: tip)
            head.addLine(to: CGPoint(x: tip.x + back.x * s * 1.6 + side.x * s, y: tip.y + back.y * s * 1.6 + side.y * s))
            head.addLine(to: CGPoint(x: tip.x + back.x * s * 1.6 - side.x * s, y: tip.y + back.y * s * 1.6 - side.y * s))
            head.close()
            colour.setFill()
            head.fill()
        }
        let speed = NSAttributedString(string: String(format: "%.1f", v.bsp), attributes: [.font: UIFont.systemFont(ofSize: r * 0.3, weight: .bold), .foregroundColor: Reading.accent])
        speed.draw(at: CGPoint(x: c.x - speed.size().width / 2, y: c.y - speed.size().height / 2))
        for (text, colour, dy) in [(String(format: "AW %.0f kn", v.aws), Reading.aw, 0.5), (String(format: "TW %.0f kn", v.tws), Reading.tw, 0.66)] {
            let t = NSAttributedString(string: text, attributes: [.font: UIFont.systemFont(ofSize: r * 0.12, weight: .semibold), .foregroundColor: colour])
            t.draw(at: CGPoint(x: c.x - t.size().width / 2, y: c.y + r * CGFloat(dy) - t.size().height / 2))
        }
    }
}
