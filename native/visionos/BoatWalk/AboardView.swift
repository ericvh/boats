import GameController
import QuartzCore
import RealityKit
import SwiftUI

/// Aboard at true scale, moored or sailing. The immersive space's origin is the floor where you stand,
/// so everything else is moved round you. You go with the boat, heel, pitch and all: she keeps still round you
/// and the horizon tilts, as the web simulator's "heel with boat" has it. With model.heelWithBoat off it is that page's
/// "steady horizon": you turn with her heading only, and she heels and pitches round you.
///
///     stage (the room you're in)
///      ├ near           round you: her numbers, which bring the panel, the race's line and the steering bar
///      └ world          turned and moved so that your place aboard is at the origin, facing the way it says
///         ├ pose        the boat where the physics has her (still, when moored)
///         │  ├ boat     the model, in boat space: x to starboard, y up, -z forward, origin at the stern on the waterline
///         │  └ sails
///         ├ sea         round you at y = 0, moved in whole tiles of ripples; the physics' waves on it (Sea.swift)
///         ├ sea life    the animals, moved with the sea, and their blows and splashes (SeaLife.swift)
///         ├ regatta     the other boats, the marks and the signal boat (Regatta.swift)
///         ├ tackle      what holds her: chain and lines in the water, mooring balls (GroundTackle.swift)
///         ├ sky, sun
struct AboardView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.openWindow) private var openWindow
    @Environment(\.dismissWindow) private var dismissWindow
    @State private var world = Entity()
    @State private var near = Entity()
    @State private var head = Head()
    @State private var foot: SIMD3<Float> = .zero        // where you are in the room: your spot aboard is brought here
    @State private var lastFloor: SIMD3<Float>?          // where your head was over the floor, last frame
    @State private var pose = Entity()
    @State private var current: Entity?
    @State private var sails: Sails?
    @State private var spars = Spars(nil)
    @State private var sea: Entity?
    @State private var waves: Sea?
    @State private var life: SeaLife?                    // the animals round her, while sailing
    @State private var sky: Entity?
    @State private var spot: SIMD3<Float> = [0, 1, 0]    // where you stand, boat space, on the floor
    @State private var facing: Float = 0                 // the way you face aboard: radians clockwise from the bow
    @State private var state = SailState()
    @State private var shown: Double = 0                 // seconds since the readout was last refreshed
    @State private var cost: Double = 0                  // the physics' milliseconds a frame, smoothed; shown with the readout
    @State private var handles: WinchHandles?
    @State private var ropes: Ropes?                     // the sheets
    @State private var boards: Boards?                   // her daggerboards or swing keel, moving, while sailing
    @State private var daylight: Float = 1               // the sky's own light, 1 by day: for the sea life under the water and what else is drawn in its own colours
    @State private var odd: Hazards?                     // what the Hazards page has brought on (Hazards.swift)
    @State private var sticksWalk = false                // under sail the sticks walk you about, not sail her (a controller's button)
    @State private var steering = false                  // a stick has the helm
    @State private var spray: Spray?                     // what her bows and rails throw up
    @State private var sounds: Sounds?                   // wind, water, flogging and winches, while sailing
    @State private var instruments: Instruments?         // her own screens, live
    @GestureState private var pinching = false           // goes back to false however the pinch ends, onEnded or not
    @State private var aim: SIMD3<Float>?                // the spot aboard you've pinched and not yet gone to, boat space
    @State private var marker = Marker()
    @State private var bars: [Bar] = []                  // the menu bar and the steering bar
    @State private var unclear = 0                       // frames until the bars are kept clear of the boat again
    @State private var grip: Grip?                       // a pinch held on the wheel, tiller or a winch handle
    @State private var regatta = Regatta()               // the other boats, and the race
    @State private var tackle = GroundTackle()           // the anchor's chain, a mooring, a drogue
    @State private var rigged = -2                       // the headsail the sails and winch handles were made for
    @State private var seat: Float = 0                   // sitting: how far the boat is lifted, to bring what you sit on up under you
    @State private var stood: SIMD3<Float>?              // where you stood before you sat down
    @State private var turned = false                    // the game controller's stick has turned you, and hasn't come back to the middle
    @State private var heavens: Heavens?                 // the sky as the Sky page has it: the sun, the moon, the clouds, the rain
    @State private var pictured = ""                     // the picture all round now, or none
    @State private var around: Entity?                   // and what shows it
    @State private var looked = 9.0                      // seconds since the surroundings were last asked after
    @State private var lastFrame = 0.0                   // how long this frame is, seconds
    @State private var charted = 9.0                     // seconds since the plotters' chart was last brought up to date

    var body: some View {
        RealityView { content, attachments in
            world.name = "world"
            pose.name = "pose"
            near.name = "near"
            content.add(world)
            content.add(near)
            world.addChild(pose)
            world.addChild(regatta.group)
            world.addChild(tackle.group)
            let mat = await Scenery.seaMaterial()
            let water: Entity
            if let s = Sea(material: mat, physics: model.physics) { waves = s; water = s.entity } else { water = await Scenery.sea() }
            world.addChild(water)
            sea = water
            if waves != nil, let l = SeaLife(physics: model.physics) { life = l; world.addChild(l.group); world.addChild(l.spray) }
            if waves != nil { let h = Hazards(); odd = h; world.addChild(h.group) }
            await Scenery.dress(world)
            sky = world.findEntity(named: "sky")
            heavens = Heavens(world: world, physics: model.physics)
            Scenery.receiveSky(water, from: world)
            Scenery.receiveSky(tackle.group, from: world)
            _ = content.subscribe(to: SceneEvents.Update.self) { event in tick(event.deltaTime) }
            // her numbers and the way to the panel, at the bottom of what you see: nearer than a wheel, so that the pinch is the
            // bar's, and drawn smaller for it. It stays put with you as the boat turns (the world turns round you), and faces you
            if let bar = attachments.entity(for: "menu") {
                bar.components.set(BillboardComponent())
                near.addChild(bar)
                bars.append(Bar(entity: bar, home: [0, 1.25, -0.5], scale: 0.67, half: 0.14))
            }
            if let line = attachments.entity(for: "race") {
                line.position = [-0.05, 1.38, -0.85]
                line.components.set(BillboardComponent())
                line.isEnabled = model.sailing
                near.addChild(line)
            }
            // where a pinch on the deck would take you
            pose.addChild(marker.group)
            if let tag = attachments.entity(for: "go") { marker.carry(tag) }
            // her helm in front of you, just above her numbers, where the headset sees the hand that holds it
            if let bar = attachments.entity(for: "helm") {
                bar.components.set(BillboardComponent())
                bar.isEnabled = model.sailing && model.helmBar
                near.addChild(bar)
                bars.append(Bar(entity: bar, home: [0, 1.24, -0.75], scale: 1, half: 0.18))
            }
            clearBars()
        } update: { _, attachments in
            attachments.entity(for: "helm")?.isEnabled = model.sailing && model.helmBar
            attachments.entity(for: "race")?.isEnabled = model.sailing
        } attachments: {
            Attachment(id: "go") {
                HStack(spacing: 8) {
                    Button("Go here", systemImage: "figure.walk") { go() }
                    Button("Stay", systemImage: "xmark") { aim = nil }.labelStyle(.iconOnly)
                }
                .padding(8)
                .glassBackgroundEffect()
            }
            Attachment(id: "helm") { HelmBar().environment(model) }
            Attachment(id: "race") { RaceLine(racing: model.racing) }
            Attachment(id: "menu") {
                MenuBar { if model.panelShown { dismissWindow(id: "panel") } else { openWindow.panel() } }.environment(model)
            }
        }
        .handlesGameControllerEvents(matching: .gamepad)      // or the system keeps a controller's sticks and buttons to itself
        .gesture(
            DragGesture(minimumDistance: 0.003, coordinateSpace: .local).targetedToAnyEntity()
                .updating($pinching) { _, on, _ in on = true }
                .onChanged { value in
                    let p = value.convert(value.location3D, from: .local, to: pose)
                    hold(value.entity, at: p)
                }
                .onEnded { _ in
                    // let go of the wheel or tiller and the pilot holds her on the wind she's on, as on the web page;
                    // flick it hard over the way she'd tack or gybe and let go, and the pilot takes her through
                    if let g = grip, g.control == .wheel || g.control == .tiller, model.sailing {
                        if g.flicked(to: model.wheel) { model.turnByHand(from: g.twa) } else { model.letGo() }
                    }
                    grip = nil
                }
        )
        .simultaneousGesture(
            SpatialTapGesture().targetedToAnyEntity().onEnded { value in
                if Control.of(value.entity, below: pose) != nil { return }     // a pinch on the wheel or a winch isn't a step
                if instruments?.tap(value.entity) == true { return }            // nor one on a screen: that turns its page
                // under way a pinch is for working the boat, and one that missed would throw you across her: the panel's places move you
                if model.sailing { return }
                // the first pinch shows where you'd go, and a second one there takes you
                let hit = value.convert(value.location3D, from: .local, to: .scene)
                let p = pose.convert(position: hit, from: nil)
                if let aim, simd_length(SIMD2(p.x - aim.x, p.z - aim.z)) < Marker.radius + 0.1, abs(p.y - aim.y) < 0.5 { go(); return }
                aim = floor(below: p + [0, 0.4, 0], depth: 1.5)
            }
        )
        .onChange(of: pinching) { _, on in
            // the headset lost sight of the hand, and the pinch was called off without an end: the pilot takes her from there
            guard !on, let g = grip else { return }
            grip = nil
            if g.control == .wheel || g.control == .tiller, model.sailing, model.handHelm { model.letGo() }
        }
        .task { await head.start() }
        .task(id: model.boatID) { await load() }
        .onChange(of: model.standRequest) { standAtPlace() }
        .onChange(of: model.moveRequest) { moved() }
        .onChange(of: aim) { _, to in
            guard let to else { marker.group.isEnabled = false; return }
            let hand = pose.convert(position: (head.floor ?? foot) + [0, 1, 0], from: nil)
            marker.show(from: hand, to: to)
        }
        .task(id: aim) {
            guard aim != nil else { return }
            try? await Task.sleep(for: .seconds(15))            // not taken up: it goes away by itself
            if !Task.isCancelled { aim = nil }
        }
        .onChange(of: model.soundOn) { _, on in sounds?.on = on }
        .onChange(of: model.sailing) { _, on in if !on { state = SailState(); regatta.clear(); tackle.update(nil, boat: current); place() } }
        .onDisappear {
            head.stop()
            model.aboard = false
            model.timing.cancel()
            if model.sailing { model.stopSailing() }
            if !model.panelShown { openWindow.panel() }         // hidden while you were aboard: there'd be no other way back in
        }
    }

    // MARK: each frame

    private func tick(_ dt: TimeInterval) {
        lastFrame = dt
        let t0 = CACurrentMediaTime()
        var step = 0.0, waves = 0.0
        defer { model.timing.frame(at: t0, work: (CACurrentMediaTime() - t0) * 1000, step: step, waves: waves) }
        recentred()
        level()
        if unclear > 0 { unclear -= 1; if unclear == 0 { clearBars() } }
        pads(dt)
        surround(dt)
        let light = model.physics.sky(dt)
        heavens?.update(light)
        if light.count > 77 { daylight = max(0.05, min(1, light[77])) }
        guard model.sailing else { return }
        guard let s = model.physics.step(dt, wheel: model.handHelm ? model.wheel : nil) else { return }
        let ms = (CACurrentMediaTime() - t0) * 1000
        step = ms
        state = s
        // the menu, the race's rules or the pilot may have given you the helm, or taken it
        if model.handHelm != s.handHelm { model.handHelm = s.handHelm; model.wheel = s.wheel }
        if s.headsail != rigged { rig() }              // the crew has changed headsails: her sails and winches with it
        place()
        waves = model.physics.wavesMs
        model.racing.tick(dt)
        model.together.tick(dt, model)
        model.menu.tick(dt, model)
        sails?.show(model.menu.now.tales, size: model.menu.now.taleSize)
        tackle.update(model.physics.tackle(), boat: current)
        regatta.update(model, dt: dt, eye: s.origin + s.rotation.act(spot + [0, 1.5, 0]), sky: world)
        sounds?.quiet = model.together.voice.status?.quiet ?? false
        sounds?.update(s, dt: Float(dt))
        if spray == nil {
            let made = Spray()
            pose.addChild(made.group)
            spray = made
        }
        spray?.update(model.sailing ? model.physics.spray() : [])
        chart(s, dt)
        instruments?.update(s, dt: Float(dt))
        shown += dt
        cost = cost * 0.95 + ms * 0.05
        if shown > 0.2 {
            // the panel redraws only this often: every frame and its pickers can't be pinched
            shown = 0
            model.physicsMs = cost
            model.readout = s
            if !model.handHelm { model.wheel = s.wheel }
            let hint = model.physics.hint()
            if hint != model.hint { model.hint = hint }
        }
    }

    /// Put the boat and her sails where the physics has her, then everything round you.
    private func place() {
        // on the mooring she lies level, deeper when she's loaded; the physics' origin has that in it already
        pose.position = model.sailing ? state.origin : [0, -(model.about?.sink ?? 0), 0]
        pose.orientation = state.rotation
        sails?.update(state)
        spars.update(state, sailing: model.sailing, clew: sails?.jibClew)
        boards?.update(state)
        ropes?.update(state, clew: sails?.jibClew, trysail: sails?.trysailClew)
        follow()
    }

    /// Go to the spot the marker shows, keeping the way you face.
    private func go() {
        guard let to = aim, !model.sailing else { return }
        aim = nil
        up()
        model.placeID = nil
        spot = to
        bringHere()
        follow()
    }

    // MARK: moving about

    /// Where your spot aboard is brought to in the room: under you on the floor, or as much higher as brings a seat up under you.
    private var feet: SIMD3<Float> { foot + [0, seat, 0] }
    /// A seated person's eyes over the seat, for someone 1.76 m tall (src/posture.js: 0.45 of their height).
    private static let seated: Float = 0.79

    /// What the panel has asked of your place aboard (AppModel.Move).
    private func moved() {
        let asked = model.moves
        model.moves = []
        for m in asked {
            switch m {
            case .turn(let degrees): facing += degrees * .pi / 180
            case .step(let way): walk(way == "f" ? [0, 0.5] : way == "b" ? [0, -0.5] : way == "l" ? [-0.5, 0] : [0.5, 0])
            case .sit(let down): if down { sit() } else { stand() }
            }
        }
        unclear = 3
        follow()
    }

    /// The controllers this frame (Pads.swift), as the web page has them in a headset (sail/player.js): the buttons, and the sticks,
    /// which sail her while she sails unless you have asked to walk with them.
    private func pads(_ dt: TimeInterval) {
        for press in Pads.presses() {
            switch press {
            case .menu: if model.panelShown { dismissWindow(id: "panel") } else { openWindow.panel() }
            case .plotters: instruments?.turnPages()
            case .tack: if model.sailing { model.physics.turnAbout() }
            case .helm: if model.sailing { model.takeHelm(!model.handHelm) }
            case .mode: sticksWalk.toggle()
            }
        }
        let sticks = Pads.sticks()
        guard model.sailing, !sticksWalk else { stroll(sticks, Float(dt)); return }
        // the right stick: the helm, and the mainsheet
        let x = Double(sticks.right.x), y = Double(sticks.right.y), ax = abs(x)
        if ax > (model.handHelm ? 0.15 : 0.5) {             // a firmer push to take her from the pilot
            if !model.handHelm { model.takeHelm(true) }
            let want = (x < 0 ? -1 : 1) * (ax - 0.15) / 0.85
            model.wheel = max(-1, min(1, model.wheel + max(-2.4 * dt, min(2.4 * dt, want - model.wheel))))
            steering = true
        } else if steering {
            steering = false
            if model.handHelm { model.letGo() }
        }
        if abs(y) > 0.35, abs(y) > ax * 0.5 { model.sheet("main", by: -y * 14 * dt) }      // pulled back eases
        // the left stick: the headsail's sheet, and the traveller
        let lx = Double(sticks.left.x), ly = Double(sticks.left.y)
        if abs(ly) > 0.35, abs(ly) > abs(lx) * 0.5 { model.sheet("jib", by: -ly * 12 * dt) }
        if abs(lx) > 0.35, abs(lx) > abs(ly) * 0.5 { model.traveller(by: (state.boom < 0 ? -1 : 1) * lx * 10 * dt) }
    }

    /// A game controller, if one is paired (Pads.swift): its left stick walks you about her the way you look, at a stroll, and a push
    /// of its right stick to either side turns you by 30 degrees, as the web page's does.
    private func stroll(_ sticks: Pads.Sticks, _ dt: Float) {
        let push = sticks.move, turn = sticks.turn
        var gone = false
        if simd_length(push) > 0.2 { walk(push * (1.3 * dt)); gone = true }
        if abs(turn) > 0.6, !turned {
            turned = true
            facing += (turn > 0 ? 30 : -30) * .pi / 180
            gone = true
        } else if abs(turn) < 0.3 {
            turned = false
        }
        if gone { unclear = 3; if !model.sailing { follow() } }       // under way, place() follows every frame
    }

    /// Walk by this much: metres to your right and ahead, by where you look. Only where there is something to stand on no more than
    /// a step up or down, and nothing at chest height in the way: you can't walk through a bulkhead, off her deck or over the wheel.
    private func walk(_ by: SIMD2<Float>) {
        guard let scene = pose.scene, simd_length(by) > 0.0005 else { return }
        let yaw = head.yaw ?? 0
        let ahead = SIMD3<Float>(sin(yaw), 0, -cos(yaw)), right = SIMD3<Float>(cos(yaw), 0, sin(yaw))
        var d = pose.convert(direction: right * by.x + ahead * by.y, from: nil)          // from the room to the boat
        d.y = 0
        let far = simd_length(d)
        guard far > 0.0005 else { return }
        if model.sitting { stand() }
        let chest = pose.convert(position: spot + [0, 0.9, 0], to: nil), way = pose.convert(direction: d / far, to: nil)
        if scene.raycast(origin: chest, direction: way, length: far + 0.25, query: .nearest).first != nil { return }
        guard let to = floor(below: spot + d + [0, 0.65, 0], depth: 1.4), to.y - spot.y < 0.55 else { return }
        spot = to
        model.placeID = nil
    }

    /// Sit on whatever of her is under your head: a seat, a berth, the deck. It comes up to where a seat would be under your
    /// eyes, so that you can sit on a chair of your own, or the floor, whatever its height. Standing puts you back where you stood.
    private func sit() {
        guard let eye = head.eye else { return }
        let over = pose.convert(position: eye, from: nil)
        guard let under = floor(below: over, depth: 2.4) else { return }
        if !model.sitting { stood = spot }
        spot = under
        foot = [eye.x, 0, eye.z]
        near.position = [foot.x, near.position.y, foot.z]
        seat = max(eye.y - Self.seated, -0.3)
        model.sitting = true
        model.placeID = nil
    }

    private func stand() {
        guard model.sitting else { return }
        if let stood { spot = stood }
        up()
    }

    /// No longer sitting: her floor is at yours again.
    private func up() {
        seat = 0
        stood = nil
        if model.sitting { model.sitting = false }
    }

    // MARK: all round, and the chart

    /// A picture all round in place of the drawn sky, if the Place page has asked for one (Scenery.surround). Looked at once a second.
    private func surround(_ dt: TimeInterval) {
        looked += dt
        guard looked > 1 else { return }
        looked = 0
        let wanted = model.physics.surroundings()
        guard (wanted?.id ?? "") != pictured else { return }
        pictured = wanted?.id ?? ""
        Task {
            let dome = await Scenery.surround(world, with: wanted)
            if (wanted?.id ?? "") == pictured { around = dome; if !model.sailing { follow() } } else { dome?.removeFromParent() }      // or another was asked for meanwhile
        }
    }

    /// Keep the plotters' chart up to date, while one of her screens shows it: every few seconds, since the ground stays where it
    /// is and only the other boats move.
    private func chart(_ s: SailState, _ dt: TimeInterval) {
        charted += dt
        guard charted > 3, let instruments, instruments.chartShown else { return }
        charted = 0
        let others = model.physics.othersNow(model.physics.otherBoats().count).map(\.origin)
        instruments.chart = model.physics.chartView(round: s.origin.x, s.origin.z, others: others)
    }

    /// You've gone to another spot aboard: it comes to where you are in the room now, and the readouts with it.
    private func bringHere() {
        if let floor = head.floor { foot = floor }
        near.position = [foot.x, near.position.y, foot.z]
        unclear = 3                                         // once the boat's shapes have moved with her
    }

    /// Keep the bars where they can be pinched: whatever of the boat is nearer than a bar takes the pinch from it, so there it
    /// comes in front of that, and smaller, to look the same from where your eyes are.
    private func clearBars() {
        let eyes: SIMD3<Float> = [0, 1.6, 0], from = near.convert(position: eyes, to: nil)
        for bar in bars {
            let to: SIMD3<Float> = bar.home - eyes
            var k: Float = 1
            for x in [-bar.half, 0, bar.half] {
                let end = near.convert(position: bar.home + SIMD3<Float>(x, 0, 0), to: nil), far = simd_distance(from, end)
                for hit in near.scene?.raycast(from: from, to: end, query: .all, relativeTo: nil) ?? [] where aboard(hit.entity) {
                    k = min(k, simd_distance(from, hit.position) / far * 0.85)
                }
            }
            k = max(k, 0.3 / simd_length(to))               // no nearer than eyes can be easy with
            bar.entity.position = eyes + to * k
            bar.entity.scale = .init(repeating: bar.scale * k)
        }
    }

    private func aboard(_ entity: Entity) -> Bool {
        var e: Entity? = entity
        while let x = e { if x === pose { return true }; e = x.parent }
        return false
    }

    /// On the mooring any deck can be pinched, to go there. Under way only what works her can, so that she never takes a pinch
    /// from a bar in front of you, below or against a bulkhead.
    private func pinchable() {
        guard let current else { return }
        if model.sailing { current.components.remove(InputTargetComponent.self) } else { current.components.set(InputTargetComponent()) }
        for name in ["wheel", "wheel2", "rudder", "car_main", "car_p", "car_s"] {
            current.findEntity(named: name)?.components.set(InputTargetComponent())
        }
    }

    /// The readouts are laid out for eyes 1.6 m up; sit down and they come down with you, but don't bob as you move your head.
    private func level() {
        guard let eyes = head.height, eyes > 0.7 else { return }
        let to = min(eyes - 1.6, 0.4)
        if abs(to - near.position.y) > 0.2 { near.position.y = to; unclear = 3 }
        // you chose Sit and then sat down, or got up: what you sit on comes with you
        if model.sitting, abs(eyes - Self.seated - seat) > 0.2 { seat = max(eyes - Self.seated, -0.3); if !model.sailing { follow() } }
    }

    /// Holding the Digital Crown moves the room's origin to you, all at once: keep you on your spot.
    private func recentred() {
        let floor = head.floor
        defer { lastFloor = floor }
        guard let floor, let lastFloor, simd_length(floor - lastFloor) > 0.4 else { return }
        bringHere()
        follow()
    }

    /// Turn and move the world so that your spot aboard is where you are. Going with her heel, her deck keeps still
    /// under you and everything else tilts. With the horizon steady, as in the web app's headset view, it is your head
    /// that keeps its place in the boat when she heels, not your feet.
    private func follow() {
        let up: SIMD3<Float> = [0, 1.5, 0]
        let eyes = pose.position + state.rotation.act(spot + up) - up
        let heading = Float(state.heading) * .pi / 180
        if model.heelWithBoat {
            let turn = simd_quatf(angle: facing, axis: [0, 1, 0]) * state.rotation.inverse
            world.orientation = turn
            world.position = feet - turn.act(pose.position + state.rotation.act(spot))
        } else {
            let turn = simd_quatf(angle: facing + heading, axis: [0, 1, 0])
            world.orientation = turn
            world.position = feet - turn.act(eyes)
        }
        around?.position = [eyes.x, 0, eyes.z]                // a picture all round: its foot on the water
        // the sky goes with you; the sea in whole ripple tiles, so its ripples stay where they are on the water, which the current carries
        sky?.position = eyes
        let tile = Scenery.rippleTile, c = state.carried
        sea?.position = [((eyes.x - c.x) / tile).rounded() * tile + c.x, 0, ((eyes.z - c.y) / tile).rounded() * tile + c.y]
        // and its waves, as the physics has them about the sea's centre
        guard let at = sea?.position else { return }
        let boat = Transform(translation: -at).matrix * pose.transform.matrix       // boat space (the pose's) to the sea's
        if model.sailing, let w = model.physics.waves(x: Double(at.x), z: Double(at.z)) {
            let day = daylight
            if waves != nil { odd?.update(model.physics, dt: Float(lastFrame), centre: at, eye: eyes + up, sky: world, light: day) }      // first: the sea is drawn with what they do to it
            let shapes = odd?.water ?? OddWater.none
            waves?.update(waves: w.waves, boat: boat, at: [Double(at.x), Double(at.z)], odd: shapes)
            if let waves { life?.update(model.physics, dt: Float(lastFrame), waves: w.waves, boat: boat, centre: at, eye: eyes + up, sea: waves, sky: world, light: day, odd: shapes) }
            if abs(model.waveHeight - w.height) > 0.02 { model.waveHeight = w.height }     // not every frame: the panel shows it
        } else {
            waves?.update(waves: [], boat: boat)
            life?.hide()
            odd?.hide()
        }
    }

    // MARK: the boat

    private func load() async {
        guard let boat = model.boat else { return }
        model.status = "Loading the \(boat.name)…"
        aim = nil
        let started = Date()
        do {
            let entity = try await Scenery.loadBoat(boat, collide: true)
            guard boat.id == model.boatID else { return }      // another was chosen meanwhile
            current?.removeFromParent()
            sails?.group.removeFromParent()
            handles?.group.removeFromParent(); handles = nil
            ropes?.group.removeFromParent(); ropes = nil
            boards?.remove(); boards = nil
            sounds?.group.removeFromParent(); sounds = nil
            instruments?.group.removeFromParent(); instruments = nil
            pose.addChild(entity)
            Scenery.receiveSky(entity, from: world)
            current = entity
            sails = nil
            Grips.add(to: entity, parts: boat.parts)
            if let list = boat.screens, !list.isEmpty {
                let i = Instruments(list)
                pose.addChild(i.group)
                Scenery.receiveSky(i.group, from: world)
                instruments = i
            }
            spars = Spars(entity, parts: boat.parts)
            rigged = -2
            let mapping = Date()
            waves?.keepOut(HullMap.make(entity, in: pose))
            let mapped = Date().timeIntervalSince(mapping)
            standAtPlace()
            model.status = String(format: "%@ loaded in %.1f s (keeping the sea out of her: %.2f s).", boat.name, Date().timeIntervalSince(started), mapped)
        } catch {
            model.status = "Could not load the \(boat.name): \(error.localizedDescription)"
        }
    }

    /// Make her sails and the winch handles for the sails set now, or take them away when she's back on the mooring.
    private func rig() {
        sails?.group.removeFromParent(); sails = nil
        handles?.group.removeFromParent(); handles = nil
        ropes?.group.removeFromParent(); ropes = nil
        boards?.remove(); boards = nil
        sounds?.group.removeFromParent(); sounds = nil
        rigged = -2
        guard model.sailing, let plan = model.physics.sailPlan() else {
            spars = Spars(current, parts: model.boat?.parts)
            return
        }
        model.carMax = plan.track > 0.01 ? Double(plan.carMax) : 0
        let s = Sails(plan: plan)
        pose.addChild(s.group)
        Scenery.receiveSky(s.group, from: world)
        sails = s
        spars = Spars(current, plan: plan, parts: model.boat?.parts)
        if let k = model.physics.sheets() {
            let r = Ropes(k, plan: plan, parts: model.boat?.parts) { p, depth in floor(below: p, depth: depth)?.y }
            pose.addChild(r.group)
            Scenery.receiveSky(r.group, from: world)
            ropes = r
        }
        if let current, let b = model.gear.boards {
            let k = Boards(b, boat: current, parts: model.boat?.parts)
            pose.addChild(k.group)
            Scenery.receiveSky(k.group, from: world)
            boards = k
        }
        let noise = Sounds(plan: plan, winches: model.physics.winches(), engines: model.gear.engines)
        noise.on = model.soundOn
        pose.addChild(noise.group)
        sounds = noise
        if var w = model.physics.winches() {
            w.main = w.main.compactMap(seat); w.jib = w.jib.compactMap(seat)          // only where there's a winch to put one in
            let h = WinchHandles(w) { p in
                guard let below = floor(below: p, depth: 3) else { return true }
                return p.y - below.y > 1.3
            }
            pose.addChild(h.group)
            Scenery.receiveSky(h.group, from: world)
            handles = h
        }
        rigged = state.headsail
    }

    /// A pinch held and moved on the wheel or tiller steers (side to side); on a winch handle it cranks the winch.
    private func hold(_ entity: Entity, at p: SIMD3<Float>) {
        guard model.sailing, let control = Control.of(entity, below: pose) else { return }
        if grip?.control != control {
            let c = handles?.centre(control) ?? p
            grip = Grip(control: control, start: p, wheel: model.wheel, car: state.car, lead: state.lead, twa: state.twa, angle: atan2(p.z - c.z, p.x - c.x))
            if control == .wheel || control == .tiller, !model.handHelm { model.takeHelm(true) }
        }
        guard var g = grip else { return }
        switch control {
        case .wheel, .tiller:
            // the top of a wheel moves the way it turns her; a tiller is pushed the other way
            let side: Float = control == .wheel ? 1 : -1
            model.wheel = Double(min(1, max(-1, Float(g.wheel) + side * (p.x - g.start.x) / Grip.reach)))
        case .traveller:
            // slide the car: towards the boom's side lets it down, towards the middle pulls it up
            guard let plan = model.physics.sailPlan(), plan.track > 0.01 else { return }
            let side: Float = state.boom > 0 ? 1 : state.boom < 0 ? -1 : Float(state.mainSide)
            let from = Float(g.car) / plan.carMax * plan.track
            let to = min(max((from + side * (p.x - g.start.x)) / plan.track, 0), 1) * plan.carMax
            model.traveller(by: Double(to) - state.car)
        case .lead:
            // slide a headsail car along its track: forward or aft, as far as the track lets the lead go
            guard let plan = model.physics.sailPlan(), plan.jibLead > 0.01, state.headsail >= 0 else { return }
            let to = min(max(g.lead - Double((p.z - g.start.z) / plan.jibLead), -1), 1)    // -z is forward
            model.lead(by: to - state.lead)
        case let .winch(sheet, _):
            guard let c = handles?.centre(control) else { return }
            let a = atan2(p.z - c.z, p.x - c.x)
            var d = a - g.angle                                        // clockwise from above, in boat space
            if d > .pi { d -= 2 * .pi } else if d < -.pi { d += 2 * .pi }
            g.angle = a
            grip = g
            handles?.turn(control, by: d)
            model.sheet(sheet, by: -Double(d) / (2 * .pi) * WinchHandles.perTurn)
        }
    }

    private func standAtPlace() {
        aim = nil
        up()
        guard current != nil else { return }
        pinchable()
        if model.sailing != (sails != nil) { rig() }
        if let place = model.place {
            let steer = model.boat?.steer
            let at = place.id == steer?.id ? steer ?? place : place
            facing = at.heading * .pi / 180
            spot = [at.t, ground(at.point), -at.s]
        } else if let bounds = current?.visualBounds(relativeTo: pose) {
            // no places listed: the middle of her, on whatever is there
            let c = bounds.center
            spot = floor(below: [c.x, bounds.max.y, c.z], depth: bounds.extents.y + 1) ?? [c.x, 1, c.z]
        }
        bringHere()
        place()
    }

    /// The height of the floor at a listed place: the surface nearest the height it gives, or that height where there is
    /// none within 30 cm. So a seat behind the wheel isn't stood on, a miss doesn't go on down to the saloon under a raised
    /// helm, and nor does a winch handle count that was made this moment and isn't where it belongs until the next frame.
    private func ground(_ p: SIMD3<Float>) -> Float {
        guard let scene = pose.scene else { return p.y }
        let start = pose.convert(position: p + [0, 0.35, 0], to: nil), down = pose.convert(direction: [0, -1, 0], to: nil)
        let heights = scene.raycast(origin: start, direction: down, length: 0.65, query: .all)
            .filter { Control.of($0.entity, below: pose) == nil }
            .map { pose.convert(position: $0.position, from: nil).y }
            .filter { abs($0 - p.y) < 0.3 }
        return heights.min { abs($0 - p.y) < abs($1 - p.y) } ?? p.y
    }

    /// The top of the winch a sheet comes to, on its axis: sheeting.js gives where the sheet reaches the drum, so look
    /// down on the model within a drum's reach of there and take the middle of the highest surface, the winch's top.
    /// Where nothing like a winch stands there (a sheet led to a block on the transom, beside the outboard), nil.
    private func seat(_ p: SIMD3<Float>) -> SIMD3<Float>? {
        // the highest surface within a drum's reach of where the sheet comes to it: the winch's top, if it is one
        let near = tops(round: p, reach: 0.18)
        guard let high = near.map(\.y).max(), high > p.y - 0.05, high < p.y + 0.3 else { return nil }
        let first = near.filter { $0.y > high - 0.02 }
        var mid = first.reduce(SIMD3<Float>.zero, +) / Float(first.count)
        // then look again round that: a winch is a round top 3 to 13 cm across the radius, standing clear of the deck round it
        let all = tops(round: [mid.x, p.y, mid.z], reach: 0.24)
        let cap = all.filter { $0.y > high - 0.02 }
        mid = cap.reduce(SIMD3<Float>.zero, +) / Float(cap.count)
        let off = { (q: SIMD3<Float>) in simd_length(SIMD2(q.x - mid.x, q.z - mid.z)) }
        let radius = cap.map(off).max() ?? 0
        let round = all.filter { off($0) > radius + 0.04 && off($0) < radius + 0.09 }
        guard radius > 0.03, radius < 0.13, !round.isEmpty, round.map(\.y).max()! < high - 0.04 else { return nil }
        return [mid.x, high, mid.z]
    }

    /// Where the model's surface is, looking straight down on a disc round a point, every 2 cm.
    private func tops(round p: SIMD3<Float>, reach: Float) -> [SIMD3<Float>] {
        guard let scene = pose.scene else { return [] }
        let down = pose.convert(direction: [0, -1, 0], to: nil), step: Float = 0.02
        var out: [SIMD3<Float>] = []
        for dx in stride(from: -reach, through: reach, by: step) {
            for dz in stride(from: -reach, through: reach, by: step) where dx * dx + dz * dz <= reach * reach {
                let from = pose.convert(position: p + [dx, 0.45, dz], to: nil)
                if let hit = scene.raycast(origin: from, direction: down, length: 0.9, query: .nearest).first {
                    out.append(pose.convert(position: hit.position, from: nil))
                }
            }
        }
        return out
    }

    /// The first surface straight down from `origin` (boat space), ignoring the sails.
    private func floor(below origin: SIMD3<Float>, depth: Float) -> SIMD3<Float>? {
        guard let scene = pose.scene else { return nil }
        let start = pose.convert(position: origin, to: nil), down = pose.convert(direction: [0, -1, 0], to: nil)
        let hits = scene.raycast(origin: start, direction: down, length: depth, query: .nearest)
        return hits.first.map { pose.convert(position: $0.position, from: nil) }
    }
}

/// A bar that floats in front of you: where it goes in `near`, and how large, when nothing of the boat is in the way; half its width.
private struct Bar {
    let entity: Entity
    let home: SIMD3<Float>
    let scale: Float
    let half: Float
}

/// Her numbers while she sails (with the readout on), and the menu: pinch the bar to bring the panel, or to hide it.
private struct MenuBar: View {
    @Environment(AppModel.self) private var model
    let toggle: () -> Void

    var body: some View {
        Button(action: toggle) {
            HStack(spacing: 14) {
                if model.sailing && model.readoutOn {
                    let r = model.readout
                    Text(String(format: "%.1f kn", r.bsp)).foregroundStyle(Color(Reading.accent))
                    Text(String(format: "AW %.0f kn %.0f°%@", r.aws, abs(r.awa), r.awa < 0 ? "P" : "S")).foregroundStyle(Color(Reading.aw))
                    Text(String(format: "TW %.0f kn %.0f°%@", r.tws, abs(r.twa), r.twa < 0 ? "P" : "S")).foregroundStyle(Color(Reading.tw))
                    Text(String(format: "%03.0f°  heel %.0f°", Compass.wrap(r.heading), abs(r.heel)))
                }
                // who is on the radio, above all you: the button for that may be out of sight
                if let v = model.together.voice.status, !v.air.isEmpty {
                    Label(v.air, systemImage: v.talking ? "mic.fill" : "speaker.wave.2.fill").foregroundStyle(v.talking ? Color.red : Color.green)
                }
                Label(model.panelShown ? "Hide menu" : "Menu", systemImage: "list.bullet")
            }
            .font(.system(size: 17, weight: .semibold).monospacedDigit())
            .padding(.horizontal, 16).padding(.vertical, 12)
            .contentShape(.capsule)
            .hoverEffect()
        }
        .buttonStyle(.plain)
        .glassBackgroundEffect(in: .capsule)
    }
}
