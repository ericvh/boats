import RealityKit
import UIKit

/// Spray thrown up where a bow or a rail is driven into a sea, and where green water comes over (src/sail/wet.js, which
/// the physics already works out and which slows her): drops from each length of rail that is throwing any.
/// Plainer than the web page's (sail/spray.js): no water lying on deck or in the cockpit, and none below.
@MainActor
final class Spray {
    let group = Entity()                       // in the boat's space: x to starboard, y up, -z forward of the stern
    private var jets: [Entity] = []
    private var levels: [Int] = []             // how hard each is throwing, 0 (none) to 4: its emitter is set only when this changes

    init() { group.name = "spray" }

    /// edges: sim.js spray(), four numbers for each length of rail: x, y, metres forward of the stern, and how much, 0 to 1.
    func update(_ edges: [Float]) {
        let n = edges.count / 4
        while jets.count < n {
            let jet = Entity()
            jet.components.set(Self.emitter())
            group.addChild(jet)
            jets.append(jet)
            levels.append(0)
        }
        for (i, jet) in jets.enumerated() {
            let a: Float = i < n ? edges[i * 4 + 3] : 0, level = a > 0.08 ? min(4, 1 + Int(a * 4)) : 0
            guard level != levels[i], var p = jet.components[ParticleEmitterComponent.self] else { continue }
            levels[i] = level
            if level > 0 {
                let x = edges[i * 4], k = Float(level) / 4
                jet.position = [x, edges[i * 4 + 1], -edges[i * 4 + 2]]
                p.emissionDirection = simd_normalize([x < 0 ? -0.45 : 0.45, 1, 0.25])      // up, outboard and a little aft, as she drives through it
                p.mainEmitter.birthRate = 80 + 520 * k
                p.speed = 2.2 + 3.5 * k
            }
            p.isEmitting = level > 0
            jet.components.set(p)
        }
    }

    private static func emitter() -> ParticleEmitterComponent {
        var p = ParticleEmitterComponent()
        p.isEmitting = false
        p.emitterShape = .box
        p.emitterShapeSize = [0.3, 0.1, 1.2]
        p.birthLocation = .volume
        p.birthDirection = .local
        p.speedVariation = 1.2
        p.mainEmitter.spreadingAngle = 0.55
        p.mainEmitter.lifeSpan = 0.9
        p.mainEmitter.lifeSpanVariation = 0.3
        p.mainEmitter.size = 0.035
        p.mainEmitter.sizeVariation = 0.02
        p.mainEmitter.acceleration = [0, -9.8, 0]
        p.mainEmitter.color = .constant(.single(UIColor(white: 1, alpha: 0.75)))
        return p
    }
}

extension Physics {
    /// Where her rails throw spray now (sim.js spray): x, y, metres forward of the stern and how much, for each length of rail.
    func spray() -> [Float] {
        (sim?.invokeMethod("spray", withArguments: [])?.toArray() as? [NSNumber])?.map(\.floatValue) ?? []
    }
}
