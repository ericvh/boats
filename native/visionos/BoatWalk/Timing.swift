import Foundation
import Observation
import QuartzCore
import SwiftUI
import UIKit
import os

/// Thirty seconds of frame times aboard, for comparing the headset with the web page (HEADSET.md): the gap from one
/// frame's update to the next, all the app's own work in the update, and the physics' share of it. It sees the app's
/// updates, not the frames the system draws from them: for those, use the RealityKit Trace template in Instruments.
@MainActor @Observable
final class Timing {
    static let settle: Double = 3, length: Double = 30       // seconds: to look away from the panel, then to measure

    private(set) var running = false
    private(set) var note = ""
    private(set) var results: [String] = []

    private struct Frame { var gap, work, step, waves: Double }      // milliseconds
    @ObservationIgnored private var frames: [Frame] = []
    @ObservationIgnored private var started: Double?                 // when measuring began, after settling
    @ObservationIgnored private var asked: Double = 0
    @ObservationIgnored private var last: Double = 0
    @ObservationIgnored private var before = ""
    @ObservationIgnored private var conditions: () -> String = { "" }
    @ObservationIgnored private let log = Logger(subsystem: "io.github.ericvh.boats.walk", category: "timing")

    /// Measure. `conditions` says what is being shown; if that changes on the way, the figures are thrown away.
    func begin(_ conditions: @escaping () -> String) {
        self.conditions = conditions
        before = conditions()
        frames.removeAll(keepingCapacity: true)
        frames.reserveCapacity(4000)
        started = nil
        asked = CACurrentMediaTime()
        running = true
        note = "Measuring: look forward and leave the panel alone…"
    }

    func cancel() {
        guard running else { return }
        running = false
        note = "Stopped before it finished."
    }

    /// One frame: when its update began (seconds), and the milliseconds all of it, the physics' step and its waves took.
    func frame(at now: Double, work: Double, step: Double, waves: Double) {
        guard running, now - asked >= Self.settle else { return }
        guard let from = started else { started = now; last = now; return }
        frames.append(Frame(gap: (now - last) * 1000, work: work, step: step, waves: waves))
        last = now
        if now - from >= Self.length { finish(seconds: now - from) }
    }

    private func finish(seconds: Double) {
        running = false
        guard conditions() == before else { note = "Something was changed on the way, so nothing was kept. Measure again."; return }
        let gaps = frames.map(\.gap).sorted(), work = frames.map(\.work).sorted()
        let usual = Self.at(0.5, gaps), late = gaps.filter { $0 > usual * 1.5 }.count
        let steps = frames.map(\.step).sorted(), waves = frames.map(\.waves).sorted()
        var line = before
        line += String(format: ": %.1f updates/s; gap %.1f ms median, %.1f at 95%%, %.1f worst, %d of %d late",
                       Double(frames.count) / seconds, usual, Self.at(0.95, gaps), gaps.last ?? 0, late, gaps.count)
        line += String(format: "; app %.2f ms median, %.2f at 95%%, %.2f worst", Self.at(0.5, work), Self.at(0.95, work), work.last ?? 0)
        line += String(format: "; physics step %.2f, waves %.2f median", Self.at(0.5, steps), Self.at(0.5, waves))
        line += "; \(Self.heat); \(Self.build)"
        results.append(line)
        note = ""
        log.notice("\(line, privacy: .public)")
    }

    /// The value a fraction k of the way up a sorted list.
    private static func at(_ k: Double, _ sorted: [Double]) -> Double {
        sorted.isEmpty ? 0 : sorted[min(sorted.count - 1, Int(k * Double(sorted.count)))]
    }

    /// How warm the headset is: from "serious" on, the system slows it down.
    private static var heat: String {
        switch ProcessInfo.processInfo.thermalState {
        case .nominal: "cool"
        case .fair: "warm"
        case .serious: "hot"
        case .critical: "too hot"
        @unknown default: "heat unknown"
        }
    }

    private static var build: String {
        #if DEBUG
        let kind = "Debug"
        #else
        let kind = "Release"
        #endif
        #if targetEnvironment(simulator)
        return kind + ", simulator"
        #else
        return kind
        #endif
    }
}

/// The panel's part of it: a button, and the figures so far to copy into the issue.
struct TimingSection: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let timing = model.timing
        Section {
            HStack {
                Button(timing.running ? "Measuring…" : "Measure 30 seconds") { timing.begin { [weak model] in model?.conditions ?? "" } }
                    .buttonStyle(.bordered)
                    .disabled(timing.running)
                Spacer()
                Button("Copy") { UIPasteboard.general.string = timing.results.joined(separator: "\n") }
                    .buttonStyle(.bordered)
                    .disabled(timing.results.isEmpty)
            }
            if !timing.note.isEmpty { Text(timing.note).font(.footnote).foregroundStyle(.secondary) }
            ForEach(Array(timing.results.enumerated()), id: \.offset) { _, line in
                Text(line).font(.footnote.monospacedDigit())
            }
        } header: {
            Text("Frame timing")
        } footer: {
            Text("For comparing with the web page: see native/visionos/HEADSET.md.")
        }
    }
}
