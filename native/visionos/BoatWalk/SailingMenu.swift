import SwiftUI

/// The panel while she sails: the web page's menu, a page at a time. The pages are down the side, the page's rows of buttons beside
/// them, and along the bottom, whatever page is open, what you may want in a hurry: her course, a tack, the helm and the sheets.
struct SailingMenu<AppPage: View>: View {
    @Environment(AppModel.self) private var model
    /// The page of the app's own odds and ends (PanelView).
    @ViewBuilder let appPage: () -> AppPage

    var body: some View {
        HStack(spacing: 0) {
            side.frame(width: 190)
            Divider()
            VStack(alignment: .leading, spacing: 0) {
                header
                Divider()
                switch model.menu.page {
                case MenuModel.together: Form { RoomSection(model: model, room: model.together) }
                case MenuModel.app: appPage()
                default: page
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
        .ornament(attachmentAnchor: .scene(.bottom), contentAlignment: .top) { QuickBar().padding(.top, 12) }
    }

    private var side: some View {
        VStack(spacing: 8) {
            ScrollView {
                VStack(spacing: 4) {
                    ForEach(model.menu.pages) { p in
                        Button { model.menu.page = p.id } label: {
                            Label(p.name, systemImage: p.icon).frame(maxWidth: .infinity, alignment: .leading)
                        }
                        .buttonStyle(PageButton(open: p.id == model.menu.page))
                    }
                }
                .padding(.horizontal, 12).padding(.vertical, 4)
            }
            Button("Back to the mooring") { model.stopSailing() }
                .buttonStyle(.bordered).font(.callout)
                .padding(.bottom, 14)
        }
    }

    /// Her numbers, what the crew has to say about them, and what was last said on the water.
    private var header: some View {
        let r = model.readout, said = model.racing.said
        return VStack(alignment: .leading, spacing: 4) {
            Text(String(format: "%.1f kn  ·  %.0f° to the wind (%@)  ·  %03.0f°  ·  heel %.0f°", r.bsp, abs(r.twa), r.twa < 0 ? "port" : "starboard", Compass.wrap(r.heading), abs(r.heel)))
                .font(.headline.monospacedDigit())
            Text(String(format: "Wind %.0f kn, waves %.1f m, over the ground %.1f kn towards %@", r.tws, model.waveHeight, r.sog, Compass.text(r.cog)))
                .font(.callout.monospacedDigit()).foregroundStyle(.secondary)
            // always there, so that the buttons below don't jump as it comes and goes
            Label(said.isEmpty ? model.hint.isEmpty ? "All's well" : model.hint : said, systemImage: said.isEmpty ? "exclamationmark.bubble" : "megaphone")
                .font(.callout).lineLimit(2, reservesSpace: true)
                .opacity(said.isEmpty && model.hint.isEmpty ? 0.35 : 1)
        }
        .padding(.horizontal, 24).padding(.vertical, 12)
    }

    private var page: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                if model.menu.page == "sail", model.handHelm { Wheel() }
                ForEach(Array(model.menu.rows.enumerated()), id: \.offset) { r, row in
                    MenuRowView(row: row) { i in model.menu.press(r, i, row.items[i].text, model) }
                    if r == 0, model.menu.page == "race", let order = model.racing.status?.order, order.count > 1 { Standings(order: order) }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(24)
        }
        .id(model.menu.page)                   // each page from its top
    }
}

/// The wheel, on the panel, while you have it.
private struct Wheel: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        @Bindable var model = model
        HStack(spacing: 12) {
            Text("Port").font(.footnote)
            Slider(value: $model.wheel, in: -1...1)
            Text("Starboard").font(.footnote)
            Button("Centre") { model.wheel = 0 }.buttonStyle(.bordered)
        }
    }
}

private struct MenuRowView: View {
    let row: MenuRow
    let press: (Int) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            if !row.label.isEmpty {
                Text(row.label).font(.callout.monospacedDigit()).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
            }
            if row.slide.count == 2, row.items.count > 1 {
                RowSlider(row: row, press: press)
            } else if !row.items.isEmpty {
                Flow(spacing: 10) {
                    ForEach(Array(row.items.enumerated()), id: \.offset) { i, item in
                        Button { press(i) } label: { Text(item.text).monospacedDigit().padding(.horizontal, item.big ? 14 : 2) }
                            .buttonStyle(ChoiceButton(on: item.on, big: item.big))
                            .disabled(item.off)
                    }
                }
            }
        }
    }
}

/// A row that is a slider: it stands at the item in force, and each place it is moved to is pressed as that item's button would be.
private struct RowSlider: View {
    let row: MenuRow
    let press: (Int) -> Void
    @State private var held: Double?                // while a hand has it, it stays with the hand

    private var place: Double { Double(row.items.firstIndex { $0.on } ?? 0) }

    var body: some View {
        HStack(spacing: 12) {
            Text(row.slide[0]).font(.footnote)
            Slider(value: Binding(get: { held ?? place }, set: { v in
                let was = Int((held ?? place).rounded()), i = Int(v.rounded())
                held = v
                if i != was, row.items.indices.contains(i) { press(i) }
            }), in: 0...Double(row.items.count - 1), step: 1) { holding in
                held = holding ? held ?? place : nil
            }
            .accessibilityLabel("\(row.slide[0]) to \(row.slide[1])")
            Text(row.slide[1]).font(.footnote)
        }
        .disabled(row.items.contains { $0.off })
    }
}

/// A button of a row: filled in when it is the choice in force, or the one thing to do. As tall as a pinch wants.
private struct ChoiceButton: ButtonStyle {
    let on: Bool, big: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(big ? .headline : .callout.weight(.medium))
            .padding(.horizontal, 14)
            .frame(minWidth: 60, minHeight: big ? 56 : 48)
            .background(on ? AnyShapeStyle(Color.accentColor) : big ? AnyShapeStyle(Color.accentColor.opacity(0.45)) : AnyShapeStyle(.white.opacity(0.12)), in: .rect(cornerRadius: 14))
            .contentShape(.hoverEffect, .rect(cornerRadius: 14))
            .hoverEffect()
            .opacity(configuration.isPressed ? 0.6 : 1)
            .accessibilityAddTraits(on ? .isSelected : [])
    }
}

private struct PageButton: ButtonStyle {
    let open: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.callout.weight(open ? .semibold : .regular))
            .padding(.horizontal, 14)
            .frame(minHeight: 44)
            .background(open ? AnyShapeStyle(.white.opacity(0.22)) : AnyShapeStyle(.clear), in: .rect(cornerRadius: 12))
            .contentShape(.rect(cornerRadius: 12))
            .contentShape(.hoverEffect, .rect(cornerRadius: 12))
            .hoverEffect()
            .opacity(configuration.isPressed ? 0.6 : 1)
            .accessibilityAddTraits(open ? .isSelected : [])
    }
}

/// Below the panel, whatever page is open.
private struct QuickBar: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        HStack(spacing: 10) {
            turn(-10); turn(-2)
            Button(model.menu.now.turn) { model.physics.turnAbout() }.buttonStyle(ChoiceButton(on: false, big: true))
            turn(2); turn(10)
            Divider().frame(height: 36)
            Button("I steer") { model.takeHelm(true) }.buttonStyle(ChoiceButton(on: model.handHelm, big: false))
            Button("Pilot") { if model.handHelm { model.takeHelm(false) } }.buttonStyle(ChoiceButton(on: !model.handHelm, big: false))
            Divider().frame(height: 36)
            Button("Crew trims") { model.physics.crewTrims(!model.readout.crewTrims) }.buttonStyle(ChoiceButton(on: model.readout.crewTrims, big: false))
        }
        .padding(.horizontal, 18).padding(.vertical, 12)
        .glassBackgroundEffect()
    }

    private func turn(_ d: Int) -> some View {
        Button { model.physics.turn(by: Double(d)) } label: {
            Label("\(abs(d))°", systemImage: d < 0 ? "chevron.left" : "chevron.right")
                .labelStyle(TurnLabel(before: d < 0))
        }
        .buttonStyle(ChoiceButton(on: false, big: false))
        .accessibilityLabel("\(abs(d)) degrees to \(d < 0 ? "port" : "starboard")")
    }
}

private struct TurnLabel: LabelStyle {
    let before: Bool
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 4) {
            if before { configuration.icon }
            configuration.title.monospacedDigit()
            if !before { configuration.icon }
        }
    }
}

/// Its views side by side, each as wide as it wants to be, and on to the next line when there is no room.
struct Flow: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let at = places(subviews, width: proposal.width ?? .infinity)
        return CGSize(width: at.map(\.maxX).max() ?? 0, height: at.map(\.maxY).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (view, r) in zip(subviews, places(subviews, width: bounds.width)) {
            view.place(at: CGPoint(x: bounds.minX + r.minX, y: bounds.minY + r.minY), proposal: ProposedViewSize(r.size))
        }
    }

    private func places(_ views: Subviews, width: CGFloat) -> [CGRect] {
        var out: [CGRect] = [], x: CGFloat = 0, y: CGFloat = 0, row: CGFloat = 0
        for v in views {
            var size = v.sizeThatFits(.unspecified)
            if size.width > width { size = v.sizeThatFits(ProposedViewSize(width: width, height: nil)) }
            if x > 0, x + size.width > width { x = 0; y += row + spacing; row = 0 }
            out.append(CGRect(origin: CGPoint(x: x, y: y), size: size))
            x += size.width + spacing
            row = max(row, size.height)
        }
        return out
    }
}
