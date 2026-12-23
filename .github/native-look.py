"""Temporary: patch the app, in the runner only, to go aboard, sail and turn the menu's pages by itself so that it can be photographed."""
from pathlib import Path
B = Path('native/visionos/BoatWalk')
def ed(p, a, b):
    s = (B / p).read_text(); assert s.count(a) == 1, (p, a); (B / p).write_text(s.replace(a, b))
ed('BoatWalkApp.swift', "PanelView()\n                .environment(model)", "DemoView()\n                .environment(model)")
ed('AboardView.swift', "        // the sky goes with you; the sea in whole", "        if let at = Demo.eye { let d = Demo.at - at; let q = simd_quatf(angle: atan2(d.x, -d.z), axis: [0, 1, 0]); world.orientation = q; world.position = foot - q.act(at) }\n        Demo.boat = pose.position\n        if let e = Demo.eye { eyes = e }\n        // the sky goes with you; the sea in whole")
ed('AboardView.swift', "        let eyes = pose.position + state.rotation.act(spot + up) - up", "        var eyes = pose.position + state.rotation.act(spot + up) - up")
(B / 'Demo.swift').write_text('''
import SwiftUI
import simd
@MainActor enum Demo { static var begun = false; static var eye: SIMD3<Float>?; static var at: SIMD3<Float> = .zero; static var boat: SIMD3<Float> = .zero }
struct DemoView: View {
    @Environment(AppModel.self) private var model
    @Environment(\\.openImmersiveSpace) private var openImmersiveSpace
    @Environment(\\.dismissWindow) private var dismissWindow
    @Environment(\\.openWindow) private var openWindow
    func mark(_ s: String) { try? s.write(to: URL.documentsDirectory.appending(path: "shot"), atomically: true, encoding: .utf8) }
    func shot(_ s: String) async { mark(s); let f = URL.documentsDirectory.appending(path: "shot"); for _ in 0..<600 { if !FileManager.default.fileExists(atPath: f.path) { return }; await nap(0.1) } }
    func nap(_ s: Double) async { try? await Task.sleep(for: .seconds(s)) }
    func press(_ page: String, _ text: String, _ label: String = "") async {
        model.menu.page = page; await nap(1.2)
        for (r, row) in model.menu.rows.enumerated() where row.label.hasPrefix(label) { if let i = row.items.firstIndex(where: { $0.text.hasPrefix(text) }) { model.menu.press(r, i, row.items[i].text, model); return } }
        await shot("missing-" + text.replacingOccurrences(of: " ", with: "-"))
    }
    func look(_ off: SIMD3<Float>) { Demo.at = Demo.boat; Demo.eye = Demo.boat + off }
    var body: some View {
        PanelView()
        .onAppear { guard !Demo.begun else { return }; Demo.begun = true; Task { @MainActor in
            model.choose(boat: "mono25"); model.islands = false; model.windKnots = 12
            await nap(5)
            if case .opened = await openImmersiveSpace(id: "aboard") { model.aboard = true } else { mark("no-space") }
            await nap(25); await shot("moored")
            model.startSailing(); await nap(6)
            model.racing.others = 3; await press("race", "1 minute"); await press("race", "Race"); await nap(12); await shot("racing")
            await press("race", "Take it away"); model.racing.others = 0
            await press("storm", "Gale"); await press("storm", "Trysail"); await press("storm", "Storm jib"); await nap(45); await shot("storm")
            Task { while true { if Demo.eye != nil { look(side) }; await nap(0.03) } }
            dismissWindow(id: "panel"); side = [12, 3.5, 7]; look(side); await nap(2); await shot("trysail")
            side = [-12, 3.5, 7]; await nap(2); await shot("trysail-port")
            Demo.eye = nil; openWindow.panel(); await nap(2)
            await press("weather", "12", "Wind"); await press("trim", "Full", "Trysail"); await press("trim", "150%"); await nap(35)
            await press("sail", "Downwind"); await nap(20); await press("trim", "Out", "Whisker"); await nap(25); await shot("poled")
            dismissWindow(id: "panel"); side = [7, 3.5, -16]; look(side); await nap(2); await shot("whisker")
            side = [-7, 3.5, -16]; await nap(2); await shot("whisker-port"); mark("end")
        } }
    }
    @State private var side: SIMD3<Float> = [22, 6, 12]
}
''')
