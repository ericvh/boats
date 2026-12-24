import SwiftUI

/// The radio's button, beside Menu while you're in a room: hold it to talk to everyone. With voice off it turns voice on.
struct RadioButton: View {
    let voice: VoiceModel
    @GestureState private var down = false             // goes back to false however the pinch ends

    var body: some View {
        if let s = voice.status {
            Label(title(s), systemImage: s.talking ? "mic.fill" : s.air.isEmpty ? "dot.radiowaves.left.and.right" : "speaker.wave.2.fill")
                .font(.system(size: 17, weight: .semibold))
                .foregroundStyle(s.talking ? Color.red : s.air.isEmpty ? Color.primary : Color.green)
                .padding(.horizontal, 16).padding(.vertical, 12)
                .contentShape(.capsule)
                .hoverEffect()
                .gesture(DragGesture(minimumDistance: 0).updating($down) { _, on, _ in on = true })
                .onChange(of: down) { _, on in voice.talk(on) }
                .onDisappear { voice.talk(false) }
                .glassBackgroundEffect(in: .capsule)
                .accessibilityAddTraits(.isButton)
                .accessibilityAction { if s.state == "off" { voice.start() } else { voice.talk(!s.talking) } }
        }
    }

    private func title(_ s: VoiceStatus) -> String {
        switch s.state {
        case "on": s.air.isEmpty ? "Hold: radio" : s.air
        case "asking": "Asking for the microphone"
        default: "Radio"
        }
    }
}

/// The room's part for voice, on the panel.
struct VoiceRows: View {
    @Bindable var voice: VoiceModel

    var body: some View {
        if let s = voice.status {
            Text(s.state == "off" ? "Voice: boats nearby hear you from where you lie, fainter the further off, and the radio reaches everyone. Voices go straight from one to another, so the others here could learn your internet address." : s.text)
                .font(.callout).foregroundStyle(.secondary)
            if s.state == "off" {
                Button("Turn voice on") { voice.start() }.buttonStyle(.bordered)
            } else {
                Toggle("Nearby boats hear me", isOn: $voice.open).disabled(!s.mic)
                HStack {
                    // to start and again to stop: a list would take a pinch held on it for scrolling
                    Button(s.talking ? "Off the radio" : "On the radio") { voice.talk(!s.talking) }.disabled(!s.mic)
                    Button("Turn voice off") { voice.stop() }
                }
                .buttonStyle(.bordered)
            }
        }
    }
}
