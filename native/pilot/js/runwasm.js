// jsc js/runwasm.js -- path/to/pilot.wasm   (the same driver as run.js, on the Rust module)
const w = new WebAssembly.Instance(new WebAssembly.Module(read(arguments[0], 'binary'))).exports;
const FRAMES = { base: 600, spectral: 60, vlm: 60 }, MODE = { base: 0, spectral: 1, vlm: 2 };
for (const mode of ['base', 'spectral', 'vlm']) for (const n of [1, 10, 20]) {
  w.setup(MODE[mode], n); for (let i = 0; i < 10; i++) w.frame();
  w.setup(MODE[mode], n); const t0 = preciseTime(); for (let i = 0; i < FRAMES[mode]; i++) w.frame();
  const ms = (preciseTime() - t0) * 1000 / FRAMES[mode];
  print(`${arguments[1] || 'wasm'} ${mode} ${n} ${ms.toFixed(4)} ${w.checksum().toPrecision(12)}`);
}
