import SwiftUI

/// The panel's part for sailing with other people: open a room and hand over the way in, or join one, and see who is there.
struct RoomSection: View {
    let model: AppModel
    @Bindable var room: TogetherModel
    @State private var code = ""

    var body: some View {
        Section {
            TextField("Your name, as the others see it", text: $room.name).autocorrectionDisabled()
            if let s = room.status { inside(s) } else { outside }
            if !room.problem.isEmpty { Text(room.problem).font(.callout).foregroundStyle(.orange) }
        } header: {
            Text("Sailing together")
        } footer: {
            Text("Up to ten boats, in this app or in a browser. Whoever has been in the room longest sets the wind and lays the races; what a race allows is on the Race page. The others are sent your name, your boat and where she is, and anyone with the code can come in.")
        }
    }

    @ViewBuilder private var outside: some View {
        Button("Open a room") { room.join("", model) }.buttonStyle(.borderedProminent)
        HStack {
            TextField("A room's code, or the link to it", text: $code).autocorrectionDisabled().textInputAutocapitalization(.never).onSubmit(enter)
            Button("Join", action: enter).buttonStyle(.bordered).disabled(code.isEmpty)
        }
    }

    private func enter() {
        guard !code.isEmpty else { return }
        room.join(code, model)
        if room.problem.isEmpty { code = "" }
    }

    /// How it is with the voice from another boat, if there is one.
    private func how(_ id: Int) -> String {
        switch room.voice.status?.boats[id] {
        case "calling": ", voice on its way"
        case "direct": ", voice on"
        case "relayed": ", voice on through the TURN server"
        default: ""
        }
    }

    private func aboardText(_ s: RoomStatus) -> String {
        var text: String = "You are crew on \(s.skipper)\u{2019}s boat. Steer, trim and reef as you would your own."
        if !s.helm.isEmpty { text += " \(s.helm)." }
        return text
    }

    @ViewBuilder private func inside(_ s: RoomStatus) -> some View {
        LabeledContent("Room") { Text(s.room).font(.body.monospaced()).textSelection(.enabled) }
        if s.joining {
            Label("Joining", systemImage: "antenna.radiowaves.left.and.right").foregroundStyle(.secondary)
        } else {
            Text(s.host ? "You set the wind and lay the races." : "\(s.leader) sets the wind and lays the races.").font(.callout).foregroundStyle(.secondary)
            ForEach(s.boats) { b in
                HStack {
                    Text(b.name)
                    Spacer()
                    Text(b.text + how(b.id)).monospacedDigit().foregroundStyle(.secondary)
                    if s.crew.contains(where: { $0.id == b.id }) {
                        Button("Put ashore") { room.putAshore(b.id) }.buttonStyle(.bordered)
                    } else if !s.aboard {
                        if b.takes && !s.asking { Button("Go aboard as crew") { room.goAboard(b.id, model) }.buttonStyle(.bordered) }
                        Button("Go alongside") { model.physics.alongside(b.id) }.buttonStyle(.bordered)
                    }
                }
            }
            if s.aboard {
                Text(aboardText(s)).font(.callout).foregroundStyle(.secondary)
                Button("Back to my own boat") { room.backToMine() }.buttonStyle(.bordered)
            } else if s.asking {
                Label("Going aboard", systemImage: "figure.sailing").foregroundStyle(.secondary)
            } else {
                Toggle("Friends may come aboard as crew", isOn: $room.takesCrew)
                if !s.helm.isEmpty { Text(s.helm + ".").font(.callout).foregroundStyle(.secondary) }
            }
            VoiceRows(voice: room.voice)
        }
        HStack {
            ShareLink("Invite", item: s.link)
            Button("Leave the room") { room.leave(model) }.buttonStyle(.bordered)
        }
    }
}
