import GameController
import SwiftUI
import simd

/// Game controllers: an ordinary gamepad, or the two PlayStation VR2 Sense controllers, which come as two controllers of one
/// stick each and no "extended gamepad" between them. Asked afresh each frame, so one paired before the app was opened counts
/// like one paired later. The app only gets them because Info.plist names the profiles it takes (GCSupportedGameControllers:
/// ExtendedGamepad and SpatialGamepad) and the views that want them say so (handlesGameControllerEvents).
@MainActor
enum Pads {
    /// What the sticks ask for now. To walk (to your right and ahead, -1...1) and to turn (-1 left ... 1 right); and the sticks
    /// themselves, for sailing her with them: x to the right, y away from you.
    struct Sticks { var move: SIMD2<Float> = .zero, turn: Float = 0, left: SIMD2<Float> = .zero, right: SIMD2<Float> = .zero }

    /// What a button does, as on the web page in a headset (src/sail/player.js).
    enum Press: String, CaseIterable {
        case menu = "the menu, shown or hidden"
        case plotters = "the plotters to their next page: wind, data, chart"
        case tack = "tack or gybe"
        case helm = "take the helm, or give it to the pilot"
        case mode = "under sail, the sticks sail her or walk you about"
    }
    /// Which button does what, for the panel to list: the PlayStation VR2 Sense controllers' names, then an ordinary gamepad's.
    static let map: [(String, String, Press)] = [
        ("Left Square", "X", .menu), ("Left Triangle", "Y", .plotters), ("Right Cross", "A", .tack), ("Right Circle", "B", .helm),
        ("Left stick pressed in", "left stick pressed in", .mode), ("Create or Options", "Menu", .menu),
    ]

    private static var held: Set<Press> = []

    static func sticks() -> Sticks {
        var out = Sticks()
        let further = { (a: SIMD2<Float>, b: SIMD2<Float>) in simd_length(a) > simd_length(b) ? a : b }
        for c in GCController.controllers() {
            if let pad = c.extendedGamepad {
                out.left = further([pad.leftThumbstick.xAxis.value, pad.leftThumbstick.yAxis.value], out.left)
                out.right = further([pad.rightThumbstick.xAxis.value, pad.rightThumbstick.yAxis.value], out.right)
                continue
            }
            // a controller for one hand: whichever of its sticks is pushed furthest (it has one)
            let stick = c.physicalInputProfile.dpads.values.map { SIMD2<Float>($0.xAxis.value, $0.yAxis.value) }
                .max { simd_length($0) < simd_length($1) } ?? .zero
            if hand(c) == "left" { out.left = further(stick, out.left) } else { out.right = further(stick, out.right) }      // one whose hand is not known counts as the right
        }
        // walking: the left stick walks and the right turns; with the right alone, ahead and back walks too
        out.move = out.left
        out.turn = out.right.x
        if simd_length(out.left) < 0.2, abs(out.right.y) > abs(out.right.x) { out.move.y = out.right.y }
        return out
    }

    /// The buttons pressed since this was last asked: each counts once, when it goes down.
    static func presses() -> Set<Press> {
        var now: Set<Press> = []
        for c in GCController.controllers() {
            if let pad = c.extendedGamepad {
                if pad.buttonA.isPressed { now.insert(.tack) }
                if pad.buttonB.isPressed { now.insert(.helm) }
                if pad.buttonX.isPressed { now.insert(.menu) }
                if pad.buttonY.isPressed { now.insert(.plotters) }
                if pad.buttonMenu.isPressed { now.insert(.menu) }
                if pad.leftThumbstickButton?.isPressed == true { now.insert(.mode) }
                continue
            }
            // one hand's controller names its buttons alike for either hand: "Button A" is Cross on the right and Square on the left
            let left = hand(c) == "left"
            for (name, button) in c.physicalInputProfile.buttons where button.isPressed {
                switch name {
                case "Button A": now.insert(left ? .menu : .tack)
                case "Button B": now.insert(left ? .plotters : .helm)
                case "Button Menu": now.insert(.menu)
                case "Thumbstick Button": if left { now.insert(.mode) }
                default: break
                }
            }
        }
        let fresh = now.subtracting(held)
        held = now
        return fresh
    }

    /// Which hand a one-handed controller is for, by its name, or "" when the name does not say.
    private static func hand(_ c: GCController) -> String {
        let name = (c.vendorName ?? "").lowercased()
        return name.contains("left") || name.hasSuffix("(l)") ? "left" : name.contains("right") || name.hasSuffix("(r)") ? "right" : ""
    }

    /// Everything each connected controller reports, in words: for finding out on the headset why one does nothing.
    static func readout() -> [String] {
        let all = GCController.controllers()
        if all.isEmpty { return ["No controller has reached the app. Pair it in Settings, Bluetooth, and see that it is connected there."] }
        return all.map { c in
            let p = c.physicalInputProfile
            let sticks = p.dpads.sorted { $0.key < $1.key }.map { String(format: "%@ %+.2f %+.2f", $0.key, $0.value.xAxis.value, $0.value.yAxis.value) }
            let held = p.buttons.filter { $0.value.isPressed }.keys.sorted()
            return "\(c.vendorName ?? "No name"): \(c.productCategory)"
                + (c.extendedGamepad != nil ? ", a whole gamepad" : hand(c).isEmpty ? ", hand not known" : ", \(hand(c)) hand")
                + ". Sticks: " + (sticks.isEmpty ? "none" : sticks.joined(separator: "; "))
                + ". Pressed: " + (held.isEmpty ? "nothing" : held.joined(separator: ", "))
                + ". Buttons it has: " + p.buttons.keys.sorted().joined(separator: ", ")
        }
    }
}

/// What the controllers say now, in the panel, twice a second.
struct PadsSection: View {
    var body: some View {
        Section("Controllers") {
            TimelineView(.periodic(from: .now, by: 0.5)) { now in PadsLines(at: now.date) }
            Text("Aboard, the left stick walks and the right stick turns. Under sail the sticks sail her instead: the right steers (let it go and the pilot takes her) and, pushed away or pulled back, sheets the main in or eases it; the left does the same for the headsail and, sideways, moves the traveller. The trigger is a pinch wherever you point: the panels, the wheel, the winches.")
                .font(.footnote).foregroundStyle(.secondary)
            ForEach(Pads.map, id: \.0) { row in
                LabeledContent(row.0 == row.1 ? row.0 : "\(row.0) (\(row.1) on a gamepad)", value: row.2.rawValue).font(.footnote)
            }
            Text("Push a stick and press a button: if nothing changes above, the controller is not reaching the app.")
                .font(.footnote).foregroundStyle(.secondary)
        }
    }
}

private struct PadsLines: View {
    let at: Date                               // when this was asked: a new one each time, so it is drawn again

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            ForEach(Array(Pads.readout().enumerated()), id: \.offset) { _, line in
                Text(line).font(.footnote.monospacedDigit()).foregroundStyle(.secondary)
            }
        }
    }
}
