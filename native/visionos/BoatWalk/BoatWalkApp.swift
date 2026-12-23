import SwiftUI

@main
struct BoatWalkApp: App {
    @State private var model = AppModel()
    @State private var immersion: ImmersionStyle = .full

    var body: some Scene {
        // Each window has one value, always the same, so opening it again brings back the one there is.
        WindowGroup(id: "panel", for: String.self) { _ in
            PanelView()
                .environment(model)
        } defaultValue: { "panel" }
        .defaultSize(width: 820, height: 720)            // room for the menu while she sails (SailingMenu.swift)

        // The boat on the table: the whole of her, small enough to walk round.
        WindowGroup(id: "model", for: String.self) { _ in
            ModelVolume()
                .environment(model)
        } defaultValue: { "model" }
        .windowStyle(.volumetric)
        .defaultSize(width: CGFloat(ModelVolume.size.x), height: CGFloat(ModelVolume.size.y), depth: CGFloat(ModelVolume.size.z), in: .meters)
        .neverFirst()

        // Aboard at true scale, with the sea and the sky all round.
        ImmersiveSpace(id: "aboard") {
            AboardView()
                .environment(model)
        }
        .immersionStyle(selection: $immersion, in: .full)
    }
}

extension OpenWindowAction {
    func panel() { callAsFunction(id: "panel", value: "panel") }
    func model() { callAsFunction(id: "model", value: "model") }
}

extension Scene {
    /// Not a window for the app to open on, nor to come back to from last time. Before visionOS 26 the window has to see
    /// to it itself (ModelVolume.bringPanel).
    func neverFirst() -> some Scene {
        if #available(visionOS 26.0, *) {
            return restorationBehavior(.disabled).defaultLaunchBehavior(.suppressed)
        }
        return self
    }
}
