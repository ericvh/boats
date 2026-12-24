import SwiftUI

/// Directions as a compass has them.
enum Compass {
    static let points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
    static func wrap(_ degrees: Double) -> Double { (degrees.truncatingRemainder(dividingBy: 360) + 360).truncatingRemainder(dividingBy: 360) }
    static func text(_ degrees: Double) -> String {
        let d = wrap(degrees)
        return String(format: "%03.0f° %@", d, points[Int((d / 45).rounded()) % 8])
    }
}

/// The weather to cast off into: where the wind blows from, its gusts, and the current. Under way the menu has the web page's own
/// Weather page (Menu.swift).
struct WeatherSection: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        Section {
            DirectionRow(label: "Wind from", degrees: model.windFrom, step: 15) { model.setWind(from: $0) }
            ChoiceRow(label: "Gusts", choices: AppModel.gusts, value: model.gust) { model.setGust($0) }
            ChoiceRow(label: "Current", choices: [(0, "None"), (0.5, "½ kn"), (1, "1 kn"), (2, "2 kn")], value: model.current) {
                model.setCurrent($0, to: model.currentTo)
            }
            if model.current > 0 {
                DirectionRow(label: "It runs towards", degrees: model.currentTo, step: 45) { model.setCurrent(model.current, to: $0) }
            }
        } header: {
            Text("Weather")
        } footer: {
            Text("The waves turn with the wind. The current carries the water, the waves and her with it.")
        }
    }
}

/// How she is loaded, and her polars and figures.
struct AboutSection: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        if let about = model.about {
            Section {
                if about.loads {
                    ChoiceRow(label: "Load", choices: [(0, "Light ship"), (1, "Loaded")], value: model.loaded ? 1 : 0) { model.load($0 > 0.5) }
                }
                NavigationLink("Polars and figures") { AboutView() }
            } header: {
                Text("The boat")
            } footer: {
                if about.loads {
                    Text("Loaded for a passage: full tanks, a crew of four and stores. She floats deeper and sails by polars of her own.")
                }
            }
        }
    }
}

/// A label, and a segment for each choice.
private struct ChoiceRow: View {
    let label: String
    let choices: [(Double, String)]
    let value: Double
    let set: (Double) -> Void

    var body: some View {
        HStack {
            Text(label).monospacedDigit()
            Spacer()
            Picker(label, selection: Binding(get: { value }, set: { set($0) })) {
                ForEach(choices, id: \.0) { Text($0.1).tag($0.0) }
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            .frame(maxWidth: 270)
        }
    }
}

/// A direction: turn it a step at a time, or pick a point of the compass.
private struct DirectionRow: View {
    let label: String
    let degrees: Double
    let step: Double
    let set: (Double) -> Void

    var body: some View {
        HStack {
            Text("\(label) \(Compass.text(degrees))").monospacedDigit()
            Spacer()
            Button(String(format: "−%.0f°", step)) { set(degrees - step) }.buttonStyle(.bordered)
            Button(String(format: "+%.0f°", step)) { set(degrees + step) }.buttonStyle(.bordered)
            Menu("Point") {
                ForEach(Array(Compass.points.enumerated()), id: \.offset) { i, name in
                    Button(name) { set(Double(i) * 45) }
                }
            }
            .buttonStyle(.bordered)
        }
    }
}
