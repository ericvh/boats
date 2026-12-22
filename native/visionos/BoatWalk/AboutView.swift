import SwiftUI

/// The two panes of the web page's Model view: her polar diagram, and her figures, as she is loaded.
struct AboutView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        Form {
            if let about = model.about {
                if let polars = about.polars {
                    Section {
                        PolarDiagram(polars: polars)
                    } header: {
                        Text("Polars")
                    } footer: {
                        Text("Boat speed by true wind angle, on flat water under her best headsail.")
                    }
                }
                Section {
                    ForEach(about.figures) { row in
                        LabeledContent {
                            Text(row.value).monospacedDigit()
                        } label: {
                            Text(row.name)
                            if !row.note.isEmpty { Text(row.note) }
                        }
                    }
                } header: {
                    Text("Figures")
                } footer: {
                    Text("What the simulator sails her on.")
                }
            }
        }
        .navigationTitle(model.boat?.name ?? "The boat")
    }
}

/// Half a disc, the wind from the top, and a curve for each wind speed, drawn as src/figures.js draws it: 212 by 300, scaled up.
/// Pinch and slide over it to read her speed at the nearest point.
struct PolarDiagram: View {
    let polars: About.Polars
    @State private var picked: (i: Int, j: Int)?

    private static let size = CGSize(width: 212, height: 300), centre = CGPoint(x: 40, y: 150), radius: Double = 132, zoom: Double = 1.6
    /// One hue, lighter as the wind rises.
    private static let wind: [Color] = [0x2f9088, 0x35a79b, 0x3fbdae, 0x5fcfbf, 0x8cdccf, 0xb9e9e0, 0xeaf8f5].map { (hex: Int) in
        Color(red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255)
    }

    var body: some View {
        VStack(spacing: 12) {
            Canvas { g, _ in draw(&g) }
                .frame(width: Self.size.width * Self.zoom, height: Self.size.height * Self.zoom)
                .contentShape(Rectangle())
                .gesture(DragGesture(minimumDistance: 0).onChanged { pick($0.location) })
                .accessibilityLabel("Polar diagram: boat speed against true wind angle, a curve for each wind speed")
            HStack(spacing: 10) {
                Text("Wind")
                ForEach(Array(polars.tws.enumerated()), id: \.offset) { i, w in
                    HStack(spacing: 4) {
                        Circle().fill(Self.colour(i)).frame(width: 10, height: 10)
                        Text(i == polars.tws.count - 1 ? "\(Int(w)) kn" : "\(Int(w))")
                    }
                }
            }
            .font(.footnote.monospacedDigit())
            Text(reading).font(.callout.monospacedDigit())
        }
        .frame(maxWidth: .infinity)
    }

    private static func colour(_ i: Int) -> Color { wind[min(i, wind.count - 1)] }

    private var reading: String {
        guard let p = picked, p.i < polars.speed.count, p.j < polars.speed[p.i].count else { return "Pinch a curve for her speed there." }
        return String(format: "%.2f kn in %.0f kn of wind at %.0f°, %@", polars.speed[p.i][p.j], polars.tws[p.i], polars.twa[p.j], polars.sail[p.i][p.j].lowercased())
    }

    /// Where a speed at a true wind angle falls on the diagram.
    private func at(_ degrees: Double, _ knots: Double) -> CGPoint {
        let r = Self.radius / polars.rim * knots, a = degrees * .pi / 180
        return CGPoint(x: Self.centre.x + r * sin(a), y: Self.centre.y - r * cos(a))
    }

    private func curve(_ i: Int) -> [CGPoint] { zip(polars.twa, polars.speed[i]).map { at($0, $1) } }

    private func pick(_ p: CGPoint) {
        let x = p.x / Self.zoom, y = p.y / Self.zoom
        var best: (i: Int, j: Int)?, near = 20.0 * 20
        for i in polars.speed.indices {
            for (j, q) in curve(i).enumerated() {
                let d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y)
                if d < near { near = d; best = (i, j) }
            }
        }
        picked = best
    }

    private func draw(_ g: inout GraphicsContext) {
        g.scaleBy(x: Self.zoom, y: Self.zoom)
        let c = Self.centre, R = Self.radius, faint = Color.white.opacity(0.18), firm = Color.white.opacity(0.36)
        func write(_ text: String, _ p: CGPoint, _ anchor: UnitPoint) {
            g.draw(Text(text).font(.system(size: 9)).foregroundStyle(.secondary), at: p, anchor: anchor)
        }
        // the rings, the spokes and the wind's own line
        for v in stride(from: polars.step, through: polars.rim, by: polars.step) {
            let r = R / polars.rim * v, last = v > polars.rim - polars.step / 2
            var arc = Path()
            arc.addArc(center: c, radius: r, startAngle: .degrees(-90), endAngle: .degrees(90), clockwise: false)
            g.stroke(arc, with: .color(last ? firm : faint), lineWidth: 0.8)
            write(last ? "\(Int(v)) kn" : "\(Int(v))", CGPoint(x: c.x - 5, y: c.y - r), .trailing)
        }
        for a in stride(from: 0.0, through: 180, by: 30) {
            if a > 0, a < 180 { g.stroke(Path { $0.move(to: c); $0.addLine(to: at(a, polars.rim)) }, with: .color(faint), lineWidth: 0.8) }
            let r = a * .pi / 180
            write("\(Int(a))°", CGPoint(x: a > 0 && a < 180 ? c.x + (R + 5) * sin(r) : c.x + 4, y: c.y - (R + 9) * cos(r)), .leading)
        }
        g.stroke(Path { $0.move(to: CGPoint(x: c.x, y: c.y - R)); $0.addLine(to: CGPoint(x: c.x, y: c.y + R)) }, with: .color(firm), lineWidth: 0.8)
        // a smooth curve through every point of each wind speed
        for i in polars.speed.indices {
            let q = curve(i), colour = Self.colour(i).opacity(picked == nil || picked!.i == i ? 1 : 0.3)
            guard let first = q.first else { continue }
            var line = Path()
            line.move(to: first)
            for j in 0..<(q.count - 1) {
                let a = q[max(0, j - 1)], b = q[j], d = q[j + 1], e = q[min(q.count - 1, j + 2)]
                line.addCurve(to: d, control1: CGPoint(x: b.x + (d.x - a.x) / 6, y: b.y + (d.y - a.y) / 6),
                              control2: CGPoint(x: d.x - (e.x - b.x) / 6, y: d.y - (e.y - b.y) / 6))
            }
            g.stroke(line, with: .color(colour), style: StrokeStyle(lineWidth: 1.7, lineCap: .round, lineJoin: .round))
            for p in q { g.fill(Path(ellipseIn: CGRect(x: p.x - 1.8, y: p.y - 1.8, width: 3.6, height: 3.6)), with: .color(colour)) }
        }
        if let p = picked, p.i < polars.speed.count, p.j < polars.speed[p.i].count {
            let q = at(polars.twa[p.j], polars.speed[p.i][p.j])
            g.stroke(Path(ellipseIn: CGRect(x: q.x - 4.5, y: q.y - 4.5, width: 9, height: 9)), with: .color(Self.colour(p.i)), lineWidth: 1.5)
        }
    }
}
