import SwiftUI

/// The Together page's part for voice and the radio.
struct VoiceRows: View {
    @Bindable var voice: VoiceModel

    var body: some View {
        if let s = voice.status {
            Text(s.state == "off" ? "Voice: boats nearby hear you from where you lie, fainter the further off, and the radio reaches everyone. Voices go straight from one to another, so the others here could learn your internet address."
                 : s.state == "on" ? "\(s.air.isEmpty || s.talking ? s.text : s.air). Hold Radio to talk to everyone, or tap it to start and again to stop." : s.text)
                .font(.callout).foregroundStyle(.secondary)
            if s.state == "off" {
                Button("Turn voice on") { voice.start() }.buttonStyle(.bordered)
            } else {
                Toggle("Nearby boats hear me", isOn: $voice.open).disabled(!s.mic)
                HStack {
                    Button { voice.tap() } label: { Label("Radio", systemImage: s.talking ? "mic.fill" : "dot.radiowaves.left.and.right") }
                        .buttonStyle(Held(on: s.talking) { voice.press($0) })
                        .disabled(!s.mic)
                        .accessibilityAction { voice.talk(!s.talking) }
                    Button("Turn voice off") { voice.stop() }.buttonStyle(.bordered)
                }
                .onDisappear { voice.press(false) }          // the page has gone from under the hand that held it
            }
        }
    }
}

/// A button that says when it goes down and up, besides being tapped.
private struct Held: ButtonStyle {
    @Environment(\.isEnabled) private var enabled
    let on: Bool
    let press: (Bool) -> Void

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline)
            .padding(.horizontal, 24)
            .frame(minHeight: 56)
            .background(on ? AnyShapeStyle(Color.red) : AnyShapeStyle(Color.accentColor.opacity(0.45)), in: .capsule)
            .contentShape(.hoverEffect, .capsule)
            .hoverEffect()
            .opacity(!enabled ? 0.4 : configuration.isPressed ? 0.7 : 1)
            .onChange(of: configuration.isPressed) { _, down in press(down) }
    }
}
