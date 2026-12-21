import RealityKit
import SwiftUI

/// The chosen boat small, in a volume: drag to turn her round.
struct ModelVolume: View {
    @Environment(AppModel.self) private var model
    @State private var holder = Entity()
    @State private var yaw: Float = .pi * 0.8
    @State private var yawAtStart: Float?

    var body: some View {
        RealityView { content in
            content.add(holder)
        }
        .gesture(
            DragGesture().targetedToAnyEntity()
                .onChanged { value in
                    if yawAtStart == nil { yawAtStart = yaw }
                    yaw = (yawAtStart ?? yaw) + Float(value.translation.width) / 200
                    holder.orientation = simd_quatf(angle: yaw, axis: [0, 1, 0])
                }
                .onEnded { _ in yawAtStart = nil }
        )
        .task(id: model.boatID) { await load() }
    }

    private func load() async {
        guard let boat = model.boat, let entity = try? await Scenery.loadBoat(boat, collide: false) else { return }
        guard boat.id == model.boatID else { return }
        holder.children.removeAll()
        let bounds = entity.visualBounds(relativeTo: nil)
        let fit = min(0.8 / max(bounds.extents.x, bounds.extents.z, 0.01), 0.42 / max(bounds.extents.y, 0.01))   // mast tops included
        let inner = Entity()
        inner.addChild(entity)
        entity.position = -bounds.center
        inner.scale = .init(repeating: fit)
        inner.position.y = (bounds.extents.y * fit) / 2 - 0.2   // keel near the floor of the volume
        holder.addChild(inner)
        holder.orientation = simd_quatf(angle: yaw, axis: [0, 1, 0])
        holder.components.set(InputTargetComponent())
        holder.components.set(CollisionComponent(shapes: [.generateBox(width: 0.8, height: 0.4, depth: 0.8)]))
    }
}
