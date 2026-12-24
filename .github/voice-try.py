"""Temporary: patch the app, in the runner only, to go aboard, sail, join a room and turn voice on by itself, saying how it goes in Documents/how and taking orders from Documents/do."""
from pathlib import Path
B = Path('native/visionos/BoatWalk')
def ed(p, a, b):
    s = (B / p).read_text(); assert s.count(a) == 1, (p, a); (B / p).write_text(s.replace(a, b))
ed('BoatWalkApp.swift', "PanelView()\n                .environment(model)", "DemoView()\n                .environment(model)")
ed('Together.swift', '["name": name, "allow": allow] as [String: Any], ids]', '["name": name, "allow": allow, "relay": "ws://127.0.0.1:8787"] as [String: Any], ids]')
ed('../project.yml', "        CFBundleDisplayName: Boat Walk\n", "        CFBundleDisplayName: Boat Walk\n        NSAppTransportSecurity: { NSAllowsLocalNetworking: true, NSAllowsArbitraryLoads: true }\n")
ed('Voice.swift', "            out[i] = min(max(x * level, -1), 1)\n        }\n", "            out[i] = min(max(x * level, -1), 1)\n            if evened { Probe.radio = max(Probe.radio, abs(out[i])) } else { Probe.near = max(Probe.near, abs(out[i])) }\n        }\n")
ed('Voice.swift', "        guard n > 0, channels > 0 else { return }\n", "        guard n > 0, channels > 0 else { return }\n        Probe.format = \"\\(b.format)\"; Probe.taps += 1\n")
ed('Voice.swift', "    func read(into out: UnsafeMutablePointer<Float>, _ n: Int) -> Bool {\n", "    func read(into out: UnsafeMutablePointer<Float>, _ n: Int) -> Bool {\n        Probe.reads += 1; Probe.block = n\n")
ed('Voice.swift', "do { try exchange.recording(true); return true } catch { return false }", "do { try exchange.recording(true); return true } catch { Probe.trouble = \"\\(error)\"; return false }")
ed('Voice.swift', "                done(ready)\n", "                Probe.allowed = allowed; done(ready)\n")
(B / 'Demo.swift').write_text('''
import SwiftUI
import AVFAudio
enum Probe { nonisolated(unsafe) static var near: Float = 0, radio: Float = 0, format = "", taps = 0, reads = 0, block = 0, trouble = "", allowed = false }
struct DemoView: View {
    @Environment(AppModel.self) private var model
    @Environment(\\\\.openImmersiveSpace) private var openImmersiveSpace
    @State private var begun = false
    func nap(_ s: Double) async { try? await Task.sleep(for: .seconds(s)) }
    var body: some View {
        Form { RoomSection(model: model, room: model.together) }
        .onAppear { guard !begun else { return }; begun = true; Task { @MainActor in
            model.together.name = "Vic"; model.choose(boat: "mono25")
            await nap(3); var stage = "aboard"
            if case .opened = await openImmersiveSpace(id: "aboard") { model.aboard = true } else { stage = "no-space" }
            await nap(12); model.startSailing(); await nap(3)
            model.together.join(ProcessInfo.processInfo.environment["ROOM"] ?? "", model); stage = model.together.problem.isEmpty ? "joined" : model.together.problem
            let how = URL.documentsDirectory.appending(path: "how"), todo = URL.documentsDirectory.appending(path: "do")
            while true {
                await nap(0.25)
                if let s = try? String(contentsOf: todo, encoding: .utf8) {
                    try? FileManager.default.removeItem(at: todo); let v = model.together.voice
                    switch s.trimmingCharacters(in: .whitespacesAndNewlines) { case "start": v.start(); case "stop": v.stop(); case "talk": v.talk(true); case "hush": v.talk(false); case "shut": v.open = false; case "open": v.open = true; case "boat": model.choose(boat: "cruisingcat51"); case "leave": model.together.leave(model); default: break }
                    Probe.near = 0; Probe.radio = 0
                }
                let s = model.together.voice.status, r = model.together.status
                let d: [String: Any] = ["stage": stage, "problem": model.together.problem, "room": r?.room ?? "", "joining": r?.joining ?? false, "sailors": (r?.boats ?? []).map { "\\\\($0.id) \\\\($0.name) \\\\($0.text)" },
                    "state": s?.state ?? "", "text": s?.text ?? "", "air": s?.air ?? "", "mic": s?.mic ?? false, "talking": s?.talking ?? false, "quiet": s?.quiet ?? false, "boats": (s?.boats ?? [:]).map { "\\\\($0.key) \\\\($0.value)" },
                    "near": Probe.near, "radio": Probe.radio, "format": Probe.format, "taps": Probe.taps, "reads": Probe.reads, "block": Probe.block, "trouble": Probe.trouble, "allowed": Probe.allowed, "error": model.physics.error ?? "",
                    "session": "\\\\(AVAudioSession.sharedInstance().category.rawValue) in \\\\(AVAudioSession.sharedInstance().currentRoute.inputs.count) out \\\\(AVAudioSession.sharedInstance().currentRoute.outputs.count)"]
                if let j = try? JSONSerialization.data(withJSONObject: d) { try? j.write(to: how, options: .atomic) }
            }
        } }
    }
}
'''.replace('\\\\', '\\'))
