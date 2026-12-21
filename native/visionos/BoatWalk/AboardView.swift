import QuartzCore
import RealityKit
import SwiftUI

/// Aboard at true scale, moored or sailing. The immersive space's origin is the floor where you stand,
/// so everything else is moved round you. As in the web simulator's "steady horizon", you turn with
/// the boat's heading but not with her heel: she heels and pitches round you, the horizon stays level.
///
///     stage (you)
///      └ world          turned and moved so that your place aboard is at the origin, facing the way it says
///         ├ pose        the boat where the physics has her (still, when moored)
///         │  ├ boat     the model, in boat space: x to starboard, y up, -z forward, origin at the stern on the waterline
///         │  └ sails
///         ├ sea         at y = 0, kept under her in whole tiles of ripples
///         ├ sky, sun
struct AboardView: View {
    @Environment(AppModel.self) private var model
    @State private var world = Entity()
    @State private var pose = Entity()
    @State private var current: Entity?
    @State private var sails: Sails?
    @State private var spars = Spars(nil)
    @State private var sea: Entity?
    @State private var sky: Entity?
    @State private var spot: SIMD3<Float> = [0, 1, 0]    // where you stand, boat space, on the floor
    @State private var facing: Float = 0                 // the way you face aboard: radians clockwise from the bow
    @State private var state = SailState()
    @State private var shown: Double = 0                 // seconds since the readout was last refreshed

    var body: some View {
        RealityView { content in
            world.name = "world"
            pose.name = "pose"
            content.add(world)
            world.addChild(pose)
            let water = await Scenery.sea()
            world.addChild(water)
            sea = water
            await Scenery.dress(world)
            sky = world.findEntity(named: "sky")
            Scenery.receiveSky(water, from: world)
            _ = content.subscribe(to: SceneEvents.Update.self) { event in tick(event.deltaTime) }
        }
        .gesture(
            SpatialTapGesture().targetedToAnyEntity().onEnded { value in
                // stand where you pinched, keeping the way you face
                let hit = value.convert(value.location3D, from: .local, to: .scene)
                let p = pose.convert(position: hit, from: nil)
                model.placeID = nil
                spot = floor(below: p + [0, 0.4, 0], depth: 1.5) ?? p
                follow()
            }
        )
        .task(id: model.boatID) { await load() }
        .onChange(of: model.standRequest) { standAtPlace() }
        .onChange(of: model.sailing) { _, on in if !on { state = SailState(); place() } }
        .onDisappear {
            model.aboard = false
            if model.sailing { model.stopSailing() }
        }
    }

    // MARK: each frame

    private func tick(_ dt: TimeInterval) {
        guard model.sailing else { return }
        let t0 = CACurrentMediaTime()
        guard let s = model.physics.step(dt, wheel: model.handHelm ? model.wheel : nil) else { return }
        let ms = (CACurrentMediaTime() - t0) * 1000
        state = s
        place()
        shown += dt
        model.physicsMs = model.physicsMs * 0.95 + ms * 0.05
        if shown > 0.2 {
            shown = 0
            model.readout = s
            if !model.handHelm { model.wheel = s.wheel }
        }
    }

    /// Put the boat and her sails where the physics has her, then everything round you.
    private func place() {
        pose.position = state.origin
        pose.orientation = state.rotation
        sails?.update(state)
        spars.update(state, sailing: model.sailing)
        follow()
    }

    /// Turn and move the world so that your spot aboard is at the origin. As in the web app's headset view,
    /// it is your head that keeps its place in the boat when she heels, not your feet.
    private func follow() {
        let up: SIMD3<Float> = [0, 1.5, 0]
        let head = state.origin + state.rotation.act(spot + up) - up
        let heading = Float(state.heading) * .pi / 180
        let turn = simd_quatf(angle: facing + heading, axis: [0, 1, 0])
        world.orientation = turn
        world.position = -turn.act(head)
        // the sky goes with you; the sea in whole ripple tiles, so its ripples stay where they are on the water
        sky?.position = head
        let tile = Scenery.rippleTile
        sea?.position = [(head.x / tile).rounded() * tile, -0.01, (head.z / tile).rounded() * tile]
    }

    // MARK: the boat

    private func load() async {
        guard let boat = model.boat else { return }
        model.status = "Loading the \(boat.name)…"
        let started = Date()
        do {
            let entity = try await Scenery.loadBoat(boat, collide: true)
            guard boat.id == model.boatID else { return }      // another was chosen meanwhile
            current?.removeFromParent()
            sails?.group.removeFromParent()
            pose.addChild(entity)
            Scenery.receiveSky(entity, from: world)
            current = entity
            sails = nil
            spars = Spars(entity)
            standAtPlace()
            model.status = String(format: "%@ loaded in %.1f s.", boat.name, Date().timeIntervalSince(started))
        } catch {
            model.status = "Could not load the \(boat.name): \(error.localizedDescription)"
        }
    }

    private func standAtPlace() {
        guard current != nil else { return }
        if model.sailing, sails == nil, let plan = model.physics.sailPlan() {
            let s = Sails(plan: plan)
            pose.addChild(s.group)
            Scenery.receiveSky(s.group, from: world)
            sails = s
            spars = Spars(current, plan: plan)
        } else if !model.sailing, let s = sails {
            s.group.removeFromParent()
            sails = nil
        }
        if let place = model.place {
            facing = place.heading * .pi / 180
            spot = floor(below: place.point + [0, 0.6, 0], depth: 2) ?? place.point
        } else if let bounds = current?.visualBounds(relativeTo: pose) {
            // no places listed: the middle of her, on whatever is there
            let c = bounds.center
            spot = floor(below: [c.x, bounds.max.y, c.z], depth: bounds.extents.y + 1) ?? [c.x, 1, c.z]
        }
        place()
    }

    /// The first surface straight down from `origin` (boat space), ignoring the sails.
    private func floor(below origin: SIMD3<Float>, depth: Float) -> SIMD3<Float>? {
        guard let scene = pose.scene else { return nil }
        let start = pose.convert(position: origin, to: nil), down = pose.convert(direction: [0, -1, 0], to: nil)
        let hits = scene.raycast(origin: start, direction: down, length: depth, query: .nearest)
        return hits.first.map { pose.convert(position: $0.position, from: nil) }
    }
}
