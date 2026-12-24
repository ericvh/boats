import Foundation
import RealityKit
import SwiftUI
import simd

/// What you can take hold of aboard to sail her by hand.
enum Control: Equatable {
    case wheel                  // any of her wheels
    case tiller                 // the rudder's tiller
    case winch(String, Int)     // a winch handle: which sheet ("main" or "jib"), and which of its winches
    case traveller              // the mainsheet traveller's car
    case lead                   // a headsail car on its track

    /// The control a pinched entity belongs to, if any: the boat's own wheel and rudder pieces (tools/export.html
    /// keeps them apart), or a handle WinchHandles put on a winch. Looks up from the entity to the boat's pose.
    static func of(_ entity: Entity, below top: Entity) -> Control? {
        var e: Entity? = entity
        while let x = e, x !== top {
            if x.name.hasPrefix("wheel") { return .wheel }
            if x.name == "rudder" { return .tiller }
            if x.name == "car_main" { return .traveller }
            if x.name == "car_p" || x.name == "car_s" { return .lead }
            if x.name.hasPrefix("winch:") {
                let bits = x.name.split(separator: ":")
                if bits.count == 3, let i = Int(bits[2]) { return .winch(String(bits[1]), i) }
            }
            e = x.parent
        }
        return nil
    }
}

/// Something easy to pinch on her wheels and tiller: the rim is too thin to find by eye, so each wheel gets a ring
/// of small boxes round it, thicker than the rim, and open in the middle so a pinch past the wheel (at a winch
/// beyond) still finds what is there; a tiller gets a box along its arm. They turn with the
/// piece, and Control.of finds the piece above them.
@MainActor
enum Grips {
    static func add(to boat: Entity, parts: [String: PartInfo]?) {
        // the traveller and headsail cars: a box round each, roomier than the car, which slides with it
        for name in ["car_main", "car_p", "car_s"] {
            if let car = boat.findEntity(named: name), car.findEntity(named: "grip") == nil {
                let b = car.visualBounds(relativeTo: car), size = simd_max(b.extents + [0.06, 0.06, 0.06], [0.24, 0.12, 0.24])
                let grip = Entity()
                grip.name = "grip"
                grip.components.set(CollisionComponent(shapes: [.generateBox(size: size)]))
                grip.components.set(InputTargetComponent())
                grip.components.set(HoverEffectComponent())
                grip.position = b.center
                car.addChild(grip)
            }
        }
        for (name, info) in parts ?? [:] {
            guard let piece = boat.findEntity(named: name), let at = info.point,
                  piece.findEntity(named: "grip") == nil else { continue }
            let grip = Entity()
            grip.name = "grip"
            if name.hasPrefix("wheel") {
                let r = info.r ?? 0.4, n = 16, chord = 2 * .pi * r / Float(n) + 0.02
                let ring: [ShapeResource] = (0..<n).map { i in
                    let a = Float(i) / Float(n) * 2 * .pi
                    return ShapeResource.generateBox(width: chord, height: 0.12, depth: 0.12)
                        .offsetBy(rotation: simd_quatf(angle: a + .pi / 2, axis: [0, 0, 1]), translation: [r * cos(a), r * sin(a), 0])
                }
                grip.components.set(CollisionComponent(shapes: ring))
                grip.position = at
                grip.orientation = simd_quatf(angle: info.tilt ?? 0, axis: [1, 0, 0])
            } else if name == "rudder" {
                // from the stock forward along the tiller, about knee to hip high
                grip.components.set(CollisionComponent(shapes: [.generateBox(width: 0.3, height: 0.7, depth: 1.3)]))
                grip.position = at + [0, 0.45, -0.7]
            } else { continue }
            grip.components.set(InputTargetComponent())
            grip.components.set(HoverEffectComponent())
            piece.addChild(grip)
        }
    }
}

/// A winch handle on each winch the sheets come to (Physics.winches): pinch one and crank it round, clockwise
/// (as you look down on it) to sheet in, the other way to ease. Each turn of the handle is `perTurn` degrees of sheet.
@MainActor
final class WinchHandles {
    let group = Entity()
    static let perTurn: Double = 10
    private var cranks: [String: Entity] = [:]

    /// overhead: whether a point is out of reach, above head height over what's below it (a mainsheet led to an arch)
    init(_ winches: Winches, overhead: (SIMD3<Float>) -> Bool = { _ in false }) {
        group.name = "winches"
        var metal = PhysicallyBasedMaterial()
        metal.baseColor = .init(tint: .init(white: 0.18, alpha: 1))
        metal.metallic = 1.0
        metal.roughness = 0.3
        var grip = PhysicallyBasedMaterial()
        grip.baseColor = .init(tint: .init(white: 0.06, alpha: 1))
        grip.roughness = 0.6

        var all: [(String, Int, SIMD3<Float>)] = winches.main.enumerated().filter { !overhead($0.element) }.map { ("main", $0.offset, $0.element) }
        all += winches.jib.enumerated().map { ("jib", $0.offset, $0.element) }
        for (sheet, i, at) in all {
            let name = "winch:\(sheet):\(i)"
            let socket = Entity()
            socket.name = name
            socket.position = at                              // in the top of the drum, on its axis (AboardView.seat)
            socket.components.set(CollisionComponent(shapes: [.generateSphere(radius: 0.17)]))
            socket.components.set(InputTargetComponent())
            socket.components.set(HoverEffectComponent())
            // the handle: an arm from the socket, and an upright grip at its end
            let crank = Entity()
            let arm = ModelEntity(mesh: .generateBox(width: 0.24, height: 0.018, depth: 0.03, cornerRadius: 0.006), materials: [metal])
            arm.position = [0.12, 0.04, 0]
            let knob = ModelEntity(mesh: .generateCylinder(height: 0.09, radius: 0.016), materials: [grip])
            knob.position = [0.23, 0.09, 0]
            let boss = ModelEntity(mesh: .generateCylinder(height: 0.05, radius: 0.022), materials: [metal])
            boss.position = [0, 0.02, 0]                      // the handle's square end, down in the socket
            crank.addChild(boss); crank.addChild(arm); crank.addChild(knob)
            // a starboard winch's handle points outboard to starboard, a port one's to port
            crank.orientation = simd_quatf(angle: at.x < 0 ? .pi : 0, axis: [0, 1, 0])
            socket.addChild(crank)
            group.addChild(socket)
            cranks[name] = crank
        }
    }

    /// Where a handle's winch is turning about: the socket, boat space.
    func centre(_ c: Control) -> SIMD3<Float>? {
        guard case let .winch(sheet, i) = c else { return nil }
        return cranks["winch:\(sheet):\(i)"]?.parent?.position
    }

    /// Turn a handle round by `angle` radians, clockwise from above.
    func turn(_ c: Control, by angle: Float) {
        guard case let .winch(sheet, i) = c, let crank = cranks["winch:\(sheet):\(i)"] else { return }
        crank.orientation = simd_quatf(angle: -angle, axis: [0, 1, 0]) * crank.orientation
    }
}

/// One pinch held on a control, from the moment it was taken hold of.
struct Grip {
    let control: Control
    let start: SIMD3<Float>     // where the hand was, boat space
    let wheel: Double           // the wheel then
    var car: Double = 0         // the traveller then
    var lead: Double = 0        // the headsail cars then
    var twa: Double = 0         // her angle to the wind then, + with it on the starboard side
    var since = Date()          // when the hand took hold
    var angle: Float            // for a winch: the hand's bearing round it, last time

    /// Metres of hand movement, side to side, from amidships to hard over (sail/player.js, at arm's length).
    static let reach: Float = 0.32

    /// A flick: the helm put hard over, the way she turns to tack (or, off the wind, to gybe), and let go within a moment.
    /// Then the pilot turns her through, rather than holding her on the angle she was swung to.
    func flicked(to wheel: Double) -> Bool {
        guard control == .wheel || control == .tiller, Date().timeIntervalSince(since) < 1 else { return false }
        let turn: Double = (abs(twa) < 90 ? 1 : -1) * (twa < 0 ? -1 : 1)   // + to starboard: a tack turns her bow to the wind, a gybe her stern
        return wheel * turn > 0.8 && (wheel - self.wheel) * turn > 0.5
    }
}

/// Her helm in front of you: slide it the way she should turn, and let go for the pilot to hold her on the wind she's on.
/// A pinch begins where you look, and a hand is followed only where the headset sees it, so a tiller behind you can't be held.
struct HelmBar: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        @Bindable var model = model
        VStack(spacing: 6) {
            HStack(spacing: 10) {
                Text("Port").font(.caption)
                Slider(value: $model.wheel, in: -1...1) { holding in if holding { model.takeHelm(true) } else { model.letGo() } }
                    .frame(width: 260)
                Text("Starboard").font(.caption)
            }
            HStack(spacing: 10) {
                Button("Come up") { sail { model.physics.nudge(-5) } }
                Button("Tack or gybe") { sail { model.physics.tack() } }
                Button("Bear away") { sail { model.physics.nudge(5) } }
            }
            .font(.caption)
            .buttonStyle(.bordered)
        }
        .padding(.horizontal, 16).padding(.vertical, 10)
        .glassBackgroundEffect()
    }

    /// The buttons are orders to the pilot, who takes the helm for them.
    private func sail(_ order: () -> Void) {
        if model.handHelm { model.takeHelm(false) }
        order()
    }
}

/// Where a pinch on the deck would take you: a line from you to it, a ring on the floor, and a tag over it to go or stay.
@MainActor
final class Marker {
    static let radius: Float = 0.25
    let group = Entity()
    private let ring = Entity(), line = Entity()
    private var tag: Entity?
    private let paint: UnlitMaterial = {
        var m = UnlitMaterial(color: UIColor(red: 0.22, green: 0.84, blue: 0.77, alpha: 1))     // the web page's marker colour
        m.blending = .transparent(opacity: 0.85)
        return m
    }()

    init() {
        group.name = "marker"
        group.isEnabled = false
        let n = 32, step: Float = 2 * .pi / Float(n)
        let piece = MeshResource.generateBox(width: Self.radius * step * 1.1, height: 0.012, depth: 0.05)
        for i in 0..<n {
            let a = Float(i) * step
            let e = ModelEntity(mesh: piece, materials: [paint])
            e.position = SIMD3<Float>(Self.radius * sin(a), 0.02, Self.radius * cos(a))
            e.orientation = simd_quatf(angle: a, axis: [0, 1, 0])
            ring.addChild(e)
        }
        group.addChild(ring)
        group.addChild(line)
    }

    func carry(_ entity: Entity) {
        entity.components.set(BillboardComponent())
        group.addChild(entity)
        tag = entity
    }

    /// from: about where your hand is; both in the boat's space.
    func show(from: SIMD3<Float>, to: SIMD3<Float>) {
        ring.position = to
        for e in Array(line.children) { e.removeFromParent() }
        let far = simd_length(to - from), n = 16
        let rise = min(0.12 * far, 0.4)                                     // a low arc
        var last = from
        for i in 1...n {
            let u = Float(i) / Float(n)
            var p: SIMD3<Float> = from + (to - from) * u
            p.y += rise * 4 * u * (1 - u)
            let d: SIMD3<Float> = p - last, length = simd_length(d)
            if i > 2, length > 0.001 {                                      // clear of you
                let e = ModelEntity(mesh: .generateBox(width: 0.014, height: 0.014, depth: length), materials: [paint])
                e.position = (p + last) / 2
                e.orientation = simd_quatf(from: [0, 0, 1], to: d / length)
                line.addChild(e)
            }
            last = p
        }
        // about chest high over the ring, and as large to the eye far off as near
        tag?.position = to + [0, 1.1, 0]
        tag?.scale = SIMD3<Float>(repeating: max(1, far / 1.2))
        group.isEnabled = true
    }
}
