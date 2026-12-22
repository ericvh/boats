// Thirty seconds of frame times from the web pages in VR, to set beside the native app's (HEADSET.md).
// Paste it into Safari's Web Inspector console while the page is in VR; the figures come out in the console.
// It times the headset session's own frames, on the walkthrough (index.html) and the sailing page (sail.html).
(() => {
  const session = (window.app || window.sim)?.renderer.xr.getSession();
  if (!session) return console.log('Not in VR: press Enter VR first, then run this again.');
  const SETTLE = 3000, LENGTH = 30000, gaps = [];
  let asked, from, last, over = false;
  session.addEventListener('end', () => { if (!over) { over = true; console.log('VR ended before it finished; nothing kept.'); } });
  const at = (k, a) => a[Math.min(a.length - 1, Math.floor(k * a.length))];
  const frame = (now) => {
    if (over) return;
    asked ??= now;
    if (from !== undefined) gaps.push(now - last);
    else if (now - asked >= SETTLE) from = now;
    last = now;
    if (from === undefined || now - from < LENGTH) return session.requestAnimationFrame(frame);
    over = true;
    const sorted = [...gaps].sort((a, b) => a - b), usual = at(0.5, sorted), late = gaps.filter((g) => g > usual * 1.5).length;
    console.log(`${location.pathname}${location.search}: ${(gaps.length / (now - from) * 1000).toFixed(1)} frames/s; gap ${usual.toFixed(1)} ms median, `
      + `${at(0.95, sorted).toFixed(1)} at 95%, ${sorted.at(-1).toFixed(1)} worst, ${late} of ${gaps.length} late`);
  };
  session.requestAnimationFrame(frame);
  console.log('Measuring for 33 seconds: look forward and leave the controls alone.');
})();
