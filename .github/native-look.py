"""Temporary: patch the app, in the runner only, to go aboard, sail and race by itself so that it can be photographed."""
from pathlib import Path
B = Path('native/visionos/BoatWalk')
def ed(p, a, b):
    s = (B / p).read_text(); assert s.count(a) == 1, (p, a); (B / p).write_text(s.replace(a, b))
ed('BoatWalkApp.swift', "PanelView()\n                .environment(model)", "DemoView()\n                .environment(model)")
ed('AboardView.swift', "        let heading = Float(state.heading) * .pi / 180\n        let turn = simd_quatf(angle: facing + heading, axis: [0, 1, 0])",
   "        let heading = Float(state.heading) * .pi / 180\n        var turn = simd_quatf(angle: facing + heading, axis: [0, 1, 0])\n        if let at = Demo.at { let d = at - head; turn = simd_quatf(angle: atan2(d.x, -d.z), axis: [0, 1, 0]) }")
ed('AboardView.swift', "        let head = pose.position + state.rotation.act(spot + up) - up\n", "        var head = pose.position + state.rotation.act(spot + up) - up\n        Demo.mine = state.origin; Demo.show(in: regatta.group)\n        if let at = Demo.at, Demo.off > 0 { head = at + [Demo.off * 0.8, 1.5, Demo.off * 0.6] }\n")
ed('Isles.swift', "model.together.status != nil", "model.together.status != nil || Demo.isles")
ed('AboardView.swift', "eye: s.origin + s.rotation.act(spot + [0, 1.5, 0])", "eye: Demo.off > 0 && Demo.at != nil ? Demo.at! + [Demo.off * 0.8, 3, Demo.off * 0.6] : s.origin + s.rotation.act(spot + [0, 1.5, 0])")
(B / 'Demo.swift').write_text('''
import SwiftUI
import RealityKit
import UIKit
import simd
@MainActor enum Demo { static var at: SIMD3<Float>?; static var off: Float = 0; static var isles = false; static var follow: Int?; static var begun = false; static var mine: SIMD3<Float>?
    static var home: SIMD3<Float>?
    static let swatches = Entity(); static var made = false
    /// A row of plates by the thing looked at, one for each way of making a texture: unlit above, lit below.
    static func show(in group: Entity) {
        if !made { made = true; group.addChild(swatches); Task { await fill() } }
        guard let home else { return }              // they stay by the signal boat
        let to = simd_normalize(SIMD3<Float>(0.8, 0, 0.6))
        swatches.position = home + to * 9 + [0, 0.6, 0]
        swatches.orientation = simd_quatf(angle: atan2(to.x, to.z), axis: [0, 1, 0])
    }
    static func now(_ image: CGImage) -> TextureResource? { try? TextureResource(image: image, options: .init(semantic: .color)) }
    static func fill() async {
        guard let image = Cloth.image(battens: 3) else { return }
        let url = URL.temporaryDirectory.appending(path: "cloth.png")
        try? UIImage(cgImage: image).pngData()?.write(to: url)
        let ways: [TextureResource?] = [
            try? await TextureResource(image: image, options: .init(semantic: .color)),
            Paint.texture(image),
            try? await TextureResource(contentsOf: url, options: .init(semantic: .color)),
            try? await TextureResource(image: image, options: .init(semantic: .color, mipmapsMode: .none))]
        for (i, tex) in ways.enumerated() {
            var a = UnlitMaterial(color: .white), b = PhysicallyBasedMaterial()
            if let tex { a.color = .init(tint: .white, texture: .init(tex)); b.baseColor = .init(tint: .white, texture: .init(tex)) } else { b.baseColor = .init(tint: .white) }
            for (j, m) in ([a, b] as [any RealityKit.Material]).enumerated() {
                let e = ModelEntity(mesh: .generatePlane(width: 0.7, height: 0.9), materials: [m])
                e.position = [Float(i) * 0.8 - 1.2, Float(1 - j), 0]
                swatches.addChild(e)
            }
        }
    }
}
struct DemoView: View {
    @Environment(AppModel.self) private var model
    let n = Int(ProcessInfo.processInfo.environment["OTHERS"] ?? "3") ?? 3
    @Environment(\\.openImmersiveSpace) private var openImmersiveSpace
    @Environment(\\.dismissWindow) private var dismissWindow
    func mb() -> Int { var i = task_vm_info_data_t(); var n = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / 4); _ = withUnsafeMutablePointer(to: &i) { p in p.withMemoryRebound(to: integer_t.self, capacity: Int(n)) { task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &n) } }; return Int(i.phys_footprint >> 20) }
    func mark(_ s0: String) { let s = s0 == "end" ? s0 : "\\(s0)\\(n)-\\(mb())MB"; try? s.write(to: URL.documentsDirectory.appending(path: "shot"), atomically: true, encoding: .utf8) }
    func shot(_ s: String) async { mark(s); let f = URL.documentsDirectory.appending(path: "shot"); for _ in 0..<600 { if !FileManager.default.fileExists(atPath: f.path) { return }; await nap(0.1) } }
    func nap(_ s: Double) async { try? await Task.sleep(for: .seconds(s)) }
    var body: some View {
        Form { RaceSection(racing: model.racing, room: model.together.status); RoomSection(model: model, room: model.together) }
        .onAppear { guard !Demo.begun else { return }; Demo.begun = true; Task { @MainActor in
            model.racing.others = n; model.racing.mixed = true; model.racing.start = "one"
            model.choose(boat: "mono25")
            await nap(5)
            if case .opened = await openImmersiveSpace(id: "aboard") { model.aboard = true } else { mark("no-space") }
            await nap(25); model.startSailing(); await nap(4); model.racing.begin(); await nap(4); await shot("panel")
            Task { while true { if let k = Demo.follow { Demo.at = where_(k) }; if Demo.home == nil { Demo.home = where_(9) }; await nap(0.05) } }
            dismissWindow(id: "panel"); await nap(3); await shot("helm")
            Demo.follow = 7; Demo.off = 14; await nap(3); await shot("own")
            Demo.follow = 8; Demo.off = 12; await nap(3); await nap(0.1)
            Demo.follow = 9; Demo.off = 16; await nap(3); await shot("signal")
            if n > 0 { Demo.follow = 0; Demo.off = 20; await nap(3); await shot("other"); Demo.follow = 1; Demo.off = 0; await nap(3); await shot("fleet") }
            await nap(15); Demo.follow = 9; Demo.off = 16; await nap(3); await shot("late"); Demo.follow = 7; Demo.off = 14; await nap(3); await shot("ownlate"); mark("end")
        } }
    }
    func where_(_ k: Int) -> SIMD3<Float>? {
        if k == 7 { return Demo.mine }
        if k == 9 { return model.physics.raceView()?.boat }
        if k == 8 { return model.physics.raceView()?.buoys[0].at }
        let n = model.physics.otherBoats().count; let now = model.physics.othersNow(n); return k < now.count ? now[k].origin : nil
    }
}
''')
