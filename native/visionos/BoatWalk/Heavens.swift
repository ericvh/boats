import JavaScriptCore
import Metal
import RealityKit
import UIKit
import simd

/// The sky as the web page has it: the sun and the moon where they really are at the Sky page's time, dawn and dusk, the
/// stars turning overhead, clouds drifting down wind, lightning, and rain or snow. What the light is comes from the web
/// page's own src/sail/daylight.js (Sim.sky, once a frame); this draws it. The dome's picture is made by a kernel that is
/// src/sail/sky.js's dome shader, a few times a second: keep the two alike. The sun's lamp follows it, and the light the
/// boat and the sea reflect from all round is made anew when it has changed enough to notice, as the web page does.
/// Not here yet: fog over the water (the Sky page's Seeing), thunder, and the stars' twinkling.
@MainActor
final class Heavens {
    private static let wide = 2048, tall = 1024             // the dome's picture: all the way round, and from straight down to straight up
    private static let every = 6                            // frames between pictures, unless there is lightning

    private let picture: LowLevelTexture
    private let clouds: MTLTexture, starMap: MTLTexture
    private let queue: MTLCommandQueue
    private let kernel: MTLComputePipelineState
    private let scale: Float
    private let rain = Entity(), snow = Entity()
    private var frames = 0, fresh: Float = -1, levels = [-1, -1]
    private weak var world: Entity?
    private weak var dome: Entity?

    /// SkyFrame in the kernel: the same fields in the same places.
    private struct Frame {
        var sun: SIMD4<Float>, moon: SIMD4<Float>, horizon: SIMD4<Float>, zenith: SIMD4<Float>, glow: SIMD4<Float>
        var cloudLit: SIMD4<Float>, cloudShade: SIMD4<Float>, sunDisc: SIMD4<Float>, moonCol: SIMD4<Float>, fogCol: SIMD4<Float>
        var milky: SIMD4<Float>, core: SIMD4<Float>, bolt: SIMD4<Float>, sea: SIMD4<Float>, drift: SIMD4<Float>
        var turn0: SIMD4<Float>, turn1: SIMD4<Float>, turn2: SIMD4<Float>
        var stars: Float, cover: Float, high: Float, flash: Float, fogK: Float, exposure: Float, scale: Float, pad: Float = 0
    }

    private static let source = #"""
#include <metal_stdlib>
using namespace metal;

struct SkyFrame {
    float4 sun, moon;           // where they are: x east, y up, z south
    float4 horizon, zenith, glow, cloudLit, cloudShade, sunDisc, moonCol, fogCol;      // daylight.js's colours, linear
    float4 milky, core;         // the Milky Way's pole and its middle
    float4 bolt;                // lightning: the way to it (x, z), and how high it reaches
    float4 sea;                 // the sea far off, below the horizon
    float4 drift;               // how far the low clouds have drifted, and the high
    float4 turn0, turn1, turn2; // the rows of the turn from the stars' own frame
    float stars, cover, high, flash, fogK, exposure;
    float scale;                // sky.js cloudAt
    float pad;
};

constexpr sampler tiled(filter::linear, address::repeat);

static float3 skyBase(float3 d, float3 top, constant SkyFrame &f) {
    float y = max(d.y, 0.0), a = max(dot(normalize(d.xz + float2(1e-5)), normalize(f.sun.xz + float2(1e-5))), 0.0);
    return mix(f.horizon.xyz, top, pow(y, 0.45)) + f.glow.xyz * (pow(a, 2.5) * 0.75 + 0.08) * exp(-y * 6.0);
}
static float murk(float y, constant SkyFrame &f) { return 1.0 - exp(-f.fogK / max(y, 0.015)); }
static float2 cloudAt(float3 d, constant SkyFrame &f) { return d.xz / (d.y + 0.1) * f.scale; }
static float cloud(texture2d<float> t, float2 p, constant SkyFrame &f) {
    float n = t.sample(tiled, p + f.drift.xy, level(0.0)).r * 0.76 + t.sample(tiled, p * 4.3 + f.drift.xy * 4.3, level(0.0)).g * 0.24, th = mix(1.02, -0.2, f.cover);
    return smoothstep(th, th + 0.24, n);
}
static float veil(texture2d<float> t, float2 p, constant SkyFrame &f) {
    return f.high * smoothstep(0.25, 0.95, t.sample(tiled, float2(p.x * 0.9 + p.y * 0.25, p.y * 0.16 - p.x * 0.05) + f.drift.zw, level(0.0)).g);
}
static float hash(float2 p) { float3 q = fract(float3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

/// three.js's ACES filmic curve, through which the web page shows its light.
static float3 aces(float3 c, float exposure) {
    float3 v = c * exposure / 0.6;
    float3 a = float3(0.59719 * v.x + 0.35458 * v.y + 0.04823 * v.z, 0.07600 * v.x + 0.90834 * v.y + 0.13383 * v.z, 0.02840 * v.x + 0.13383 * v.y + 0.83777 * v.z);
    float3 r = (a * (a + 0.0245786) - 0.000090537) / (a * (0.983729 * a + 0.4329510) + 0.238081);
    return saturate(float3(1.60475 * r.x - 0.53108 * r.y - 0.07367 * r.z, -0.10208 * r.x + 1.10813 * r.y - 0.00605 * r.z, -0.00327 * r.x - 0.07276 * r.y + 1.07602 * r.z));
}

kernel void skyDome(texture2d<float, access::write> out [[texture(0)]], texture2d<float> clouds [[texture(1)]], texture2d<float> starMap [[texture(2)]],
                    constant SkyFrame &f [[buffer(0)]], uint2 id [[thread_position_in_grid]]) {
    if (id.x >= out.get_width() || id.y >= out.get_height()) return;
    // the picture: across it the bearing, from south through west, north (its middle) and east to south again; down it, from overhead to underfoot
    float2 uv = (float2(id) + 0.5) / float2(out.get_width(), out.get_height());
    float b = (uv.x * 2.0 - 1.0) * 3.14159265, h = (0.5 - uv.y) * 3.14159265;
    float3 d = float3(sin(b) * cos(h), sin(h), -cos(b) * cos(h)), sun = f.sun.xyz, moon = f.moon.xyz;
    float3 c = skyBase(d, f.zenith.xyz, f);
    float sd = dot(d, sun), md = dot(d, moon), up = smoothstep(-0.01, 0.01, d.y);
    c += f.sunDisc.xyz * (pow(max(sd, 0.0), 900.0) * 0.5 + pow(max(sd, 0.0), 40.0) * 0.05);
    c += f.sunDisc.xyz * smoothstep(0.99996, 0.999975, sd) * 12.0 * up;
    float gal = dot(d, f.milky.xyz);
    c += f.stars * float3(0.0042, 0.0046, 0.0062) * exp(-gal * gal * 34.0) * (0.45 + 0.55 * max(dot(d, f.core.xyz), 0.0)) * (0.35 + clouds.sample(tiled, d.xz * 1.7 + d.y, level(0.0)).g * 1.1);
    if (md > 0.9999) {          // the moon's face, lit from where the sun is
        float3 r = normalize(cross(float3(0.0, 1.0, 0.0), moon)), q = d - moon * md;
        float2 m = float2(dot(q, r), dot(q, cross(moon, r))) / 0.0078;
        float e = 1.0 - dot(m, m);
        if (e > 0.0) {
            float3 n = r * m.x + cross(moon, r) * m.y - moon * sqrt(e);
            float mare = smoothstep(0.35, 0.75, clouds.sample(tiled, m * 0.06 + 0.3, level(0.0)).r);
            c = mix(c, c * 0.2 + f.moonCol.xyz * (0.012 + smoothstep(-0.02, 0.25, dot(n, sun)) * (1.0 - 0.42 * mare)), smoothstep(0.0, 0.12, e) * up);
        }
    }
    c += f.moonCol.xyz * (pow(max(md, 0.0), 6000.0) * 0.10 + pow(max(md, 0.0), 220.0) * 0.022);
    if (d.y > 0.0) {
        float2 p = cloudAt(d, f);
        float edge = smoothstep(0.0, 0.14, d.y), v = veil(clouds, p, f) * edge, k = cloud(clouds, p, f);
        if (f.stars > 0.004) {  // the stars, where they are tonight (Heavens.swift's map of them, in their own frame), behind the clouds
            float3 e = float3(f.turn0.x * d.x + f.turn1.x * d.y + f.turn2.x * d.z, f.turn0.y * d.x + f.turn1.y * d.y + f.turn2.y * d.z, f.turn0.z * d.x + f.turn1.z * d.y + f.turn2.z * d.z);
            float2 at = float2(atan2(e.y, e.x) / 6.2831853 + 0.5, 0.5 - asin(clamp(e.z, -1.0, 1.0)) / 3.14159265);
            float see = f.stars * (1.0 - k * edge) * (1.0 - v * 0.75) * (1.0 - murk(d.y, f)) * smoothstep(0.0, 0.22, d.y);
            c += starMap.sample(tiled, at, level(0.0)).rgb * see * STAR_GAIN;
        }
        c = mix(c, f.cloudLit.xyz * 0.92, v * 0.6);
        if (k > 0.003) {
            float deep = cloud(clouds, p + normalize(sun.xz + float2(1e-5)) * 0.012, f), body = clouds.sample(tiled, p * 2.1 + f.drift.xy * 2.1, level(0.0)).r;
            float shade = clamp(deep * 0.55 + k * 0.3 + (body - 0.5) * 0.7, 0.0, 1.0);
            float3 w = mix(f.cloudLit.xyz, f.cloudShade.xyz, shade) + f.sunDisc.xyz * pow(max(sd, 0.0), 12.0) * (1.0 - k) * 0.5;
            c = mix(c, w, k * edge * 0.97);
        }
    }
    if (f.flash > 0.002) {      // lightning: the clouds light up from within, and a jagged line below them
        float a = dot(normalize(d.xz + float2(1e-5)), f.bolt.xy), y = d.y;
        c += float3(0.62, 0.68, 1.0) * f.flash * (0.10 + 0.9 * pow(max(a, 0.0), 14.0)) * exp(-abs(y - 0.22) * 3.5) * f.cover;
        if (a > 0.9 && y > 0.0 && y < f.bolt.z) {
            float x = asin(clamp(d.x * f.bolt.y - d.z * f.bolt.x, -1.0, 1.0)), s = y * 60.0, i = floor(s), j = mix(hash(float2(i, f.bolt.x)), hash(float2(i + 1.0, f.bolt.x)), fract(s)) - 0.5;
            c += float3(0.9, 0.93, 1.0) * 3.0 * f.flash * (1.0 - smoothstep(0.0004, 0.0022, abs(x - j * 0.022 - sin(y * 17.0 + f.bolt.y * 9.0) * 0.012)));
        }
    }
    c = mix(c, f.fogCol.xyz * (1.0 + f.flash), murk(max(d.y, 0.0), f));
    if (d.y < 0.0) c = mix(c, f.sea.xyz, smoothstep(0.0, 0.035, -d.y));      // below the horizon, past the edge of the sea that is drawn
    out.write(float4(aces(c, f.exposure), 1.0), id);
}
"""#

    /// Take over the dome that Scenery.dress hung on `world` ("sky"), and its sun.
    init?(world: Entity, physics: Physics) {
        guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue(), let sim = physics.sim, let context = sim.context,
              let field = sim.invokeMethod("skyField", withArguments: []), field.isObject,
              let n = field.forProperty("n")?.toInt32(), n > 1, let scale = field.forProperty("scale")?.toDouble(),
              let stars = (field.forProperty("stars")?.toArray() as? [NSNumber])?.map(\.floatValue),
              let function = (try? device.makeLibrary(source: "#define STAR_GAIN float(4.0)\n" + Self.source, options: nil))?.makeFunction(name: "skyDome"),
              let kernel = try? device.makeComputePipelineState(function: function),
              let dome = world.children.first(where: { $0.name == "sky" }) as? ModelEntity, let ball = Self.ball(radius: 600) else { return nil }
        // the clouds' pattern, read where it lies in the JavaScript (a Uint8Array, four bytes a place)
        let c = context.jsGlobalContextRef
        guard let pattern = field.forProperty("pattern")?.jsValueRef, let object = JSValueToObject(c, pattern, nil), let bytes = JSObjectGetTypedArrayBytesPtr(c, object, nil),
              JSObjectGetTypedArrayByteLength(c, object, nil) == Int(n) * Int(n) * 4 else { return nil }
        let t = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .rgba8Unorm, width: Int(n), height: Int(n), mipmapped: false)
        t.usage = [.shaderRead]
        guard let clouds = device.makeTexture(descriptor: t) else { return nil }
        clouds.replace(region: MTLRegionMake2D(0, 0, Int(n), Int(n)), mipmapLevel: 0, withBytes: bytes, bytesPerRow: Int(n) * 4)

        // the stars in their own frame: across the map their right ascension, down it from the north pole to the south
        let w = Self.wide, h = Self.tall
        var map = [UInt8](repeating: 0, count: w * h * 4)
        for i in stride(from: 0, to: stars.count - 4, by: 5) {
            let x = stars[i], y = stars[i + 1], z = max(-1, min(1, stars[i + 2])), bright = stars[i + 3] / 1.9, warm = stars[i + 4]
            let tint: SIMD3<Float> = warm > 0 ? [1, 1 - 0.25 * warm, 1 - 0.5 * warm] : [1 + 0.35 * warm, 1 + 0.15 * warm, 1]
            let px = Int((atan2(y, x) / (2 * .pi) + 0.5) * Float(w)), py = min(h - 1, max(0, Int((0.5 - asin(z) / .pi) * Float(h))))
            let across = min(24, max(1, Int((1 / max(0.04, sqrt(1 - z * z))).rounded())))      // wider near the poles, where the map is stretched
            for k in 0..<across {
                let o = (py * w + ((px + k) % w + w) % w) * 4
                for j in 0..<3 { map[o + j] = UInt8(max(0, min(255, Float(map[o + j]) + tint[j] * bright * 255))) }
                map[o + 3] = 255
            }
        }
        let s = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .rgba8Unorm, width: w, height: h, mipmapped: false)
        s.usage = [.shaderRead]
        guard let starMap = device.makeTexture(descriptor: s) else { return nil }
        starMap.replace(region: MTLRegionMake2D(0, 0, w, h), mipmapLevel: 0, withBytes: map, bytesPerRow: w * 4)

        guard let picture = try? LowLevelTexture(descriptor: .init(textureType: .type2D, pixelFormat: .rgba16Float, width: w, height: h, depth: 1,
                                                                  mipmapLevelCount: 1, textureUsage: [.shaderRead, .shaderWrite])),
              let texture = try? TextureResource(from: picture) else { return nil }
        self.queue = queue
        self.kernel = kernel
        self.clouds = clouds
        self.starMap = starMap
        self.picture = picture
        self.scale = Float(scale)
        self.world = world
        self.dome = dome
        var mat = UnlitMaterial()
        mat.color = .init(tint: .white, texture: .init(texture))
        dome.model = ModelComponent(mesh: ball, materials: [mat])
        dome.scale = [1, 1, 1]
        rain.name = "rain"
        snow.name = "snow"
        rain.components.set(Self.falling(snow: false))
        snow.components.set(Self.falling(snow: true))
        world.addChild(rain)
        world.addChild(snow)
    }

    /// light: Sim.sky's numbers (sim/menu.js lightOf says what each is). Each frame.
    func update(_ light: [Float]) {
        guard light.count >= 82, let world else { return }
        let v = { (i: Int) in SIMD4<Float>(light[i], light[i + 1], light[i + 2], 0) }

        // the sun's lamp, or by night the moon's
        if let sun = world.children.first(where: { $0.name == "sun" }), var lamp = sun.components[DirectionalLightComponent.self] {
            let power = light[9] / 3.4 * 4200
            if abs(lamp.intensity - power) > 1 {
                lamp.intensity = power
                lamp.color = UIColor(red: CGFloat(light[10]), green: CGFloat(light[11]), blue: CGFloat(light[12]), alpha: 1)
                sun.components.set(lamp)
            }
            sun.look(at: .zero, from: SIMD3<Float>(light[6], light[7], light[8]) * 12, relativeTo: world)
        }

        // the light from all round, when it has changed enough to notice
        if light[67] != fresh {
            fresh = light[67]
            let top = SIMD3<Float>(light[68], light[69], light[70]), rim = SIMD3<Float>(light[71], light[72], light[73]), sea = SIMD3<Float>(light[74], light[75], light[76])
            Task { [weak world] in
                guard let world, let image = Scenery.skyImage(zenith: top, horizon: rim, below: sea),
                      let environment = try? await EnvironmentResource(equirectangular: image) else { return }
                world.components.set(ImageBasedLightComponent(source: .single(environment), intensityExponent: 0.6))
            }
        }

        // rain and snow, round where you are (the dome goes with you)
        if let dome {
            let wet = light[65], white = light[66], snowing = white > wet
            for (i, (drops, much)) in [(rain, snowing ? 0 : wet), (snow, snowing ? white : 0)].enumerated() {
                drops.position = dome.position + SIMD3<Float>(0, i == 0 ? 7 : 5, 0)
                let level = much < 0.05 ? 0 : min(6, 1 + Int(i == 0 ? pow(much / 16, 0.7) * 5 : much * 2))
                guard level != levels[i], var p = drops.components[ParticleEmitterComponent.self] else { continue }
                levels[i] = level
                p.isEmitting = level > 0
                if level > 0 { p.mainEmitter.birthRate = Float(i == 0 ? 500 : 180) * Float(level) }
                drops.components.set(p)
            }
        }

        // the dome's picture: not every frame, since the sky moves slowly, but at once while lightning plays
        frames += 1
        guard frames % Self.every == 1 || light[56] > 0.002, let commands = queue.makeCommandBuffer() else { return }
        var frame = Frame(sun: v(0), moon: v(3), horizon: v(13), zenith: v(16), glow: v(19), cloudLit: v(22), cloudShade: v(25), sunDisc: v(28), moonCol: v(31), fogCol: v(60),
                          milky: v(50), core: v(53), bolt: v(57), sea: v(79), drift: [light[37], light[38], light[39], light[40]],
                          turn0: v(41), turn1: v(44), turn2: v(47),
                          stars: light[34], cover: light[35], high: light[36], flash: light[56], fogK: light[63], exposure: light[64], scale: scale)
        let out = picture.replace(using: commands)
        guard let e = commands.makeComputeCommandEncoder() else { return commands.commit() }
        e.setComputePipelineState(kernel)
        e.setTexture(out, index: 0)
        e.setTexture(clouds, index: 1)
        e.setTexture(starMap, index: 2)
        e.setBytes(&frame, length: MemoryLayout<Frame>.stride, index: 0)
        e.dispatchThreads(MTLSize(width: Self.wide, height: Self.tall, depth: 1), threadsPerThreadgroup: MTLSize(width: 16, height: 16, depth: 1))
        e.endEncoding()
        commands.commit()
    }

    /// Rain, or snow, falling through a wide flat box overhead. Plainer than the web page's (sail/rain.js): it falls under her roofs too.
    private static func falling(snow: Bool) -> ParticleEmitterComponent {
        var p = ParticleEmitterComponent()
        p.isEmitting = false
        p.emitterShape = .box
        p.emitterShapeSize = [16, 0.5, 16]
        p.birthLocation = .volume
        p.birthDirection = .world
        p.emissionDirection = [0, -1, 0]
        p.speed = snow ? 1.3 : 7.5
        p.speedVariation = snow ? 0.4 : 1
        p.mainEmitter.spreadingAngle = snow ? 0.5 : 0.03
        p.mainEmitter.lifeSpan = snow ? 5 : 1.1
        p.mainEmitter.lifeSpanVariation = 0.1
        p.mainEmitter.size = snow ? 0.022 : 0.012
        p.mainEmitter.sizeVariation = 0.004
        p.mainEmitter.acceleration = [0, snow ? 0 : -3, 0]
        p.mainEmitter.color = .constant(.single(UIColor(white: 1, alpha: snow ? 0.9 : 0.45)))
        return p
    }

    /// A ball seen from inside, for a picture of all that is round, as Scenery.half but the whole of it: across the picture is the
    /// bearing, from south through west, north (the picture's middle) and east to south again; up it, from underfoot to overhead.
    /// The world's x is east and its z south, as the physics has them.
    static func ball(radius: Float) -> MeshResource? {
        let around = 96, up = 48
        var points: [SIMD3<Float>] = [], uv: [SIMD2<Float>] = [], indices: [UInt32] = []
        for j in 0...up {
            let h = (Float(j) / Float(up) - 0.5) * .pi
            for i in 0...around {
                let b = (Float(i) / Float(around) * 2 - 1) * .pi
                points.append(SIMD3<Float>(sin(b) * cos(h), sin(h), -cos(b) * cos(h)) * radius)
                uv.append([Float(i) / Float(around), Float(j) / Float(up)])
            }
        }
        for j in 0..<up {
            for i in 0..<around {
                let a = UInt32(j * (around + 1) + i), b = a + 1, c = a + UInt32(around + 1), d = c + 1
                indices += [a, b, c, b, d, c, a, c, b, b, c, d]         // both ways round, so that whichever faces in is seen
            }
        }
        var desc = MeshDescriptor(name: "sky")
        desc.positions = MeshBuffer(points)
        desc.textureCoordinates = MeshBuffer(uv)
        desc.primitives = .triangles(indices)
        return try? MeshResource.generate(from: [desc])
    }
}

extension Physics {
    /// The light now, sailing or moored (sim.js sky): dt, seconds since it was last asked for.
    func sky(_ dt: Double) -> [Float] {
        (sim?.invokeMethod("sky", withArguments: [dt])?.toArray() as? [NSNumber])?.map(\.floatValue) ?? []
    }
}
