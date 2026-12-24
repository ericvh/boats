// In-headset menu: a floating panel drawn to a canvas. Vision Pro has no
// controller buttons, so everything is reachable with look-and-pinch: a small
// "Menu" pill sits low in front of you and opens a list of places.

import * as THREE from 'three';
import { settings, heightText, changeSettings } from './settings.js';
import { goVR } from './xrui.js';
import { KINDS } from './feedback.js';
import { optionButtons, setOption } from './options.js';
import { LAYOUTS } from './berths.js';
import { grouped } from './harbor.js';
import { HOLIDAYS, holidaysOffered, holidaysOn, setHoliday } from './season.js';
import { buildText, newerText, loadNewer, onBuild } from './build.js';

const W = 1024, H = 1290, PANEL_W = 0.56;            // canvas px, panel width in metres
const FONT = '-apple-system, "SF Pro Text", "Segoe UI", Roboto, sans-serif';
const _head = new THREE.Vector3(), _fwd = new THREE.Vector3(), _target = new THREE.Vector3();

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export class Panel {
  constructor(app) {
    this.app = app;
    this.open = false;
    this.page = 'places';   // or 'boats', 'settings'
    this.note = '';
    this.buttons = [];
    this.hovered = null;    // the action of the button a pointer is on, to light it up
    this.group = new THREE.Group();
    this.group.visible = false;

    const mk = (cw, ch, width) => {
      const canvas = document.createElement('canvas');
      canvas.width = cw; canvas.height = ch;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, (width * ch) / cw),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthTest: false }),
      );
      mesh.renderOrder = 20;
      return { canvas, tex, mesh, g: canvas.getContext('2d') };
    };
    this.sheet = mk(W, H, PANEL_W);
    this.pill = mk(512, 160, 0.2);
    this.group.add(this.sheet.mesh, this.pill.mesh);
    app.rig.add(this.group);
    this.redraw();
    onBuild(() => this.redraw());
  }

  redraw() {
    const nav = this.app.nav, places = this.app.places();
    // --- pill
    {
      const { g, canvas, tex } = this.pill;
      g.clearRect(0, 0, canvas.width, canvas.height);
      rr(g, 6, 6, canvas.width - 12, canvas.height - 12, 74);
      const lit = this.hovered === 'open';
      g.fillStyle = lit ? 'rgba(56,214,196,0.5)' : 'rgba(16,22,28,0.86)'; g.fill();
      g.lineWidth = lit ? 10 : 4; g.strokeStyle = lit ? '#ffd166' : 'rgba(255,255,255,0.35)'; g.stroke();
      g.fillStyle = '#fff'; g.font = `600 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('☰  Menu', canvas.width / 2, canvas.height / 2 + 4);
      tex.needsUpdate = true;
    }
    // --- sheet
    const { g, tex } = this.sheet;
    this.buttons = [];
    g.clearRect(0, 0, W, H);
    rr(g, 8, 8, W - 16, H - 16, 56);
    g.fillStyle = 'rgba(16,22,28,0.9)'; g.fill();
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.22)'; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle';
    { const room = (settings.developer ? 330 : 524) - 56 - 16; let size = 54; do g.font = `700 ${size}px ${FONT}`; while (g.measureText(this.app.boat.spec.short).width > room && --size > 26); g.fillText(this.app.boat.spec.short, 56, 82); }
    g.font = `400 30px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.6)';
    g.fillText(this.note || { feedback: 'Design feedback', places: 'Pinch a floor to move there; stand over a seat or berth to sit or lie', boats: 'Choose a boat', settings: 'Settings' }[this.page], 56, 134);

    const btn = (x, y, w, h, label, action, active, accent) => {
      rr(g, x, y, w, h, 26);
      g.fillStyle = active ? '#38d6c4' : accent ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.1)';
      g.fill();
      g.fillStyle = active ? '#06241f' : '#fff';
      g.textAlign = 'center';
      let size = 36; do g.font = `600 ${size}px ${FONT}`; while (g.measureText(label).width > w - 20 && --size > 18);
      g.fillText(label, x + w / 2, y + h / 2 + 2);
      if (action === this.hovered) { rr(g, x - 3, y - 3, w + 6, h + 6, 28); g.lineWidth = 7; g.strokeStyle = '#ffd166'; g.stroke(); }   // what the pointer is on
      this.buttons.push({ x, y, w, h, action });
    };
    const cols = 2, bw = (W - 56 * 2 - 24) / cols, bh = 92, top = 186;
    btn(W - 56 - 230, 40, 230, 76, this.page === 'places' ? 'Boats \u203a' : 'Places', this.page === 'places' ? 'page:boats' : 'page:places', false, true);
    btn(W - 56 - 230 - 24 - 190, 40, 190, 76, 'Sail \u203a', 'sail', false, true);   // straight to the simulator with this boat
    if (settings.developer) btn(W - 56 - 230 - 24 - 190 - 24 - 170, 40, 170, 76, 'Report', 'page:feedback', this.page === 'feedback', true);
    if (this.page === 'boats') {
      const t3 = (W - 56 * 2 - 24 * 2) / 3; Object.entries(LAYOUTS).forEach(([id, L], i) => btn(56 + i * (t3 + 24), top, t3, 68, L.name, `layout:${id}`, settings.layout === id, true));
      // the boats under the names of their groups, in more columns the more there are, with the rows shrunk to stay clear of the buttons below
      const from = top + 86, n = this.app.harbor.length, across = n > 24 ? 3 : n > 8 ? 2 : 1, cw = (W - 112 - 24 * (across - 1)) / across, cells = [];
      const groups = grouped(this.app.harbor), down = Math.ceil((n + groups.length) / across) + (across > 1 ? 1 : 0);      // a row to spare, as a name at the foot of a column moves to the next
      for (const g of groups) { if (cells.length % down === down - 1) cells.push(null); cells.push(g.name, ...g.boats); }
      const row = Math.min(bh + 18, (H - 56 - bh - 10 - from) / down);
      cells.forEach((b, i) => {
        const x = 56 + Math.floor(i / down) * (cw + 24), y = from + (i % down) * row, h = row - Math.min(18, row * 0.14);
        if (b?.id) btn(x, y, cw, h, b.name, `boat:${b.id}`, b.id === this.app.boat.id);
        else if (b) { g.font = `600 ${Math.min(30, h * 0.75)}px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.6)'; g.textAlign = 'left'; g.fillText(b, x + 4, y + h * 0.6); }
      });
    } else if (this.page === 'feedback') {
      const fb = this.app.feedback, t2 = (W - 56 * 2 - 24) / 2;
      btn(56, top, t2, bh, fb.armed ? 'Now pinch the spot\u2026' : 'Mark a spot', 'fb:mark', fb.armed, true);
      btn(56 + t2 + 24, top, t2, bh, 'Cancel', 'fb:cancel', false, true);
      g.font = `400 28px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.8)'; g.textAlign = 'left';
      const words = (fb.text || 'Mark the spot, then say what is wrong. It is filed as a GitHub issue, or kept for the desktop.').split(' '), lines = [''];
      for (const w of words) { const l = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(l).width > W - 112 && lines.length < 3) lines.push(w); else lines[lines.length - 1] = l; }
      lines.forEach((l, i) => g.fillText(l, 56, top + bh + 50 + i * 34));
      KINDS.forEach(([id, label], i) => btn(56 + (i % cols) * (bw + 24), top + bh + 170 + Math.floor(i / cols) * (bh + 18), bw, bh, label, `fb:${id}`, false, !!fb.spot));
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillText(`${fb.kept.length} kept for the desktop`, 56, top + bh + 170 + 4 * (bh + 18) + 30);
    } else if (this.page === 'settings') {
      const text = (t, y, size, weight, color, align = 'left') => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.fillText(t, align === 'left' ? 56 : W / 2, y); };
      text('Your height', top + 40, 36, 600, '#fff');
      btn(56, top + 84, 150, 120, '\u2212', 'shorter', false, true);
      btn(W - 56 - 150, top + 84, 150, 120, '+', 'taller', false, true);
      text(heightText(nav.height.now), top + 146, 56, 700, '#fff', 'center');
      btn(56, top + 234, bw, bh, 'As the headset measures', 'unfit', !settings.fitHeadset);
      btn(56 + bw + 24, top + 234, bw, bh, `Always ${settings.height.toFixed(2)} m`, 'fit', settings.fitHeadset);
      ['\u2212 and + make you shorter or taller than you are now.', '\u201cAlways\u201d gives you that height even sitting down. Choose it', 'again after you sit down or stand up.']
        .forEach((t, i) => text(t, top + 376 + i * 44, 30, 400, 'rgba(255,255,255,0.6)'));
      const t3 = (W - 56 * 2 - 24 * 2) / 3;
      text('Pointer beams', top + 560, 36, 600, '#fff');
      [['Thin', 'thin'], ['Normal', 'normal'], ['Thick', 'thick']].forEach(([l, v], i) => btn(56 + i * (t3 + 24), top + 596, t3, bh, l, `beam:${v}`, settings.beamWidth === v));
      text('Open the menu by turning a hand palm up and looking at it', top + 750, 30, 600, '#fff');
      btn(56, top + 786, bw, bh, 'Palm up opens the menu', 'palm:on', settings.palmMenu);
      btn(56 + bw + 24, top + 786, bw, bh, 'Only the Menu pill', 'palm:off', !settings.palmMenu);
      text(buildText(), top + 918, 24, 400, 'rgba(255,255,255,0.6)');
      if (newerText()) btn(W - 56 - 330, top + 892, 330, 52, `${newerText()}: load it`, 'newer', true);
    } else {
      // the boat's options (a sprayhood, say) in a row of their own above the places
      const opts = optionButtons(this.app.boat), oh = opts.length ? 76 + 18 : 0, hols = holidaysOffered() ? HOLIDAYS : [], ot = oh + (hols.length ? 76 + 18 : 0), ow = opts.length && (W - 112 - 24 * (opts.length - 1)) / opts.length;
      opts.forEach((o, i) => btn(56 + i * (ow + 24), top, ow, 76, o.choice ? o.label : `${o.label}: ${o.on ? 'on' : 'off'}`, `option:${o.id}:${o.value}`, o.on, true));
      hols.forEach((o, i) => { const on = holidaysOn()[o.id]; btn(56 + i * (bw + 24), top + oh, bw, 76, `${o.label}: ${on ? 'on' : 'off'}`, `holiday:${o.id}`, on, true); });   // in season
      const yp = H - 56 - bh * 2 - 18, rows = Math.ceil(places.length / cols), row = Math.min(bh + 18, (yp - 104 - top - ot) / rows);
      places.forEach((p, i) => {
        btn(56 + (i % cols) * (bw + 24), top + ot + Math.floor(i / cols) * row, bw, row - Math.min(18, row * 0.16), p.label, `place:${p.id}`, !nav.mini && nav.place === p.id);
      });
      // sit or lie down on whatever is under your head
      const P = nav.posture, t = (W - 56 * 2 - 24 * 3) / 4;
      if (P.text) { // wrap what the berth measures into two lines over the buttons
        g.font = `400 28px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.8)'; g.textAlign = 'left';
        const words = P.text.split(' '), lines = ['']; for (const w of words) { const l = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(l).width > W - 112 && lines.length < 2) lines.push(w); else lines[lines.length - 1] = l; }
        lines.forEach((l, i) => g.fillText(l, 56, yp - 70 + i * 34));
      }
      btn(56, yp, t, bh, 'Sit', 'sit', P.mode === 'sit', true);
      btn(56 + (t + 24), yp, t, bh, 'Lie down', 'lie', P.mode === 'lie', true);
      btn(56 + (t + 24) * 2, yp, t, bh, 'Stand', 'stand', P.mode === 'stand', true);
      btn(56 + (t + 24) * 3, yp, t, bh, 'Clear figure', 'clearFigure', false, !!P.figure);
    }
    const y2 = H - 56 - bh, q = (W - 56 * 2 - 24 * 4) / 5;
    btn(56, y2, q, bh, '↶ Turn', 'turnL', false, true);
    btn(56 + (q + 24), y2, q, bh, 'Turn ↷', 'turnR', false, true);
    btn(56 + (q + 24) * 2, y2, q, bh, 'Model', 'mini', nav.mini, true);
    btn(56 + (q + 24) * 3, y2, q, bh, 'Settings', 'page:settings', this.page === 'settings', true);
    btn(56 + (q + 24) * 4, y2, q, bh, 'Close', 'close', false, true);
    tex.needsUpdate = true;

    this.sheet.mesh.visible = this.open;
    this.pill.mesh.visible = !this.open;
  }

  setOpen(open) { this.open = open; this.snap = true; this.redraw(); }

  /** Light up the button a pointer is on (hit from raycast, or null). Redraws only when that changes. */
  hover(hit) { const a = hit?.action ?? null; if (a === this.hovered) return; this.hovered = a; this.redraw(); }

  /** What does a world-space ray hit on the menu? */
  raycast(ray) {
    if (!this.group.visible) return null;
    const mesh = this.open ? this.sheet.mesh : this.pill.mesh;
    const h = ray.intersectObject(mesh, false)[0];
    if (!h) return null;
    if (!this.open) return { point: h.point, action: 'open' };
    const x = h.uv.x * W, y = (1 - h.uv.y) * H;
    const b = this.buttons.find((k) => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h);
    return { point: h.point, action: b ? b.action : null };
  }

  click(hit) {
    const nav = this.app.nav, a = hit.action;
    if (!a) return;
    if (a === 'open') this.setOpen(true);
    else if (a === 'close') { this.page = 'places'; this.note = ''; this.setOpen(false); }
    else if (a.startsWith('page:')) { this.page = a.slice(5); this.note = ''; this.redraw(); }
    else if (a === 'shorter' || a === 'taller') nav.height.step(a === 'taller' ? 0.02 : -0.02);
    else if (a === 'fit') nav.height.fit();
    else if (a === 'unfit') nav.height.unfit();
    else if (a.startsWith('boat:')) {
      this.note = 'Loading\u2026'; this.redraw();
      this.app.selectBoat(a.slice(5)).then((ok) => { this.note = ok ? '' : 'That boat is not built yet'; if (ok) this.page = 'places'; this.redraw(); });
    }
    else if (a === 'sit') { nav.posture.sit(); this.redraw(); }
    else if (a === 'lie') { nav.posture.lie(); this.redraw(); }
    else if (a === 'stand') { nav.posture.stand(); this.redraw(); }
    else if (a === 'clearFigure') { nav.posture.clear(); this.redraw(); }
    else if (a === 'fb:mark') { this.app.feedback.arm(); this.setOpen(false); }
    else if (a === 'fb:cancel') { this.app.feedback.cancel(); this.redraw(); }
    else if (a.startsWith('fb:')) { if (this.app.feedback.spot) this.app.feedback.send(a.slice(3)); this.redraw(); }
    else if (a.startsWith('layout:')) { changeSettings({ layout: a.slice(7) }); this.redraw(); }
    else if (a.startsWith('beam:')) { changeSettings({ beamWidth: a.slice(5) }); this.redraw(); }
    else if (a.startsWith('palm:')) { changeSettings({ palmMenu: a === 'palm:on' }); this.redraw(); }
    else if (a === 'sail') { this.note = 'Going to the sailing simulator\u2026'; this.redraw(); goVR(`./sail.html?boat=${encodeURIComponent(this.app.boat.id)}`); }
    else if (a === 'newer') { this.note = 'Loading the newer version\u2026'; this.redraw(); loadNewer(this.app.boat.id, true); }
    else if (a === 'turnL') nav.turn(-45);
    else if (a === 'turnR') nav.turn(45);
    else if (a === 'mini') { nav.setMini(!nav.mini); this.setOpen(false); }
    else if (a.startsWith('place:')) { nav.goTo(a.slice(6)); this.setOpen(false); }
    else if (a.startsWith('holiday:')) { const k = a.slice(8); setHoliday(k, !holidaysOn()[k]); this.redraw(); }
    else if (a.startsWith('option:')) { const [, id, v] = a.split(':'); setOption(this.app.boat, id, v === 'true' ? true : v === 'false' ? false : v); this.redraw(); }
  }

  /** Keep the menu low and in front, re-centring only when the visitor has turned or moved away. */
  follow(camera, rig, dt) {
    this.group.visible = true;
    rig.updateMatrixWorld(true);
    camera.getWorldPosition(_head);
    camera.getWorldDirection(_fwd);
    _fwd.y = 0;
    if (_fwd.lengthSq() < 1e-4) return;
    _fwd.normalize();
    const dist = this.open ? 0.95 : 0.8, drop = this.open ? 0.22 : 0.5;
    _target.copy(_head).addScaledVector(_fwd, dist);
    _target.y -= drop;
    rig.worldToLocal(_target);
    const d = this.group.position.distanceTo(_target);
    if (this.snap || d > 3) { this.group.position.copy(_target); this.snap = false; this.moving = false; }
    else if (d > (this.open ? 0.75 : 0.45)) this.moving = true;
    if (this.moving) {
      this.group.position.lerp(_target, Math.min(1, dt * 4));
      if (d < 0.03) this.moving = false;
    }
    this.group.lookAt(_head);
  }
}
