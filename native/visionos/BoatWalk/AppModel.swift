import Foundation
import Observation

/// A place to stand, as the web walkthrough lists it: t metres to starboard, s metres forward of the stern,
/// y the rough floor height, heading degrees clockwise from the bow.
struct Place: Codable, Identifiable, Hashable, Sendable {
    let id: String
    let label: String
    let t: Float
    let s: Float
    let y: Float
    let heading: Float

    /// The same point in boat space (x to starboard, y up, -z forward), as in the glTF.
    var point: SIMD3<Float> { [t, y, -s] }
}

/// One bundled boat: Boats/<id>.usdz and Boats/<id>.json, written by tools/convert.py.
struct Boat: Codable, Identifiable, Hashable, Sendable {
    let id: String
    let name: String
    let places: [Place]

    var modelURL: URL? { Bundle.main.url(forResource: id, withExtension: "usdz", subdirectory: "Boats") }

    static func bundled() -> [Boat] {
        guard let urls = Bundle.main.urls(forResourcesWithExtension: "json", subdirectory: "Boats") else { return [] }
        let decoder = JSONDecoder()
        return urls.compactMap { try? decoder.decode(Boat.self, from: Data(contentsOf: $0)) }
            .sorted { $0.name < $1.name }
    }
}

@MainActor @Observable
final class AppModel {
    let boats = Boat.bundled()
    var boatID: String
    /// Where to stand aboard; changed by the place buttons, or set to nil when a tap on the deck moves you.
    var placeID: String?
    /// Bumped to ask the immersive view to stand at placeID again, even if it has not changed.
    var standRequest = 0
    var aboard = false
    var status = ""

    init() {
        let first = boats.first { $0.id == "cruisingcat51" } ?? boats.first
        boatID = first?.id ?? ""
        placeID = first?.places.first?.id
    }

    var boat: Boat? { boats.first { $0.id == boatID } }
    var place: Place? { boat?.places.first { $0.id == placeID } }

    func choose(boat id: String) {
        boatID = id
        placeID = boat?.places.first?.id
        standRequest += 1
    }

    func stand(at id: String) {
        placeID = id
        standRequest += 1
    }
}
