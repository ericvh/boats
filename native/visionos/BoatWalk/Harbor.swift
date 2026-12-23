import SwiftUI

/// Boats of one kind, as the lists have them: blue water, keelboats and so on. The physics says which is which (src/sail/groups.js).
struct BoatGroup: Identifiable {
    let id: String
    let name: String
    let boats: [Boat]

    /// The boats by the physics' groups, without the empty ones. A boat it doesn't know goes with the others at the end.
    static func sort(_ boats: [Boat], by groups: [(id: String, name: String, boats: [String])]) -> [BoatGroup] {
        let known = Set(groups.flatMap(\.boats))
        var out = groups.map { g in BoatGroup(id: g.id, name: g.name, boats: boats.filter { g.boats.contains($0.id) }) }
        out.append(BoatGroup(id: "unknown", name: "Other boats", boats: boats.filter { !known.contains($0.id) }))
        return out.filter { !$0.boats.isEmpty }
    }
}

extension AppModel {
    /// The boats in your harbor, by group, and the one you're on whether she is in it or not.
    var harbor: [BoatGroup] {
        groups.map { g in BoatGroup(id: g.id, name: g.name, boats: g.boats.filter { !notInHarbor.contains($0.id) || $0.id == boatID }) }
            .filter { !$0.boats.isEmpty }
    }

    /// The boats a mixture of other boats is picked from: those in your harbor that can sail.
    var rivals: [String] { boats.map(\.id).filter { !notInHarbor.contains($0) && physics.canSail($0) } }

    /// Take boats into your harbor, or leave them out.
    func moor(_ boats: [Boat], _ on: Bool) {
        let ids = boats.map(\.id)
        if on { notInHarbor.subtract(ids) } else { notInHarbor.formUnion(ids) }
    }
}

/// Which boats you want to see, by group.
struct HarborView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        Form {
            ForEach(model.groups) { group in
                let n = group.boats.count(where: { !model.notInHarbor.contains($0.id) })
                Section {
                    Toggle(isOn: Binding(get: { n > 0 }, set: { model.moor(group.boats, $0) })) {
                        Text(group.name).font(.headline)
                    }
                    DisclosureGroup("\(n) of \(group.boats.count) boats") {
                        ForEach(group.boats) { boat in
                            Toggle(boat.name, isOn: Binding(get: { !model.notInHarbor.contains(boat.id) }, set: { model.moor([boat], $0) }))
                        }
                    }
                }
            }
            Section {} footer: {
                Text("Boats you leave out stay out of the list of boats, and out of a mixture of other boats. The boat you're on stays in the list until you choose another.")
            }
        }
        .navigationTitle("My harbor")
    }
}
