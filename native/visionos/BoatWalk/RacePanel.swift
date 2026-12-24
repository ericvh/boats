import SwiftUI

/// Everyone in the race in order, for the Race page: the web page has them in one line.
struct Standings: View {
    let order: [RaceStatus.Row]

    var body: some View {
        Grid(alignment: .leading, horizontalSpacing: 18, verticalSpacing: 6) {
            ForEach(Array(order.enumerated()), id: \.element.id) { i, r in
                GridRow {
                    Text("\(i + 1)").foregroundStyle(.secondary)
                    Text(r.name).fontWeight(r.me ? .semibold : .regular)
                    Text(r.text).foregroundStyle(.secondary)
                }
            }
        }
        .font(.callout.monospacedDigit())
    }
}

/// The race in a line or two in front of you while you sail: the countdown or the next mark, and what was last said.
struct RaceLine: View {
    let racing: RaceModel

    var body: some View {
        VStack(spacing: 4) {
            if let s = racing.status { Text(s.text).font(.system(size: 17, weight: .semibold).monospacedDigit()) }
            if !racing.said.isEmpty { Text(racing.said).font(.system(size: 14)).multilineTextAlignment(.center) }
        }
        .frame(maxWidth: 460)
        .padding(.horizontal, 14).padding(.vertical, 8)
        .glassBackgroundEffect()
        .opacity(racing.status == nil && racing.said.isEmpty ? 0 : 1)
    }
}
