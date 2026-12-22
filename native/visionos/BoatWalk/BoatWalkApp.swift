import SwiftUI

@main
struct BoatWalkApp: App {
    @State private var model = AppModel()
    @State private var immersion: ImmersionStyle = .full

    var body: some Scene {
        WindowGroup(id: "panel") {
            PanelView()
                .environment(model)
        }
        .defaultSize(width: 520, height: 640)

        // The boat on the table: the whole of her, small enough to walk round.
        WindowGroup(id: "model") {
            ModelVolume()
                .environment(model)
        }
        .windowStyle(.volumetric)
        .defaultSize(width: CGFloat(ModelVolume.size.x), height: CGFloat(ModelVolume.size.y), depth: CGFloat(ModelVolume.size.z), in: .meters)

        // Aboard at true scale, with the sea and the sky all round.
        ImmersiveSpace(id: "aboard") {
            AboardView()
                .environment(model)
        }
        .immersionStyle(selection: $immersion, in: .full)
    }
}
