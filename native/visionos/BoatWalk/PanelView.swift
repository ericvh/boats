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
        NavigationStack {
            Group {
                if model.sailing { SailingMenu { appPage } } else { moored }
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

    /// Ashore, or aboard on the mooring: pick a boat, look round her, and set the weather to cast off into.
    private var moored: some View {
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
                aboardAndModel
            }
            if model.aboard && model.canSail {
                sailSection
                WeatherSection()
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
                    HStack {
                        Button("Turn left", systemImage: "arrow.counterclockwise") { model.move(.turn(-30)) }
                        Button("Turn right", systemImage: "arrow.clockwise") { model.move(.turn(30)) }
                        Spacer()
                        Button(model.sitting ? "Stand" : "Sit", systemImage: model.sitting ? "figure.stand" : "figure.seated.side.right") { model.move(.sit(!model.sitting)) }
                    }
                    .buttonStyle(.bordered)
                    .disabled(!model.aboard)
                } header: {
                    Text("Places")
                } footer: {
                    Text(!model.aboard ? "Go aboard to stand in these places."
                         : "Or pinch while looking at any deck or floor: a line shows where you'd go. Pinch the ring, or Go here, to go. Sit puts you on the seat, berth or deck under your head, at the height of your own chair. A paired game controller walks you about with its left stick and turns you with its right.")
                }
            }
            PadsSection()
            if model.aboard { TimingSection() }
            status
        }
    }

    /// The last page of the menu while she sails: what the web page's menu has nothing of.
    private var appPage: some View {
        Form {
            Section { aboardAndModel }
            AboutSection()
            Section("Working her by hand") {
                Text("Pinch the wheel or tiller and move your hand sideways to steer; let go and the pilot holds her on that wind. Flick it hard over the way she turns to tack (or gybe) and let go, and the pilot takes her through onto the other side. Pinch a winch handle and crank it clockwise to sheet in, the other way to ease. Pinch the traveller car and slide it to leeward to let it down, to the middle to pull it up. Pinch a headsail car and slide it forward to deepen the headsail and close its leech, aft to flatten it and open the leech.")
                    .font(.callout)
            }
            PadsSection()
            TimingSection()
            Section {
                Text(String(format: "The menus, the boat, wind, waves, crew and pilot are the web simulator's own, run in JavaScriptCore: %.2f ms a frame.", model.physicsMs))
                    .font(.footnote).foregroundStyle(.secondary)
            }
            status
        }
    }

    private var aboardAndModel: some View {
        HStack {
            Button(model.aboard ? "Leave the boat" : "Go aboard") {
                Task { await toggleAboard() }
            }
            .buttonStyle(.borderedProminent)
            Button(model.modelShown ? "Put the model away" : "Model on the table") {
                if model.modelShown { dismissWindow(id: "model") } else { openWindow.model() }
            }
            .buttonStyle(.bordered)             // in a Form row, buttons without a style share one tap
        }
    }

    @ViewBuilder private var status: some View {
        if !model.status.isEmpty {
            Section { Text(model.status).font(.footnote).foregroundStyle(.secondary) }
        }
    }

    @ViewBuilder private var sailSection: some View {
        @Bindable var model = model
        Section {
            HStack {
                Button("Cast off and sail") { model.startSailing() }
                    .buttonStyle(.borderedProminent)
                Spacer()
                Picker("Wind", selection: Binding(get: { model.windKnots }, set: { model.setWind($0) })) {
                    // the web page's, and whatever it was left at
                    ForEach(Array(Set([5, 8, 12, 16, 20, 25, 32, 40, 50, model.windKnots])).sorted(), id: \.self) { Text("\(Int($0)) kn").tag($0) }
                }
                .pickerStyle(.menu)
            }
            Picker("Sea", selection: Binding(get: { model.seaKind }, set: { model.setSea($0) })) {
                ForEach(AppModel.seas, id: \.0) { Text($0.1).tag($0.0) }
            }
            .pickerStyle(.segmented)
            Toggle("Sail among the made-up islands, with shallows to anchor in and moorings", isOn: $model.islands)
                .font(.callout)
            Toggle("Heel with the boat: she keeps still round you and the horizon tilts. Off, the horizon stays level", isOn: $model.heelWithBoat)
                .font(.callout)
            Toggle("Steering bar: steer in front of you, where the headset can see your hand", isOn: $model.helmBar)
                .font(.callout)
            Toggle("Sound: the wind in the rig, the water along her, flogging sails, winches", isOn: $model.soundOn)
                .font(.callout)
            Toggle("Readout: her numbers on the bar low in front of you, away from her screens", isOn: $model.readoutOn)
                .font(.callout)
        } header: {
            Text("Sail")
        } footer: {
            Text("The boat, wind, waves, crew and pilot are the web simulator's own, and so is the menu that is here once she sails. The sea is how far the wind has blown over open water; the waves build or die down over a minute or so.")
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
