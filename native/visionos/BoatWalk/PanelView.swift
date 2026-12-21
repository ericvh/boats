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
