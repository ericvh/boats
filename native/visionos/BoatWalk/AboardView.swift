import RealityKit
import SwiftUI

/// Aboard at true scale. The immersive space's origin is the floor where you stand, so the boat is
/// moved and turned round you: the place you stand at comes to the origin, facing the way it says.
struct AboardView: View {
    @Environment(AppModel.self) private var model
    @State private var world = Entity()
    @State private var boatRoot = Entity()      // boat space: the sea and the boat herself
    @State private var current: Entity?
    @State private var heading: Float = 0       // radians clockwise from the bow, the way you face

    var body: some View {
        RealityView { content in
            world.name = "world"
            boatRoot.name = "boat-space"
            content.add(world)
            world.addChild(boatRoot)
            boatRoot.addChild(Scenery.sea())
            await Scenery.dress(world)
            Scenery.receiveSky(boatRoot, from: world)
        }
        .gesture(
            SpatialTapGesture().targetedToAnyEntity().onEnded { value in
                // stand where you pinched, keeping the way you face
                let hit = value.convert(value.location3D, from: .local, to: .scene)
                let p = boatRoot.convert(position: hit, from: nil)
                model.placeID = nil
                stand(at: floor(below: p + [0, 0.4, 0], depth: 1.5) ?? p)
            }
        )
        .task(id: model.boatID) { await load() }
        .onChange(of: model.standRequest) { standAtPlace() }
        .onDisappear { model.aboard = false }
    }

    private func load() async {
        guard let boat = model.boat else { return }
        model.status = "Loading the \(boat.name)…"
        let started = Date()
        do {
            let entity = try await Scenery.loadBoat(boat, collide: true)
            guard boat.id == model.boatID else { return }      // another was chosen meanwhile
            current?.removeFromParent()
            boatRoot.addChild(entity)
            Scenery.receiveSky(entity, from: world)
            current = entity
            standAtPlace()
            model.status = String(format: "%@ loaded in %.1f s.", boat.name, Date().timeIntervalSince(started))
        } catch {
            model.status = "Could not load the \(boat.name): \(error.localizedDescription)"
        }
    }

    private func standAtPlace() {
        guard current != nil else { return }
        if let place = model.place {
            heading = place.heading * .pi / 180
            let p = place.point
            stand(at: floor(below: p + [0, 0.6, 0], depth: 2) ?? p)
        } else if let bounds = current?.visualBounds(relativeTo: boatRoot) {
            // no places listed: the middle of her, on whatever is there
            let c = bounds.center
            stand(at: floor(below: [c.x, bounds.max.y, c.z], depth: bounds.extents.y + 1) ?? [c.x, 1, c.z])
        }
    }

    /// The first surface straight down from `origin` (boat space).
    private func floor(below origin: SIMD3<Float>, depth: Float) -> SIMD3<Float>? {
        guard let scene = boatRoot.scene else { return nil }
        let hits = scene.raycast(origin: origin, direction: [0, -1, 0], length: depth, query: .nearest, relativeTo: boatRoot)
        return hits.first?.position
    }

    /// Put boat-space point `p` at the origin, turned so that `heading` faces forward (-z).
    private func stand(at p: SIMD3<Float>) {
        let turn = simd_quatf(angle: heading, axis: [0, 1, 0])
        boatRoot.orientation = turn
        boatRoot.position = -turn.act(p)
    }
}
