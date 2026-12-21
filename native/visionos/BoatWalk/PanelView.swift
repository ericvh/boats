import SwiftUI

/// The window: pick a boat, go aboard, and jump between her places.
struct PanelView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.openImmersiveSpace) private var openImmersiveSpace
    @Environment(\.dismissImmersiveSpace) private var dismissImmersiveSpace
    @Environment(\.openWindow) private var openWindow

    var body: some View {
        @Bindable var model = model
        NavigationStack {
            Form {
                Section {
                    Picker("Boat", selection: Binding(get: { model.boatID }, set: { model.choose(boat: $0) })) {
                        ForEach(model.boats) { Text($0.name).tag($0.id) }
                    }
                    HStack {
                        Button(model.aboard ? "Leave the boat" : "Go aboard") {
                            Task { await toggleAboard() }
                        }
                        .buttonStyle(.borderedProminent)
                        Button("Model on the table") { openWindow(id: "model") }
                            .buttonStyle(.bordered)     // in a Form row, buttons without a style share one tap
                    }
                }
                if model.aboard && model.canSail {
                    sailSection
                }
                if let boat = model.boat, !boat.places.isEmpty {
                    Section {
                        LazyVGrid(columns: [GridItem(.adaptive(minimum: 140))], spacing: 10) {
                            ForEach(boat.places) { place in
                                Button(place.label) { model.stand(at: place.id) }
                                    .buttonStyle(.bordered)
                                    .tint(place.id == model.placeID ? .accentColor : nil)
                                    .disabled(!model.aboard)
                            }
                        }
                    } header: {
                        Text("Places")
                    } footer: {
                        Text(model.aboard ? "Or pinch while looking at any deck or floor to stand there." : "Go aboard to stand in these places.")
                    }
                }
                if !model.status.isEmpty {
                    Section { Text(model.status).font(.footnote).foregroundStyle(.secondary) }
                }
            }
            .navigationTitle("Boat Walk")
        }
    }

    @ViewBuilder private var sailSection: some View {
        @Bindable var model = model
        Section {
            HStack {
                Button(model.sailing ? "Back to the mooring" : "Cast off and sail") {
                    if model.sailing { model.stopSailing() } else { model.startSailing() }
                }
                .buttonStyle(.borderedProminent)
                Spacer()
                Picker("Wind", selection: Binding(get: { model.windKnots }, set: { model.setWind($0) })) {
                    ForEach([6.0, 10, 14, 18, 24], id: \.self) { Text("\(Int($0)) kn").tag($0) }
                }
                .pickerStyle(.menu)
            }
            Picker("Sea", selection: Binding(get: { model.seaKind }, set: { model.setSea($0) })) {
                ForEach(AppModel.seas, id: \.0) { Text($0.1).tag($0.0) }
            }
            .pickerStyle(.segmented)
            if model.sailing {
                let r = model.readout
                Text(String(format: "%.1f kn · %.0f° to the wind (%@) · heel %.0f° · wind %.0f kn · waves %.1f m",
                            r.bsp, abs(r.twa), r.twa < 0 ? "port" : "starboard", abs(r.heel), r.tws, model.waveHeight))
                    .font(.callout.monospacedDigit())
                Picker("Helm", selection: Binding(get: { model.handHelm }, set: { model.takeHelm($0) })) {
                    Text("Pilot holds the wind").tag(false)
                    Text("I steer").tag(true)
                }
                .pickerStyle(.segmented)
                if model.handHelm {
                    HStack {
                        Text("Port").font(.footnote)
                        Slider(value: $model.wheel, in: -1...1)
                        Text("Starboard").font(.footnote)
                        Button("Centre") { model.wheel = 0 }.buttonStyle(.bordered)
                    }
                } else {
                    HStack {
                        Button("Come up 10°") { model.physics.nudge(-10) }.buttonStyle(.bordered)
                        Button("Bear away 10°") { model.physics.nudge(10) }.buttonStyle(.bordered)
                        Button("Tack or gybe") { model.physics.tack() }.buttonStyle(.bordered)
                    }
                }
            }
        } header: {
            Text("Sail")
        } footer: {
            if model.sailing {
                Text(String(format: "The web simulator's physics, run in JavaScriptCore: %.2f ms a frame.", model.physicsMs))
            } else {
                Text("The boat, wind, waves, crew and pilot are the web simulator's own. The sea is how far the wind has blown over open water; the waves build or die down over a minute or so.")
            }
        }
    }

    private func toggleAboard() async {
        if model.aboard {
            await dismissImmersiveSpace()
            model.aboard = false
        } else {
            switch await openImmersiveSpace(id: "aboard") {
            case .opened: model.aboard = true
            default: model.status = "Could not open the immersive view."
            }
        }
    }
}
