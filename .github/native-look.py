"""Temporary: patch the app, in the runner only, to go aboard and sail by itself so that it can be photographed."""
from pathlib import Path
B = Path('native/visionos/BoatWalk')
def ed(p, a, b):
    s = (B / p).read_text(); assert s.count(a) == 1, (p, a); (B / p).write_text(s.replace(a, b))
ed('BoatWalkApp.swift', "PanelView()\n                .environment(model)", "DemoView()\n                .environment(model)")
ed('AboardView.swift', "        let turn = simd_quatf(angle: facing + heading, axis: [0, 1, 0])", "        var turn = simd_quatf(angle: facing + heading, axis: [0, 1, 0])")
ed('AboardView.swift', "        let head = pose.position + state.rotation.act(spot + up) - up\n", "        var head = pose.position + state.rotation.act(spot + up) - up\n")
ed('AboardView.swift', "        world.orientation = turn\n", """        if let o = Demo.off, model.sailing {
            let f = SIMD3<Float>(sin(heading), 0, -cos(heading)), r = SIMD3<Float>(cos(heading), 0, sin(heading)), O = Demo.follow.flatMap { Demo.where_(model, $0) } ?? state.origin
            head = O + r * o.x + f * o.z + [0, o.y, 0]
            let d = O + f * Demo.look - head; turn = simd_quatf(angle: atan2(d.x, -d.z), axis: [0, 1, 0])
        }
        world.orientation = turn
""")
(B / 'Demo.swift').write_text('''
import SwiftUI
import RealityKit
import simd
@MainActor enum Demo { static var off: SIMD3<Float>?; static var look: Float = 0; static var follow: Int?; static var begun = false
    static func where_(_ m: AppModel, _ k: Int) -> SIMD3<Float>? { let n = m.physics.otherBoats().count, now = m.physics.othersNow(n); return k < now.count ? now[k].origin : nil } }
struct DemoView: View {
    @Environment(AppModel.self) private var model
    @Environment(\\.openImmersiveSpace) private var openImmersiveSpace
    @Environment(\\.dismissWindow) private var dismissWindow
    func mark(_ s: String) { try? s.write(to: URL.documentsDirectory.appending(path: "shot"), atomically: true, encoding: .utf8) }
    func shot(_ s: String) async { mark(s + String(format: "-%.1fkn", model.readout.bsp)); let f = URL.documentsDirectory.appending(path: "shot"); for _ in 0..<600 { if !FileManager.default.fileExists(atPath: f.path) { return }; await nap(0.1) } }
    func nap(_ s: Double) async { try? await Task.sleep(for: .seconds(s)) }
    var body: some View {
        Text("Demo").onAppear { guard !Demo.begun else { return }; Demo.begun = true; Task { @MainActor in
            model.racing.others = 2; model.racing.mixed = true; model.windKnots = 16; model.seaKind = "sheltered"
            for id in ["cruisingcat51", "mono25"] {
                Demo.off = nil; Demo.follow = nil
                model.choose(boat: id)
                await nap(4)
                if !model.aboard { if case .opened = await openImmersiveSpace(id: "aboard") { model.aboard = true } else { mark("no-space") }; await nap(20); dismissWindow(id: "panel") }
                if !model.sailing { model.startSailing() }
                await nap(40)
                Demo.off = [0, 5, 9]; Demo.look = -30; Demo.off = [0, 4, -4]; await nap(3); await shot("astern-" + id)
                Demo.off = [14, 12, -45]; Demo.look = 0; await nap(3); await shot("quarter-" + id)
                Demo.off = [9, 3, 20]; Demo.look = 5; await nap(3); await shot("bow-" + id)
                Demo.follow = 0; Demo.off = [8, 7, -28]; Demo.look = 0; await nap(3); await shot("other-" + id)
            }
            mark("end")
        } }
    }
}
''')
