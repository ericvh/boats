import SwiftUI

/// The window: pick a boat, go aboard, and jump between her places.
struct PanelView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.openImmersiveSpace) private var openImmersiveSpace
    @Environment(\.dismissImmersiveSpace) private var dismissImmersiveSpace
    @Environment(\.openWindow) private var openWindow
    @Environment(\.dismissWindow) private var dismissWindow
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        @Bindable var model = model
        NavigationStack {
            Form {
                Section {
                    Picker("Boat", selection: Binding(get: { model.boatID }, set: { model.choose(boat: $0) })) {
                        ForEach(model.harbor) { group in
                            Section(group.name) { ForEach(group.boats) { Text($0.name).tag($0.id) } }
                        }
                    }
                    NavigationLink { HarborView() } label: {
                        LabeledContent("My harbor", value: "\(model.boats.count - model.boats.count(where: { model.notInHarbor.contains($0.id) })) of \(model.boats.count) boats")
                    }
                    HStack {
                        Button(model.aboard ? "Leave the boat" : "Go aboard") {
                            Task { await toggleAboard() }
                        }
                        .buttonStyle(.borderedProminent)
                        Button(model.modelShown ? "Put the model away" : "Model on the table") {
                            if model.modelShown { dismissWindow(id: "model") } else { openWindow.model() }
                        }
                            .buttonStyle(.bordered)     // in a Form row, buttons without a style share one tap
                    }
                }
                if model.aboard && model.canSail {
                    sailSection
                    if !model.following { WeatherSection() }
                    if model.sailing {
                        EnginesAndBoards()
                        RoomSection(model: model, room: model.together)
                        RaceSection(racing: model.racing, room: model.together.status)
                    }
                }
                AboutSection()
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
                        Text(!model.aboard ? "Go aboard to stand in these places."
                             : model.sailing ? "While she sails, only these buttons move you: pinching the deck doesn't."
                             : "Or pinch while looking at any deck or floor: a line shows where you'd go. Pinch the ring, or Go here, to go.")
                    }
                }
                if model.aboard { TimingSection() }
                if !model.status.isEmpty {
                    Section { Text(model.status).font(.footnote).foregroundStyle(.secondary) }
                }
            }
            .navigationTitle("Boat Walk")
            .toolbar {
                // out of the way while you're aboard; a pinch on the bar low in front of you brings it back
                if model.aboard {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button("Hide the panel", systemImage: "rectangle.on.rectangle.slash") { dismissWindow(id: "panel") }
                            .help("Hide the panel; pinch the bar low in front of you to bring it back")
                    }
                }
            }
        }
        .onAppear { model.panelShown = true }
        // the last window closed isn't taken away, only put in the background, with no onDisappear
        .onChange(of: scenePhase) { _, phase in model.panelShown = phase != .background }
        .onDisappear { model.panelShown = false }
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
                    ForEach([6.0, 10, 14, 18, 24, 30], id: \.self) { Text("\(Int($0)) kn").tag($0) }
                }
                .pickerStyle(.menu)
            }
            Picker("Sea", selection: Binding(get: { model.seaKind }, set: { model.setSea($0) })) {
                ForEach(AppModel.seas, id: \.0) { Text($0.1).tag($0.0) }
            }
            .pickerStyle(.segmented)
            Toggle("Heel with the boat: she keeps still round you and the horizon tilts. Off, the horizon stays level", isOn: $model.heelWithBoat)
                .font(.callout)
            Toggle("Steering bar: steer in front of you, where the headset can see your hand", isOn: $model.helmBar)
                .font(.callout)
            Toggle("Sound: the wind in the rig, the water along her, flogging sails, winches", isOn: $model.soundOn)
                .font(.callout)
            Toggle("Readout: her numbers on the bar low in front of you, away from her screens", isOn: $model.readoutOn)
                .font(.callout)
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
                Picker("Headsail", selection: Binding(get: { model.sailChoice }, set: { model.setSail($0) })) {
                    Text("Crew picks").tag(-2)
                    Text("None").tag(-1)
                    ForEach(Array(model.headsails.enumerated()), id: \.offset) { i, name in Text(name).tag(i) }
                }
                Picker("Trim", selection: Binding(get: { model.crewTrims }, set: { model.trimByCrew($0) })) {
                    Text("Crew trims").tag(true)
                    Text("I trim").tag(false)
                }
                .pickerStyle(.segmented)
                if !model.crewTrims {
                    sheetRow("Mainsheet", "main", out: r.mainSheet, luff: r.mainLuff, stall: r.mainStall)
                    if r.headsail >= 0 { sheetRow("Headsail sheet", "jib", out: r.jibSheet, luff: r.jibLuff, stall: r.jibStall) }
                    if r.headsail >= 0 {
                        HStack {
                            Text("Headsail cars")
                            Text(r.lead > 0.05 ? String(format: "%.0f%% forward", r.lead * 100) : r.lead < -0.05 ? String(format: "%.0f%% aft", -r.lead * 100) : "in the middle")
                                .monospacedDigit().foregroundStyle(.secondary)
                            Spacer()
                            Button("Aft") { model.lead(by: -0.1) }.buttonStyle(.bordered)
                            Button("Forward") { model.lead(by: 0.1) }.buttonStyle(.bordered)
                        }
                    }
                    if model.carMax > 0 {
                        HStack {
                            Text("Traveller")
                            Text(String(format: "%.0f° down", r.car)).monospacedDigit().foregroundStyle(.secondary)
                            Spacer()
                            Button("Down") { model.traveller(by: 2) }.buttonStyle(.bordered)
                            Button("Up") { model.traveller(by: -2) }.buttonStyle(.bordered)
                        }
                    }
                }
                if !model.hint.isEmpty {
                    Label(model.hint, systemImage: "exclamationmark.bubble").font(.callout)
                }
            }
        } header: {
            Text("Sail")
        } footer: {
            if model.sailing {
                Text(String(format: "Pinch the wheel or tiller and move your hand sideways to steer; let go and the pilot holds her on that wind. Flick it hard over the way she turns to tack (or gybe) and let go, and the pilot takes her through onto the other side. Pinch a winch handle and crank it clockwise to sheet in, the other way to ease. Pinch the traveller car and slide it to leeward to let it down, to the middle to pull it up. Pinch a headsail car and slide it forward to deepen the headsail and close its leech, aft to flatten it and open the leech. The web simulator's physics, run in JavaScriptCore: %.2f ms a frame.", model.physicsMs))
            } else {
                Text("The boat, wind, waves, crew and pilot are the web simulator's own. The sea is how far the wind has blown over open water; the waves build or die down over a minute or so.")
            }
        }
    }

    /// One sheet: how far it's let out, how the sail is drawing, and buttons to ease or trim it (the winch handles aboard do the same).
    private func sheetRow(_ label: String, _ which: String, out: Double, luff: Double, stall: Double) -> some View {
        HStack {
            Text(label)
            Text(String(format: "%.0f°", out)).monospacedDigit().foregroundStyle(.secondary)
            Text(luff > 0.35 ? "luffing" : stall > 0.35 ? "stalled" : "drawing")
                .font(.footnote).foregroundStyle(luff > 0.35 || stall > 0.35 ? .orange : .green)
            Spacer()
            Button("Ease") { model.sheet(which, by: 3) }.buttonStyle(.bordered)
            Button("Trim") { model.sheet(which, by: -3) }.buttonStyle(.bordered)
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
