import CoreGraphics
import Foundation
import ImageIO
import JavaScriptCore
import RealityKit
import simd

/// Real places: the coast, hills and sea bed round a spot on Earth, as the web page has them (src/sail/place.js). What a place
/// is, and what happens on arriving there, is the simulator's own (sim/place.js on src/sail/terrain.js); this does the three
/// things JavaScriptCore cannot: it fetches what the simulator asks for (map tiles, the weather), it reads pictures (the tiles
/// of heights, and the photographs the land is coloured with), and it draws the land.
///
/// The land is 26 km square, and the sky is a ball 600 m across the boat, so what lies beyond the sea's own disc is drawn nearer
/// than it is: every point further than `clear` from your eyes is brought in along its line of sight, the further the nearer
/// to `rim`, each frame. From where you stand that looks as it should, and things still hide what is behind them.
///
/// `group` hangs on Regatta's, so it is in the physics' own coordinates: x east, z south, metres from the middle of the chart.
@MainActor
final class Places {
    let group = Entity()
    /// The land is up and to be seen.
    private(set) var shown = false

    /// Up to here the land is where it is; nothing of it is drawn beyond `rim` (inside the sky, and the sea's disc ends between them).
    private static let clear: Float = 545, rim: Float = 585

    /// A piece of the land (terrain.js chunk()): its mesh, and where its points really are.
    private struct Piece {
        let entity: ModelEntity, mesh: LowLevelMesh, at: [SIMD3<Float>], step: Int
    }
    private var pieces: [Int: Piece] = [:]
    private var tag = 0                          // which place the pieces are of (sim/place.js landNow)
    private var material = PhysicallyBasedMaterial()
    private var painted = 0                      // the place whose photographs are on the material
    private var frame = 0
    // what stands there (sim/landmarks.js): one mesh of all the buildings and bridges, and the lamps of the lighthouses and tall roofs
    private var marks: Piece?
    private var marksAre = 0                     // which laying-out of them is drawn (landNow().marks; 0: none)
    private struct Lamp {
        let entity: ModelEntity, at: SIMD3<Float>, period: Float, flashes: Float
    }
    private var lamps: [Lamp] = []
    private var time: Float = 0

    init() {
        group.name = "place"
        group.isEnabled = false
        material.baseColor = .init(tint: .init(red: 0.36, green: 0.42, blue: 0.28, alpha: 1))
        material.roughness = 1.0
        material.metallic = 0.0
    }

    /// Each frame while sailing. eye: where your eyes are, in the world.
    func update(_ model: AppModel, dt: Double, eye: SIMD3<Float>, sky: Entity) {
        guard let sim = model.physics.sim else { return }
        fetch(sim, dt: dt)
        guard let now = sim.invokeMethod("land", withArguments: []), now.isObject, let place = now.toDictionary(),
              let tag = (place["tag"] as? NSNumber)?.intValue else {
            if self.tag != 0 { clear() }
            return
        }
        var fresh = false
        if tag != self.tag {
            clear()
            self.tag = tag
            fresh = true
            Self.photos = Self.photos.filter { $0.key >= tag }          // the photographs of places left behind
            material.baseColor = .init(tint: .init(red: 0.36, green: 0.42, blue: 0.28, alpha: 1))      // until this place's own are on it
            painted = 0
        }
        if painted != tag, let photo = Self.photos[tag]?.makeImage() { paint(photo, for: tag) }
        shown = model.menu.now.around.isEmpty                           // a picture all round has its own land
        group.isEnabled = shown
        // one piece a frame is made, or made finer or coarser, the nearest first
        if let piece = sim.invokeMethod("landPiece", withArguments: [Double(eye.x), Double(eye.z), fresh]), piece.isObject { take(piece, sky: sky) }
        let standing = (place["marks"] as? NSNumber)?.intValue ?? 0
        if standing != marksAre { stand(standing, sim: sim, sky: sky) }
        guard shown else { return }
        let level = Float((place["level"] as? NSNumber)?.doubleValue ?? 0)
        frame += 1
        time += Float(dt)
        if let marks, frame % 2 == 0 { Self.bring(marks, eye: eye, level: level) }
        if !lamps.isEmpty { light(sim.invokeMethod("light", withArguments: [])?.toString() ?? "day", eye: eye, level: level) }
        for (key, p) in pieces where p.step < 2 || (key + frame) % p.step == 0 { Self.bring(p, eye: eye, level: level) }      // the far, coarse pieces less often
    }

    /// Off the water, or away from the place.
    func clear() {
        for p in pieces.values { p.entity.removeFromParent() }
        pieces = [:]
        marks?.entity.removeFromParent()
        marks = nil
        for l in lamps { l.entity.removeFromParent() }
        lamps = []
        marksAre = 0
        tag = 0
        shown = false
        group.isEnabled = false
    }

    // MARK: the land

    /// A piece from sim/place.js landNext(): { key, step, pos, nor, uv, idx }, or { key, gone } where it is all under water.
    private func take(_ piece: JSValue, sky: Entity) {
        guard let key = piece.forProperty("key")?.toNumber()?.intValue else { return }
        pieces.removeValue(forKey: key)?.entity.removeFromParent()
        guard piece.forProperty("gone")?.toBool() != true, let step = piece.forProperty("step")?.toNumber()?.intValue,
              let pos = Self.floats(piece.forProperty("pos")), let nor = Self.floats(piece.forProperty("nor")), let uv = Self.floats(piece.forProperty("uv")),
              let idx = Self.indices(piece.forProperty("idx")) else { return }
        guard let made = Self.piece(pos, nor, uv, idx, step: step, material: material, sky: sky) else { return }
        group.addChild(made.entity)
        pieces[key] = made
    }

    /// A mesh whose points can be moved each frame: three numbers a point in pos and nor, two in uv; idx, its triangles.
    private static func piece(_ pos: [Float], _ nor: [Float], _ uv: [Float], _ idx: [UInt32], step: Int, material: any RealityKit.Material, sky: Entity) -> Piece? {
        let n = pos.count / 3
        guard n > 0, nor.count == n * 3, uv.count == n * 2, !idx.isEmpty, idx.allSatisfy({ $0 < UInt32(n) }) else { return nil }
        var desc = LowLevelMesh.Descriptor()
        desc.vertexCapacity = n
        desc.indexCapacity = idx.count
        desc.indexType = .uint32
        desc.vertexAttributes = [
            .init(semantic: .position, format: .float3, offset: 0),
            .init(semantic: .normal, format: .float3, offset: 12),
            .init(semantic: .uv0, format: .float2, offset: 24),
        ]
        desc.vertexLayouts = [.init(bufferIndex: 0, bufferStride: 32)]
        guard let mesh = try? LowLevelMesh(descriptor: desc) else { return nil }
        var at: [SIMD3<Float>] = []
        at.reserveCapacity(n)
        mesh.withUnsafeMutableBytes(bufferIndex: 0) { raw in
            let out = raw.bindMemory(to: Float.self)
            for i in 0..<n {
                at.append([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]])
                let o = i * 8
                out[o] = pos[i * 3]; out[o + 1] = pos[i * 3 + 1]; out[o + 2] = pos[i * 3 + 2]
                out[o + 3] = nor[i * 3]; out[o + 4] = nor[i * 3 + 1]; out[o + 5] = nor[i * 3 + 2]
                out[o + 6] = uv[i * 2]; out[o + 7] = 1 - uv[i * 2 + 1]           // a picture's v runs up; the chart's runs south
            }
        }
        mesh.withUnsafeMutableIndices { raw in
            let out = raw.bindMemory(to: UInt32.self)
            for (i, v) in idx.enumerated() { out[i] = v }
        }
        // its points are moved every frame, so its bounds are the whole of what can be seen
        let far: Float = 14000
        mesh.parts.replaceAll([LowLevelMesh.Part(indexCount: idx.count, topology: .triangle, bounds: BoundingBox(min: [-far, -200, -far], max: [far, 3000, far]))])
        guard let resource = try? MeshResource(from: mesh) else { return nil }
        let entity = ModelEntity(mesh: resource, materials: [material])
        entity.name = "land"
        entity.components.set(ImageBasedLightReceiverComponent(imageBasedLight: sky))
        return Piece(entity: entity, mesh: mesh, at: at, step: step)
    }

    // MARK: what stands on it

    /// The landmarks as sim/landmarks.js mesh() gives them: every corner has its colour's place in a strip of colours.
    private func stand(_ which: Int, sim: JSValue, sky: Entity) {
        marks?.entity.removeFromParent()
        marks = nil
        for l in lamps { l.entity.removeFromParent() }
        lamps = []
        marksAre = which
        guard which > 0, let m = sim.invokeMethod("landmarks", withArguments: []), m.isObject,
              let pos = Self.floats(m.forProperty("pos")), let nor = Self.floats(m.forProperty("nor")), let uv = Self.floats(m.forProperty("uv")),
              let palette = Self.colours(m.forProperty("palette")) else { return }
        var paint = PhysicallyBasedMaterial()
        paint.roughness = 0.85
        paint.metallic = 0.0
        paint.faceCulling = .none                                       // walls are seen from both sides, as on the web page
        paint.baseColor = .init(tint: .init(white: 0.7, alpha: 1))
        if let strip = Self.strip(palette), let texture = try? TextureResource(image: strip, options: .init(semantic: .color, mipmapsMode: .none)) {
            paint.baseColor = .init(tint: .white, texture: .init(texture))
        }
        if let made = Self.piece(pos, nor, uv, (0..<UInt32(pos.count / 3)).map { $0 }, step: 2, material: paint, sky: sky) {
            made.entity.name = "landmarks"
            group.addChild(made.entity)
            marks = made
        }
        let list = (m.forProperty("lamps")?.toArray() ?? []).compactMap { ($0 as? NSNumber)?.floatValue }
        let ball = MeshResource.generateSphere(radius: 1)
        for i in stride(from: 0, to: list.count - 7, by: 8) {
            let glow = UnlitMaterial(color: .init(red: CGFloat(list[i + 3]), green: CGFloat(list[i + 4]), blue: CGFloat(list[i + 5]), alpha: 1))
            let e = ModelEntity(mesh: ball, materials: [glow])
            e.name = "lamp"
            e.isEnabled = false
            group.addChild(e)
            lamps.append(Lamp(entity: e, at: [list[i], list[i + 1], list[i + 2]], period: list[i + 6], flashes: list[i + 7]))
        }
    }

    /// The lamps, from dusk to dawn: each where it is seen, as large to the eye far off as near, and the lighthouses flashing
    /// as the web page has them (so many flashes, 1.6 s apart, in each period).
    private func light(_ now: String, eye: SIMD3<Float>, level: Float) {
        let lit = now != "day"
        for l in lamps {
            var on = lit
            if on, l.period > 0 {
                let u = time.truncatingRemainder(dividingBy: l.period)
                on = (u / 1.6).rounded(.down) < l.flashes && u.truncatingRemainder(dividingBy: 1.6) < 0.7
            }
            l.entity.isEnabled = on
            guard on else { continue }
            var q = l.at
            q.y -= level
            let d = q - eye, r = simd_length(d)
            if r > Self.clear {
                let x = r - Self.clear, room = Self.rim - Self.clear
                q = eye + d * ((Self.clear + room * x / (x + room)) / r)
            }
            l.entity.position = q
            l.entity.scale = .init(repeating: max(0.25, simd_distance(q, eye) * 0.0012))
        }
    }

    /// The colours side by side, four pixels each, one row.
    private static func strip(_ rgb: [UInt8]) -> CGImage? {
        let n = rgb.count / 3, each = 4
        guard n > 0 else { return nil }
        var px = [UInt8]()
        px.reserveCapacity(n * each * 4)
        for i in 0..<n { for _ in 0..<each { px += [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2], 255] } }
        guard let from = CGDataProvider(data: Data(px) as CFData), let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        return CGImage(width: n * each, height: 1, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: n * each * 4, space: space,
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue), provider: from, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
    }

    /// Put a piece's points where they are to be drawn: lowered by the tide (the sea is always at 0 here), and those beyond `clear`
    /// brought in along the line from your eyes.
    private static func bring(_ p: Piece, eye: SIMD3<Float>, level: Float) {
        let room = rim - clear
        p.mesh.withUnsafeMutableBytes(bufferIndex: 0) { raw in
            let out = raw.bindMemory(to: Float.self)
            for (i, real) in p.at.enumerated() {
                var q = real
                q.y -= level
                let d = q - eye, r = simd_length(d)
                if r > clear {
                    let x = r - clear
                    q = eye + d * ((clear + room * x / (x + room)) / r)
                }
                let o = i * 8
                out[o] = q.x; out[o + 1] = q.y; out[o + 2] = q.z
            }
        }
    }

    /// The photographs of the land, once they are all fetched, on every piece.
    private func paint(_ photo: CGImage, for tag: Int) {
        painted = tag
        Task {
            guard let texture = try? await TextureResource(image: photo, options: .init(semantic: .color)), self.painted == tag else { return }
            self.material.baseColor = .init(tint: .white, texture: .init(texture))
            for p in self.pieces.values { p.entity.model?.materials = [self.material] }
        }
    }

    // MARK: numbers to and from the simulator

    /// A Float32Array's numbers.
    private static func floats(_ v: JSValue?) -> [Float]? {
        guard let v, v.isObject, let ctx = v.context?.jsGlobalContextRef, let ref = v.jsValueRef, JSValueGetTypedArrayType(ctx, ref, nil) == kJSTypedArrayTypeFloat32Array,
              let bytes = JSObjectGetTypedArrayBytesPtr(ctx, ref, nil) else { return nil }
        let n = JSObjectGetTypedArrayLength(ctx, ref, nil), from = JSObjectGetTypedArrayByteOffset(ctx, ref, nil)
        return Array(UnsafeBufferPointer(start: (bytes + from).assumingMemoryBound(to: Float.self), count: n))
    }
    /// A Uint32Array's.
    private static func indices(_ v: JSValue?) -> [UInt32]? {
        guard let v, v.isObject, let ctx = v.context?.jsGlobalContextRef, let ref = v.jsValueRef, JSValueGetTypedArrayType(ctx, ref, nil) == kJSTypedArrayTypeUint32Array,
              let bytes = JSObjectGetTypedArrayBytesPtr(ctx, ref, nil) else { return nil }
        let n = JSObjectGetTypedArrayLength(ctx, ref, nil), from = JSObjectGetTypedArrayByteOffset(ctx, ref, nil)
        return Array(UnsafeBufferPointer(start: (bytes + from).assumingMemoryBound(to: UInt32.self), count: n))
    }
    /// A Uint8Array's.
    private static func colours(_ v: JSValue?) -> [UInt8]? {
        guard let v, v.isObject, let ctx = v.context?.jsGlobalContextRef, let ref = v.jsValueRef, JSValueGetTypedArrayType(ctx, ref, nil) == kJSTypedArrayTypeUint8Array,
              let bytes = JSObjectGetTypedArrayBytesPtr(ctx, ref, nil) else { return nil }
        let n = JSObjectGetTypedArrayLength(ctx, ref, nil), from = JSObjectGetTypedArrayByteOffset(ctx, ref, nil)
        return Array(UnsafeBufferPointer(start: (bytes + from).assumingMemoryBound(to: UInt8.self), count: n))
    }
    /// Bytes as a Uint8Array of the simulator's.
    private static func bytes(_ data: Data, in context: JSContext) -> JSValue? {
        let n = data.count, room = UnsafeMutableRawPointer.allocate(byteCount: max(n, 1), alignment: 8)
        data.copyBytes(to: room.assumingMemoryBound(to: UInt8.self), count: n)
        guard let made = JSObjectMakeTypedArrayWithBytesNoCopy(context.jsGlobalContextRef, kJSTypedArrayTypeUint8Array, room, n, { bytes, _ in bytes?.deallocate() }, nil, nil) else { return nil }
        return JSValue(jsValueRef: made, in: context)
    }

    // MARK: fetching

    /// What the simulator has asked for (sim/place.js net()): [id, address, kind, ...].
    private struct Wanted {
        let id: Int, url: URL, kind: String
        var photo: (tag: Int, u: Double, v: Double, s: Double)?
    }
    private var waiting: [Wanted] = []
    private var busy: [String: Int] = [:]        // how many are being fetched from each host
    private var told = false
    /// As many at once from one host: OpenFreeMap asks apps for four at most.
    private static let atOnce = 4
    private static let session: URLSession = {
        let c = URLSessionConfiguration.default
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1"
        c.httpAdditionalHeaders = ["User-Agent": "BoatWalk/\(version) (visionOS)"]       // OpenFreeMap asks apps to say who they are
        c.timeoutIntervalForRequest = 20
        return URLSession(configuration: c)
    }()

    private func fetch(_ sim: JSValue, dt: Double) {
        if !told { told = true; _ = sim.invokeMethod("online", withArguments: [true]) }
        for q in sim.invokeMethod("netNow", withArguments: [dt])?.toArray() ?? [] {
            guard let q = q as? [Any], q.count >= 3, let id = (q[0] as? NSNumber)?.intValue, let address = q[1] as? String, let kind = q[2] as? String else { continue }
            guard let url = URL(string: address), url.scheme == "https" else { _ = sim.invokeMethod("netGot", withArguments: [id, 0, NSNull(), 0]); continue }
            var w = Wanted(id: id, url: url, kind: kind)
            let more = q.dropFirst(3).compactMap { ($0 as? NSNumber)?.doubleValue }
            if kind == "photo", more.count >= 4 { w.photo = (Int(more[0]), more[1], more[2], more[3]) }
            waiting.append(w)
        }
        var later: [Wanted] = []
        for w in waiting {
            let host = w.url.host ?? ""
            if busy[host, default: 0] >= Self.atOnce { later.append(w); continue }
            busy[host, default: 0] += 1
            Task { [weak self] in
                let got = await Self.get(w.url)
                self?.busy[host, default: 1] -= 1
                self?.give(w, got, to: sim)
            }
        }
        waiting = later
    }

    /// The answer, or nil when there was none. A service that says "too many, wait" is waited for, once.
    private static func get(_ url: URL) async -> (status: Int, data: Data)? {
        for again in [true, false] {
            guard let (data, response) = try? await session.data(from: url), let http = response as? HTTPURLResponse else { return nil }
            if http.statusCode == 429, again {
                let wait = min(max(Double(http.value(forHTTPHeaderField: "Retry-After") ?? "") ?? 2, 1), 15)
                try? await Task.sleep(for: .seconds(wait))
                continue
            }
            return (http.statusCode, data)
        }
        return nil
    }

    private func give(_ w: Wanted, _ got: (status: Int, data: Data)?, to sim: JSValue) {
        guard let got, let context = sim.context else { _ = sim.invokeMethod("netGot", withArguments: [w.id, 0, NSNull(), 0]); return }
        var body: Any = NSNull(), n = 0, status = got.status
        if (200..<300).contains(status), status != 204 {
            switch w.kind {
            case "text": body = String(decoding: got.data, as: UTF8.self)
            case "bytes": body = Self.bytes(got.data, in: context) ?? NSNull()
            case "pixels":
                if let p = Self.pixels(got.data), let made = Self.bytes(p.rgba, in: context) { body = made; n = p.n } else { status = 0 }
            case "photo":
                if let at = w.photo, let image = Self.picture(got.data) { Self.photo(image, of: at.tag, u: at.u, v: at.v, s: at.s) }
            default: break
            }
        }
        _ = sim.invokeMethod("netGot", withArguments: [w.id, status, body, n])
    }

    // MARK: pictures

    private static func picture(_ data: Data) -> CGImage? {
        guard let source = CGImageSourceCreateWithData(data as CFData, nil) else { return nil }
        return CGImageSourceCreateImageAtIndex(source, 0, nil)
    }

    /// A square picture's pixels as they are in the file, red, green, blue and a fourth byte each: a tile of heights, whose colours
    /// are numbers, so nothing may be done to them on the way. Taken straight from the decoded picture where its layout is a plain
    /// one; drawn into a bitmap of the picture's own colour space otherwise.
    private static func pixels(_ data: Data) -> (rgba: Data, n: Int)? {
        guard let image = picture(data), image.width > 0, image.width == image.height else { return nil }
        let n = image.width, each = image.bitsPerPixel / 8, row = image.bytesPerRow
        var out = Data(count: n * n * 4)
        if image.bitsPerComponent == 8, each == 3 || each == 4, image.colorSpace?.model == .rgb, let raw = image.dataProvider?.data as Data?, raw.count >= row * (n - 1) + n * each {
            let alpha = image.alphaInfo, first = alpha == .first || alpha == .premultipliedFirst || alpha == .noneSkipFirst
            let little = image.bitmapInfo.contains(.byteOrder32Little) && each == 4
            // where red is in each pixel, and which way to blue
            let red = each == 3 ? 0 : little ? (first ? 2 : 3) : (first ? 1 : 0), way = little ? -1 : 1
            raw.withUnsafeBytes { (src: UnsafeRawBufferPointer) in
                out.withUnsafeMutableBytes { (dst: UnsafeMutableRawBufferPointer) in
                    for y in 0..<n {
                        for x in 0..<n {
                            let i = y * row + x * each + red, o = (y * n + x) * 4
                            dst[o] = src[i]; dst[o + 1] = src[i + way]; dst[o + 2] = src[i + 2 * way]; dst[o + 3] = 255
                        }
                    }
                }
            }
            return (out, n)
        }
        let space = image.colorSpace.flatMap { $0.model == .rgb ? $0 : nil } ?? CGColorSpaceCreateDeviceRGB()
        let drawn = out.withUnsafeMutableBytes { (dst: UnsafeMutableRawBufferPointer) -> Bool in
            guard let g = CGContext(data: dst.baseAddress, width: n, height: n, bitsPerComponent: 8, bytesPerRow: n * 4, space: space,
                                    bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return false }
            g.interpolationQuality = .none
            g.setBlendMode(.copy)
            g.draw(image, in: CGRect(x: 0, y: 0, width: n, height: n))
            return true
        }
        return drawn ? (out, n) : nil
    }

    /// The photographs of each place's land, painted as they come: one picture of the whole square, north at the top.
    private static var photos: [Int: CGContext] = [:]
    private static let photoSize = 2048

    /// A tile of the photographs: its left, top and size as fractions of the square.
    private static func photo(_ image: CGImage, of tag: Int, u: Double, v: Double, s: Double) {
        let n = CGFloat(photoSize)
        if photos[tag] == nil {
            guard let space = CGColorSpace(name: CGColorSpace.sRGB),
                  let g = CGContext(data: nil, width: photoSize, height: photoSize, bitsPerComponent: 8, bytesPerRow: 0, space: space, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return }
            g.setFillColor(red: 0.36, green: 0.42, blue: 0.28, alpha: 1)          // where no photograph comes, as the web page has it
            g.fill(CGRect(x: 0, y: 0, width: n, height: n))
            g.interpolationQuality = .high
            photos[tag] = g
        }
        // a bitmap's y runs up from its bottom row
        photos[tag]?.draw(image, in: CGRect(x: u * n, y: n - (v + s) * n - 0.5, width: s * n + 0.5, height: s * n + 0.5))
    }
}
