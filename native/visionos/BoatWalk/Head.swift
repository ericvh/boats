import ARKit
import QuartzCore
import simd

/// Where your head is in the room. The immersive space's origin is the floor where you were when it opened (or when
/// you last held the Digital Crown), but by the time you pick a place you may have sat down or stepped away from it:
/// a place aboard has to come to where you are now, or you'd be as far from the wheel as you are from the origin.
/// The device's own position needs no permission from you.
@MainActor
final class Head {
    private let session = ARKitSession()
    private let tracking = WorldTrackingProvider()

    func start() async {
        guard WorldTrackingProvider.isSupported else { return }
        try? await session.run([tracking])
    }

    func stop() { session.stop() }

    /// The floor under your head, from the space's origin; nil while the headset isn't tracking.
    var floor: SIMD3<Float>? {
        guard tracking.state == .running, let device = tracking.queryDeviceAnchor(atTimestamp: CACurrentMediaTime()), device.isTracked else { return nil }
        let at = device.originFromAnchorTransform.columns.3
        return [at.x, 0, at.z]
    }

    /// Where your eyes are, from the space's origin.
    var eye: SIMD3<Float>? {
        guard tracking.state == .running, let device = tracking.queryDeviceAnchor(atTimestamp: CACurrentMediaTime()), device.isTracked else { return nil }
        let at = device.originFromAnchorTransform.columns.3
        return [at.x, at.y, at.z]
    }

    /// The way you look, level: radians clockwise, seen from above, from the space's own ahead (-z).
    var yaw: Float? {
        guard tracking.state == .running, let device = tracking.queryDeviceAnchor(atTimestamp: CACurrentMediaTime()), device.isTracked else { return nil }
        let back = device.originFromAnchorTransform.columns.2          // the headset looks along its -z
        return atan2(-back.x, back.z)
    }

    /// How high your eyes are over the floor.
    var height: Float? {
        guard tracking.state == .running, let device = tracking.queryDeviceAnchor(atTimestamp: CACurrentMediaTime()), device.isTracked else { return nil }
        return device.originFromAnchorTransform.columns.3.y
    }
}
