// jsc js/kernel.js js/run.js -- <label>
const label = (typeof arguments !== 'undefined' && arguments[0]) || 'js';
const FRAMES = { base: 600, spectral: 60, vlm: 60 };
for (const mode of ['base', 'spectral', 'vlm']) for (const n of [1, 10, 20]) {
  Kernel.setup(mode, n); for (let i = 0; i < 10; i++) Kernel.frame();        // warm up
  Kernel.setup(mode, n); const t0 = preciseTime(); for (let i = 0; i < FRAMES[mode]; i++) Kernel.frame();
  const ms = (preciseTime() - t0) * 1000 / FRAMES[mode];
  print(`${label} ${mode} ${n} ${ms.toFixed(4)} ${Kernel.checksum().toPrecision(12)}`);
}
