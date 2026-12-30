import GameController
import SwiftUI
import simd

/// Game controllers: an ordinary gamepad, or the two PlayStation VR2 Sense controllers, which come as two controllers of one
/// stick each and no "extended gamepad" between them. Asked afresh each frame, so one paired before the app was opened counts
/// like one paired later. The app only gets them because Info.plist names the profiles it takes (GCSupportedGameControllers:
/// ExtendedGamepad and SpatialGamepad) and the views that want them say so (handlesGameControllerEvents).
@MainActor
enum Pads {
    /// What the sticks ask for now: to walk (to your right and ahead, -1...1) and to turn (-1 left ... 1 right).
    struct Sticks { var move: SIMD2<Float> = .zero, turn: Float = 0 }

    static func sticks() -> Sticks {
        var out = Sticks()
        for c in GCController.controllers() {
            if let pad = c.extendedGamepad {
                let push = SIMD2<Float>(pad.leftThumbstick.xAxis.value, pad.leftThumbstick.yAxis.value)
                if simd_length(push) > simd_length(out.move) { out.move = push }
                if abs(pad.rightThumbstick.xAxis.value) > abs(out.turn) { out.turn = pad.rightThumbstick.xAxis.value }
                continue
            }
            // a controller for one hand: whichever of its sticks is pushed furthest (it has one)
            let stick = c.physicalInputProfile.dpads.values.map { SIMD2<Float>($0.xAxis.value, $0.yAxis.value) }
                .max { simd_length($0) < simd_length($1) } ?? .zero
            switch hand(c) {
            case "left":                      // the left hand walks
                if simd_length(stick) > simd_length(out.move) { out.move = stick }
            case "right":                     // the right hand turns, and walks ahead and back if the left is not
                if abs(stick.x) > abs(out.turn) { out.turn = stick.x }
                if abs(out.move.y) < 0.2, abs(stick.y) > abs(stick.x) { out.move.y = stick.y }
            default:                          // which hand is not known: ahead and back walks, sideways turns
                if abs(stick.y) > abs(out.move.y) { out.move.y = stick.y }
                if abs(stick.x) > abs(out.turn) { out.turn = stick.x }
            }
        }
        return out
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
            Text("Aboard, the left stick walks and the right stick turns; with one stick, ahead and back walks and sideways turns. Push a stick and press a button: if nothing changes above, the controller is not reaching the app.")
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
