import SwiftUI

/// The panel's part for other boats and racing, as the web page's Race page has it: how many boats sail with you, the race to lay,
/// and once one is on, how it goes and what the committee can be asked to do.
struct RaceSection: View {
    @Bindable var racing: RaceModel
    let room: RoomStatus?                      // the people you sail with, or nil

    var body: some View {
        Section {
            if room == nil {
                Picker("Other boats", selection: $racing.others) {
                    Text("None").tag(0)
                    ForEach(1...RaceModel.most, id: \.self) { Text("\($0)").tag($0) }
                }
            }
            if room == nil, racing.others > 0 {
                Picker("Which", selection: $racing.mixed) {
                    Text("The same as yours").tag(false)
                    Text("A mixture").tag(true)
                }
                .pickerStyle(.segmented)
            }
            if !racing.said.isEmpty {
                Label(racing.said, systemImage: "megaphone").font(.callout)
            }
            if let s = racing.status { race(s) }
            if let room, !room.host {
                if room.declined { Button("Join the race again") { racing.ask("join") }.buttonStyle(.borderedProminent) }
                if racing.status == nil, !room.declined { Text("\(room.leader) lays the course for everyone.").font(.callout).foregroundStyle(.secondary) }
            } else if racing.status == nil || racing.status?.over == true { card }
            Toggle("Aids: a beam over the next mark, a band along the line", isOn: $racing.aids).font(.callout)
        } header: {
            Text(room == nil ? "Other boats and racing" : "Racing")
        } footer: {
            Text(room != nil ? "One course for everyone in the room. Whoever is in the wrong when two boats touch owes two turns, or is out if there was damage." : "The other boats sail on the same physics, wind and waves as yours, and keep to the racing rules: whoever is in the wrong when two touch owes two turns, or is out if there was damage. Changing the other boats takes a race away.")
        }
    }

    @ViewBuilder private func race(_ s: RaceStatus) -> some View {
        Text(s.text).font(.headline.monospacedDigit())
        ForEach(Array(s.order.enumerated()), id: \.element.id) { i, r in
            HStack {
                Text("\(i + 1)").monospacedDigit().foregroundStyle(.secondary)
                Text(r.name).fontWeight(r.me ? .semibold : .regular)
                Spacer()
                Text(r.text).monospacedDigit().foregroundStyle(.secondary)
            }
            .font(.callout)
        }
        if !s.legs.isEmpty { Text(s.legs).font(.footnote).foregroundStyle(.secondary) }
        if !s.over {
            Text([s.course, s.bias, s.flags.isEmpty ? "" : "Flags up: \(s.flags)."].filter { !$0.isEmpty }.joined(separator: " "))
                .font(.footnote).foregroundStyle(.secondary)
        }
        if let last = s.log.last { Text("Last: \(last)").font(.footnote).foregroundStyle(.secondary) }
        HStack {
            if !s.over, s.runs {
                if s.postponed {
                    Button("Take AP down") { racing.ask("resume") }.buttonStyle(.borderedProminent)
                } else if s.before {
                    Button("Next signal") { racing.ask("skip") }.buttonStyle(.bordered).disabled(!s.canSkip)
                    Button("Postpone") { racing.ask("postpone") }.buttonStyle(.bordered)
                } else {
                    Button("Abandon") { racing.ask("abandon") }.buttonStyle(.bordered)
                }
            }
            Button(s.runs ? "Take the course away" : "Leave the race") { racing.ask("stop") }.buttonStyle(.bordered)
        }
    }

    @ViewBuilder private var card: some View {
        Picker("Course", selection: $racing.card) { ForEach(racing.choices.cards) { Text("\($0.id): \($0.name)").tag($0.id) } }
        Picker("Length of the beat", selection: $racing.beat) { ForEach(racing.choices.beats) { Text($0.name).tag($0.id) } }
        Picker("Starting sequence", selection: $racing.start) { ForEach(racing.choices.starts) { Text($0.name).tag($0.id) } }
        if racing.start != "three" {               // made with sounds alone, it has no flags
            Picker("Preparatory flag", selection: $racing.prep) { ForEach(racing.choices.preps) { Text("\($0.name): \($0.means)").tag($0.id) } }
        }
        Button(racing.status == nil ? "Race" : "Race again") { racing.begin() }.buttonStyle(.borderedProminent)
    }
}

/// The race in a line or two in front of you while you sail: the countdown or the next mark, and what was last said.
struct RaceLine: View {
    let racing: RaceModel

    var body: some View {
        VStack(spacing: 4) {
            if let s = racing.status { Text(s.text).font(.system(size: 17, weight: .semibold).monospacedDigit()) }
            if !racing.said.isEmpty { Text(racing.said).font(.system(size: 14)).multilineTextAlignment(.center) }
        }
        .frame(maxWidth: 460)
        .padding(.horizontal, 14).padding(.vertical, 8)
        .glassBackgroundEffect()
        .opacity(racing.status == nil && racing.said.isEmpty ? 0 : 1)
    }
}
