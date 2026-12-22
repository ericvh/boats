import RealityKit
import simd
import UIKit

/// What you see of a race, as sail/committee.js draws it: the marks and the pin, the signal boat at anchor with her flags and course
/// board, and two aids no real course has: a beam of light over the next mark and a band along the starting line.
/// Where everything is comes from sim/fleet.js view().
@MainActor
final class Marks {
    let group = Entity()
    private var buoys: [Entity] = []
    private let beam = Entity(), band: ModelEntity
    private var boat: Entity?
    private var flags: [Flag] = []
    private var pinFlag: Flag?
    private var board: [ModelEntity] = []
    private var shown: [String] = []           // what the board says
    private var lit = false

    init() {
        group.name = "marks"
        group.isEnabled = false
        let orange = Paint.plain(1, 0.416, 0.122, rough: 0.6)
        let shape = Self.lathe([[0, -0.5], [0.75, -0.45], [0.95, 0], [0.85, 1.5], [0.6, 2.3], [0, 2.4]])
        // the numbered marks alternate, as sail/coursecard.js markColour(): even red, odd green
        let red = Paint.plain(0.847, 0.125, 0.173, rough: 0.6), green = Paint.plain(0.059, 0.616, 0.31, rough: 0.6)
        for number in 1...3 {
            let b = Entity()
            if let shape { b.addChild(ModelEntity(mesh: shape, materials: [number % 2 == 0 ? red : green])) }
            buoys.append(b)
        }
        // the pin: a smaller buoy with a staff and an orange flag
        let pin = Entity(), staff = ModelEntity(mesh: .generateCylinder(height: 3.4, radius: 0.03), materials: [Paint.plain(0.91, 0.91, 0.894, rough: 0.6)])
        if let shape {
            let can = ModelEntity(mesh: shape, materials: [orange])
            can.scale = [0.62, 0.45, 0.62]
            pin.addChild(can)
        }
        staff.position.y = 2.4
        pin.addChild(staff)
        if let f = Flag("orange") {
            f.entity.position.y = 3.4
            f.entity.scale = .init(repeating: 0.75)
            pin.addChild(f.entity)
            pinFlag = f
        }
        buoys.append(pin)

        let light = ModelEntity(mesh: .generateCylinder(height: 70, radius: 0.9), materials: [Self.glow(1, 0.627, 0.302, 0.28)])
        light.position.y = 37
        beam.addChild(light)
        band = ModelEntity(mesh: .generatePlane(width: 1, height: 1.3), materials: [Self.glow(1, 0.541, 0.227, 0.4)])
        for e in buoys + [beam, band] { group.addChild(e) }
    }

    /// view: nil when there is no race. wind: true wind, knots.
    func update(_ view: RaceView?, face: [String], aids: Bool, wind: Float, eye: SIMD3<Float>, sky: Entity?) {
        group.isEnabled = view != nil
        guard let view else { return }
        if boat == nil { launch() }
        if !lit, let sky { lit = true; Scenery.receiveSky(group, from: sky) }
        if face != shown { shown = face; write(face) }
        for (e, b) in zip(buoys, view.buoys) {
            e.isEnabled = b.shown
            Far.place(e, at: b.at, turned: simd_quatf(angle: b.tilt.x, axis: [1, 0, 0]) * simd_quatf(angle: b.tilt.y, axis: [0, 0, 1]), eye: eye)
        }
        pinFlag?.fly(view.stream, wind: wind)
        if let boat {
            let t = view.turn
            Far.place(boat, at: view.boat, turned: simd_quatf(angle: t.y, axis: [0, 1, 0]) * simd_quatf(angle: t.x, axis: [1, 0, 0]) * simd_quatf(angle: t.z, axis: [0, 0, 1]), eye: eye)
            for (f, up) in zip(flags, view.up) { f.hoist(up); f.fly(view.stream - t.y, wind: wind) }
        }
        beam.isEnabled = aids && view.beam != nil
        if let at = view.beam { Far.place(beam, at: [at.x, 0, at.y], turned: simd_quatf(ix: 0, iy: 0, iz: 0, r: 1), eye: eye) }
        band.isEnabled = aids && view.band != nil
        if let b = view.band {
            Far.place(band, at: [b.at.x, 0.35, b.at.y], turned: simd_quatf(angle: b.turn, axis: [0, 1, 0]), eye: eye)
            band.scale.x *= b.half * 2
        }
    }

    // MARK: the signal boat

    /// committee.js launch(): a plain motor launch, her mast at the origin on the waterline and her bow towards -z. Nobody's design.
    private func launch() {
        let g = Entity()
        let white = Paint.plain(0.933, 0.941, 0.933, rough: 0.45), navy = Paint.plain(0.114, 0.208, 0.341, rough: 0.5), grey = Paint.plain(0.725, 0.741, 0.722, rough: 0.9)
        let glass = Paint.plain(0.094, 0.141, 0.173, rough: 0.15, metal: 0.2), steel = Paint.plain(0.682, 0.706, 0.722, rough: 0.35, metal: 0.7)
        let length: Float = 10.5, h: Float = 3.6 / 2, ahead: Float = 5            // race.js SIGNAL_BOAT
        let st: [SIMD3<Float>] = [[0, 0.88, 1.0], [0.15, 0.97, 1.0], [0.35, 1, 1.03], [0.55, 0.97, 1.12], [0.72, 0.8, 1.28], [0.87, 0.47, 1.48], [0.96, 0.18, 1.62], [1, 0.02, 1.68]]
        let z = { (f: Float) in length - ahead - f * length }
        let strip = { (rows: [[SIMD3<Float>]], mat: PhysicallyBasedMaterial) in
            if let mesh = Self.strip(rows) { g.addChild(ModelEntity(mesh: mesh, materials: [mat])) }
        }
        for s in [Float(-1), 1] {
            let at = { (q: SIMD3<Float>, y: Float, k: Float) -> SIMD3<Float> in [s * h * q.y * k, y, z(q.x)] }
            let along = s > 0 ? st : st.reversed()                               // so that both sides face outwards
            strip(along.map { [at($0, $0.z, 1), at($0, $0.z * 0.55, 0.97), at($0, 0.16, 0.9 - 0.25 * $0.x)] }, white)
            strip(along.map { [at($0, 0.16, 0.9 - 0.25 * $0.x), at($0, -0.12, 0.84 - 0.35 * $0.x), at($0, -0.5, 0.2)] }, navy)
            strip(along.map { [at($0, $0.z + 0.06, 1.02), at($0, $0.z - 0.06, 1.02)] }, navy)
        }
        strip(st.map { q in [[-h * q.y, q.z - 0.02, z(q.x)], [h * q.y, q.z - 0.02, z(q.x)]] }, grey)
        strip([[[-h * 0.75, -0.4, z(0)], [h * 0.75, -0.4, z(0)]], [[-h * 0.88, 1, z(0)], [h * 0.88, 1, z(0)]]], white)
        let box = { (size: SIMD3<Float>, at: SIMD3<Float>, mat: PhysicallyBasedMaterial) in
            let e = ModelEntity(mesh: .generateBox(size: size), materials: [mat])
            e.position = at
            g.addChild(e)
        }
        box([2.5, 0.75, 4], [0, 1.4, 0.1], white)
        box([2.44, 0.62, 3.9], [0, 2.08, 0.1], glass)
        for x in [Float(-1.2), 0, 1.2] { for zz in [Float(-1.85), 0.1, 2.05] { box([0.1, 0.64, 0.1], [x, 2.08, zz], white) } }
        box([2.8, 0.1, 4.6], [0, 2.44, 0.2], white)
        box([1.9, 0.4, 0.5], [0, 2.7, -1.5], white)
        let pole = { (r: Float, l: Float, at: SIMD3<Float>, axis: SIMD3<Float>?) in
            let e = ModelEntity(mesh: .generateCylinder(height: l, radius: r), materials: [steel])
            e.position = at
            if let axis { e.orientation = simd_quatf(angle: .pi / 2, axis: axis) }
            g.addChild(e)
        }
        pole(0.06, 6.2, [0, 5.5, 0], nil)
        pole(0.035, 3.8, [0, 7, 0], [0, 0, 1])
        for x in [Float(-1.8), 1.8] { pole(0.012, 4.6, [x, 4.75, 0], nil) }
        for s in [Float(-1), 1] {
            pole(0.02, 4.4, [s * 1.36, 3.3, 0.3], [1, 0, 0])
            for zz in [Float(-1.8), 0.2, 2.3] { pole(0.02, 0.85, [s * 1.36, 2.9, zz], nil) }
        }
        for (x, zz, ry) in [(Float(-1.5), Float(1.2), -Float.pi / 2), (1.5, 1.2, .pi / 2), (0, 2.6, 0)] {
            let e = ModelEntity(mesh: .generatePlane(width: 2, height: 1), materials: [grey])
            e.position = [x, 3.05, zz]
            e.orientation = simd_quatf(angle: ry, axis: [0, 1, 0])
            g.addChild(e)
            board.append(e)
        }
        flags = RaceView.flags.compactMap { Flag($0) }
        for f in flags { g.addChild(f.entity) }
        group.addChild(g)
        boat = g
    }

    /// The course board: the course on one line, where mark 1 bears and how far on the other.
    private func write(_ face: [String]) {
        guard face.count == 2, let tex = Paint.texture("board \(face)", { Paint.image(CGSize(width: 512, height: 256), opaque: true) { g in
            g.setFillColor(UIColor(red: 0.063, green: 0.078, blue: 0.094, alpha: 1).cgColor)
            g.fill(CGRect(x: 0, y: 0, width: 512, height: 256))
            for (text, size, y) in [(face[0], CGFloat(130), CGFloat(84)), (face[1], 66, 200)] {
                let t = NSAttributedString(string: text, attributes: [.font: UIFont.systemFont(ofSize: size, weight: .heavy), .foregroundColor: UIColor.white])
                let s = t.size()
                t.draw(at: CGPoint(x: 256 - s.width / 2, y: y - s.height / 2))
            }
        } }) else { return }
        var mat = PhysicallyBasedMaterial()
        mat.baseColor = .init(tint: .white, texture: .init(tex))
        mat.roughness = 0.8
        for e in board { e.model?.materials = [mat] }
    }

    // MARK: shapes

    private static func glow(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ opacity: Float) -> UnlitMaterial {
        var m = UnlitMaterial(color: UIColor(red: r, green: g, blue: b, alpha: 1))
        m.blending = .transparent(opacity: .init(floatLiteral: opacity))
        m.faceCulling = .none
        return m
    }

    /// A round shape from its outline, [radius, height] from the bottom up.
    static func lathe(_ outline: [SIMD2<Float>], around n: Int = 20) -> MeshResource? {
        strip((0...n).map { i in
            let a = -Float(i) / Float(n) * 2 * .pi
            return outline.map { [$0.x * sin(a), $0.y, $0.x * cos(a)] }
        })
    }

    /// A surface through rows of points, smooth across them, seen from the side where going along a row and then to the next turns left.
    static func strip(_ rows: [[SIMD3<Float>]], uv: [SIMD2<Float>]? = nil) -> MeshResource? {
        guard let n = rows.first?.count, n > 1, rows.count > 1 else { return nil }
        let points = rows.flatMap { $0 }
        var normals = [SIMD3<Float>](repeating: .zero, count: points.count), indices: [UInt32] = []
        for j in 0..<(rows.count - 1) {
            for i in 0..<(n - 1) {
                let a = j * n + i
                for t in [[a, a + 1, a + n], [a + 1, a + n + 1, a + n]] {
                    indices += t.map(UInt32.init)
                    let c = simd_cross(points[t[1]] - points[t[0]], points[t[2]] - points[t[0]])
                    for k in t { normals[k] += c }
                }
            }
        }
        var d = MeshDescriptor(name: "strip")
        d.positions = MeshBuffers.Positions(points)
        d.normals = MeshBuffers.Normals(normals.map { simd_length($0) > 1e-9 ? simd_normalize($0) : [0, 1, 0] })
        if let uv { d.textureCoordinates = MeshBuffers.TextureCoordinates(uv) }
        d.primitives = .triangles(indices)
        return try? MeshResource.generate(from: [d])
    }
}

extension Paint {
    /// Plain paint, seen from both sides.
    @MainActor static func plain(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, rough: Float, metal: Float = 0) -> PhysicallyBasedMaterial {
        var m = PhysicallyBasedMaterial()
        m.baseColor = .init(tint: UIColor(red: r, green: g, blue: b, alpha: 1))
        m.roughness = .init(floatLiteral: rough)
        m.metallic = .init(floatLiteral: metal)
        m.faceCulling = .none
        return m
    }
}

/// One of the committee's flags, as the rule book prints it (sail/committee.js DRAW); a pennant tapers. It streams from its hoist along
/// +x with a ripple in it, swinging a little, and hangs when there is little wind.
@MainActor
final class Flag {
    let entity = Entity()
    private let id: String
    private static let pennants: Set<String> = ["AP", "class"]
    /// Which halyard: 0 the masthead, 1 the port yardarm, 2 the starboard one.
    private static let halyard: [String: Int] = ["orange": 0, "blue": 0, "class": 1, "X": 1, "AP": 1, "N": 1, "P": 2, "I": 2, "U": 2, "black": 2]

    init?(_ id: String) {
        self.id = id
        let long: Float = Self.pennants.contains(id) ? 2.3 : 1.75, tall: Float = 1.3, taper: Float = Self.pennants.contains(id) ? 0.62 : 0
        // 14 strips along the fly, rippled; the far end moves most
        let n = 14
        var points: [SIMD3<Float>] = [], uv: [SIMD2<Float>] = [], indices: [UInt32] = []
        for i in 0...n {
            let f = Float(i) / Float(n), x = f * long, half = tall / 2 * (1 - taper * f), z = 0.12 * f * (1 + f) * sin(x * 3.6)
            points += [[x, -half, z], [x, half, z]]
            uv += [[f, 0], [f, 1]]
            if i < n { let a = UInt32(i * 2); indices += [a, a + 2, a + 1, a + 1, a + 2, a + 3] }
        }
        var d = MeshDescriptor(name: "flag")
        d.positions = MeshBuffers.Positions(points)
        d.normals = MeshBuffers.Normals(points.map { _ in SIMD3<Float>(0, 0, 1) })
        d.textureCoordinates = MeshBuffers.TextureCoordinates(uv)
        d.primitives = .triangles(indices)
        guard let mesh = try? MeshResource.generate(from: [d]),
              let tex = Paint.texture("flag \(id)", { Paint.image(CGSize(width: 192, height: 144), opaque: true) { g in g.scaleBy(x: 2, y: 2); Self.draw(id, g) } }) else { return nil }
        var mat = PhysicallyBasedMaterial()
        mat.baseColor = .init(tint: .white, texture: .init(tex))
        mat.roughness = 0.9
        mat.faceCulling = .none
        entity.name = "flag-\(id)"
        entity.addChild(ModelEntity(mesh: mesh, materials: [mat]))
    }

    /// On the signal boat's mast: up, 0 down to 1 right up.
    func hoist(_ up: Float) {
        entity.isEnabled = up > 0.02
        let H = Self.halyard[id] ?? 1
        entity.position = [[0.06, -1.8, 1.8][H], H > 0 ? 3.4 + 2.8 * up : 5.4 + 2.5 * up, 0]
    }

    /// Stream at an angle about y, drooping in a light wind (knots).
    func fly(_ angle: Float, wind: Float) {
        let limp = exp(-pow(wind * 0.514 / 4.5, 2))
        entity.orientation = simd_quatf(angle: angle, axis: [0, 1, 0]) * simd_quatf(angle: -limp * 1.2, axis: [0, 0, 1])
    }

    private static func draw(_ id: String, _ g: CGContext) {
        let fill = { (c: (CGFloat, CGFloat, CGFloat), x: CGFloat, y: CGFloat, w: CGFloat, h: CGFloat) in
            g.setFillColor(red: c.0, green: c.1, blue: c.2, alpha: 1)
            g.fill(CGRect(x: x, y: y, width: w, height: h))
        }
        let red = (CGFloat(0.878), CGFloat(0.125), CGFloat(0.173)), blue = (CGFloat(0.184), CGFloat(0.333), CGFloat(0.659)), yellow = (CGFloat(1), CGFloat(0.945), CGFloat(0))
        let white = (CGFloat(1), CGFloat(1), CGFloat(1)), black = (CGFloat(0.067), CGFloat(0.067), CGFloat(0.067)), orange = (CGFloat(1), CGFloat(0.322), CGFloat(0))
        switch id {
        case "orange": fill(orange, 0, 0, 96, 72)
        case "blue": fill(blue, 0, 0, 96, 72)
        case "black": fill(black, 0, 0, 96, 72)
        case "P": fill(blue, 0, 0, 96, 72); fill(white, 32, 24, 32, 24)
        case "I":
            fill(yellow, 0, 0, 96, 72)
            g.setFillColor(red: black.0, green: black.1, blue: black.2, alpha: 1)
            g.fillEllipse(in: CGRect(x: 30, y: 18, width: 36, height: 36))
        case "U": fill(white, 0, 0, 96, 72); fill(red, 0, 0, 48, 36); fill(red, 48, 36, 48, 36)
        case "X": fill(white, 0, 0, 96, 72); fill(blue, 39, 0, 18, 72); fill(blue, 0, 28, 96, 16)
        case "N": for i in 0..<4 { for j in 0..<4 { fill((i + j) % 2 == 1 ? white : blue, CGFloat(i) * 24, CGFloat(j) * 18, 24, 18) } }
        case "AP": for i in 0..<5 { fill(i % 2 == 1 ? white : red, CGFloat(i) * 19.2, 0, 19.3, 72) }
        default:                                             // the class flag: numeral pennant 1
            fill(white, 0, 0, 96, 72)
            g.setFillColor(red: red.0, green: red.1, blue: red.2, alpha: 1)
            g.fillEllipse(in: CGRect(x: 11, y: 21, width: 22, height: 30))
        }
    }
}
