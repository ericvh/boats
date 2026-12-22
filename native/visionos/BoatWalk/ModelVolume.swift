import RealityKit
import SwiftUI
import UIKit

/// The chosen boat small, in a volume. One hand turns her, side to side and up and down; two hands pulled apart or
/// together zoom her about where you're looking, and turned, turn or roll her any way. The buttons do it with one pinch.
struct ModelVolume: View {
    static let size = SIMD3<Float>(0.9, 0.7, 0.9)            // the volume's, metres (BoatWalkApp); what goes outside it isn't drawn
    static let zooms: ClosedRange<Float> = 0.5...10
    static let deck: Float = 0.14                            // about how far up from her keel to her masthead the deck is

    @Environment(AppModel.self) private var model
    @Environment(\.openWindow) private var openWindow
    @Environment(\.scenePhase) private var scenePhase
    @State private var stage = Entity()                      // the volume, its middle at the origin
    @State private var holder = Entity()                     // the boat, turned, zoomed and moved
    @State private var pose = Self.start
    @State private var lift: Float = 0                       // from her deck up to the middle of her, mast and all, unzoomed
    @State private var drag: (pose: Transform, from: CGSize)?
    @State private var hands: (pose: Transform, about: SIMD3<Float>)?

    static let start = Transform(rotation: simd_quatf(angle: 0.12, axis: [1, 0, 0]) * simd_quatf(angle: .pi * 0.8, axis: [0, 1, 0]))

    var body: some View {
        RealityView { content in
            stage.addChild(holder)
            content.add(stage)
            show(pose)
        }
        .gesture(turning)
        .simultaneousGesture(zooming)
        .toolbar {
            ToolbarItemGroup(placement: .bottomOrnament) {
                Button("Menu", systemImage: "list.bullet") { openWindow.panel() }
                    .labelStyle(.titleAndIcon)
                Button("Zoom out", systemImage: "minus.magnifyingglass") { zoom(by: 1 / 1.4) }
                Button("Zoom in", systemImage: "plus.magnifyingglass") { zoom(by: 1.4) }
                Button("Roll left", systemImage: "rotate.left") { turn(simd_quatf(angle: .pi / 12, axis: [0, 0, 1])) }
                Button("Roll right", systemImage: "rotate.right") { turn(simd_quatf(angle: -.pi / 12, axis: [0, 0, 1])) }
                Button("Start again", systemImage: "arrow.counterclockwise") { show(zoomed(Self.start, by: 1), over: 0.3) }
            }
        }
        .task(id: model.boatID) { await load() }
        // visionOS opens the app on whichever window was closed last: never leave this one without the way to the rest
        .onAppear { model.modelShown = true; bringPanel() }
        .onDisappear { model.modelShown = false }
        .onChange(of: scenePhase) { _, phase in model.modelShown = phase != .background }     // as the panel's (PanelView)
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.didBecomeActiveNotification)) { _ in bringPanel() }
    }

    private func bringPanel() {
        if !model.panelShown, !model.aboard { openWindow.panel() }
    }

    private var turning: some Gesture {
        DragGesture().targetedToAnyEntity()
            .onChanged { value in
                guard hands == nil else { drag = nil; return }              // the other hand has joined in
                let now = value.translation
                if drag == nil { drag = (pose, now) }
                guard let d = drag else { return }
                let across = Float(now.width - d.from.width) / 200, down = Float(now.height - d.from.height) / 200
                show(Self.turned(d.pose, by: simd_quatf(angle: down, axis: [1, 0, 0]) * simd_quatf(angle: across, axis: [0, 1, 0])))
            }
            .onEnded { _ in drag = nil }
    }

    private var zooming: some Gesture {
        MagnifyGesture().simultaneously(with: RotateGesture3D()).targetedToAnyEntity()
            .onChanged { value in
                if hands == nil {
                    // zoom about the spot looked at, kept inside the volume
                    var about = SIMD3<Float>.zero
                    if let first = value.first { about = value.convert(first.startLocation3D, from: .local, to: stage) }
                    hands = (pose, simd_clamp(about, -Self.size / 2, Self.size / 2))
                    drag = nil
                }
                guard let h = hands else { return }
                var next = h.pose
                if let r = value.second?.rotation {
                    // SwiftUI's y is down and RealityKit's up
                    let axis = SIMD3<Double>(-r.axis.x, r.axis.y, -r.axis.z), angle = Float(r.angle.radians)
                    if abs(angle) > 0.001, simd_length(axis) > 0.5 { next = Self.turned(next, by: simd_quatf(angle: angle, axis: simd_normalize(SIMD3<Float>(axis)))) }
                }
                show(zoomed(next, by: Float(value.first?.magnification ?? 1), about: h.about))
            }
            .onEnded { _ in hands = nil; drag = nil }
    }

    /// Turned about the middle of the volume, so that what you've zoomed in on stays in it.
    private static func turned(_ t: Transform, by q: simd_quatf) -> Transform {
        Transform(scale: t.scale, rotation: simd_normalize(q * t.rotation), translation: q.act(t.translation))
    }

    /// Zoomed about a spot, or (nil) about what is in the middle of the volume.
    private func zoomed(_ t: Transform, by k: Float, about p: SIMD3<Float>? = nil) -> Transform {
        var next = t
        next.scale = .init(repeating: min(max(t.scale.x * k, Self.zooms.lowerBound), Self.zooms.upperBound))
        let by = next.scale.x / t.scale.x
        // moved from her own place by no more than there is of her to see, so she comes back to it as she gets small
        let place = home(next)
        var moved: SIMD3<Float> = (t.translation - home(t)) * by
        if let p {
            let away: SIMD3<Float> = (t.translation - p) * by
            moved = p + away - place
        }
        let reach = 0.8 * max(next.scale.x - 1, 0), far = simd_length(moved)
        if far > reach { moved *= reach / max(far, 0.0001) }
        next.translation = place + moved
        return next
    }

    /// Where her deck goes: low in the volume while the whole of her is in it, mast and all, and to the middle as she's zoomed.
    private func home(_ t: Transform) -> SIMD3<Float> {
        let k = t.scale.x
        let low: Float = min(max((2.5 - k) / 1.5, 0), 1)     // all the way down at full size and smaller, none at 2.5 times
        return t.rotation.act(SIMD3<Float>(0, -lift * k * low, 0))
    }

    private func turn(_ q: simd_quatf) { show(Self.turned(pose, by: q), over: 0.2) }
    private func zoom(by k: Float) { show(zoomed(pose, by: k), over: 0.2) }

    private func show(_ t: Transform, over seconds: Double = 0) {
        pose = t
        if seconds > 0 { holder.move(to: t, relativeTo: stage, duration: seconds) } else { holder.stopAllAnimations(); holder.transform = t }
    }

    private func load() async {
        guard let boat = model.boat, let entity = try? await Scenery.loadBoat(boat, collide: false) else { return }
        guard boat.id == model.boatID else { return }
        holder.children.removeAll()
        let bounds = entity.visualBounds(relativeTo: nil)
        let fit = min(0.8 / max(bounds.extents.x, bounds.extents.z, 0.01), 0.42 / max(bounds.extents.y, 0.01))   // mast tops included
        let inner = Entity()
        inner.addChild(entity)
        let deck: Float = bounds.min.y + Self.deck * bounds.extents.y
        entity.position = SIMD3<Float>(-bounds.center.x, -deck, -bounds.center.z)     // her deck at the holder's origin
        inner.scale = .init(repeating: fit)
        holder.addChild(inner)
        lift = (0.5 - Self.deck) * bounds.extents.y * fit
        show(zoomed(Self.start, by: 1))
        holder.components.set(InputTargetComponent())
        let box = ShapeResource.generateBox(size: bounds.extents * fit).offsetBy(translation: [0, lift, 0])
        holder.components.set(CollisionComponent(shapes: [box]))
    }
}
