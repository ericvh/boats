// Design feedback from inside the model: mark a spot on the boat (light showing through, a gap, a part poking
// out of the hull...), say what is wrong, and file it as an issue on the boat's repository, for a person or a
// coding agent to fix. For the site's own boats that is this project; for a boat imported from git, its own.
//
// Only shown with the developer setting on. With a GitHub token in the settings, a report is filed at once
// through the GitHub API; without one it is kept in this browser, and the desktop panel opens each as a
// filled-in "new issue" page to submit by hand. The token is kept in this browser only, and is never part of
// a report.

import * as THREE from 'three';
import { settings, changeSettings } from './settings.js';
import { buildText } from './build.js';

export const HOME = 'ericvh/boats';
const KEY = 'boats.feedback';
export const KINDS = [['see-through', 'See-through'], ['gap', 'Gap'], ['pokes', 'Pokes through'], ['size', 'Wrong size or place'], ['look', 'Wrong colour or finish'], ['missing', 'Missing'], ['other', 'Other']];
const fix = (v) => v.map((x) => +x.toFixed(2));

/** owner/repo of a boat imported from GitHub, or null. */
export function repoOf(url) { const m = /github\.com[/:]([^/]+)\/([^/#?]+)/.exec(url || ''); return m ? `${m[1]}/${m[2].replace(/\.git$/, '')}` : null; }

export class Feedback {
  /**
   * page: 'walkthrough' or 'simulator'. where(): { boat: { id, name, imported }, group: the boat's Object3D (boat coordinates inside it),
   * eye: world position, look: world direction, skip: meshes not to mark (walk mesh, markers) }.
   */
  constructor(scene, page, where) {
    this.page = page; this.where = where; this.armed = false; this.spot = null; this.ray = new THREE.Raycaster(); this.text = '';
    this.pin = new THREE.Group();
    const red = new THREE.MeshBasicMaterial({ color: 0xff3b30, depthTest: false, toneMapped: false });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 10), red), stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6).translate(0, 0.06, 0), red);
    head.position.y = 0.12; this.pin.add(head, stalk); this.pin.visible = false; this.pin.renderOrder = 30; head.renderOrder = stalk.renderOrder = 30; this.pin.name = 'feedback-pin';
    this.onChange = () => {};
  }

  get on() { return settings.developer; }
  get kept() { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } }
  _keep(list) { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-50))); } catch { /* full */ } }
  _say(t) { this.text = t; this.onChange(); }

  /** The next click or pinch on the boat marks the spot. */
  arm() { this.armed = true; this._say('Now click or pinch the spot on the boat.'); }

  /** Try a world-space ray on the boat (when armed). Returns true if it marked a spot. */
  pick(ray) {
    if (!this.armed) return false;
    const W = this.where(), skip = new Set(W.skip || []), meshes = [];
    W.group.traverse((m) => { if (m.isMesh && m.visible && !skip.has(m) && m.name !== 'nav') meshes.push(m); });
    this.ray.ray.copy(ray.ray); this.ray.far = 60;
    const h = this.ray.intersectObjects(meshes, false)[0];
    if (!h) { this._say('Nothing of the boat there. Try again.'); return true; }
    const local = W.group.worldToLocal(h.point.clone()), n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3();
    const eye = W.group.worldToLocal(W.eye.clone()), look = W.look.clone().transformDirection(new THREE.Matrix4().copy(W.group.matrixWorld).invert());
    this.spot = { at: fix([local.x, local.y, -local.z]), from: fix([eye.x, eye.y, -eye.z]), look: fix([look.x, look.y, -look.z]), facing: fix([n.x, n.y, n.z]), material: h.object.material?.name || '', part: h.object.name || '', distance: +h.distance.toFixed(2) };
    W.group.add(this.pin); this.pin.position.copy(local); this.pin.visible = true;
    this.armed = false;
    this._say(`Marked: ${this.spot.material || 'a surface'} at t ${this.spot.at[0]}, y ${this.spot.at[1]}, s ${this.spot.at[2]} m. Now say what is wrong.`);
    return true;
  }

  /** Make the report for the marked spot. */
  report(kind, note = '') {
    if (!this.spot) { this._say('Mark a spot first.'); return null; }
    const W = this.where(), b = W.boat, k = KINDS.find(([id]) => id === kind)?.[1] || 'Other', repo = repoOf(b.imported) || HOME, S = this.spot;
    const title = `${b.name}: ${k.toLowerCase()} at t ${S.at[0]}, y ${S.at[1]}, s ${S.at[2]}${note ? ` (${note.slice(0, 50)})` : ''}`;
    const body = [
      `**${k}** spotted in the ${this.page}${note ? `: ${note}` : '.'}`, '',
      '| | |', '|---|---|',
      `| Boat | \`${b.id}\` (${b.name})${b.imported ? `, imported from ${b.imported}` : ''} |`,
      `| Spot | t ${S.at[0]}, y ${S.at[1]}, s ${S.at[2]} m (boat coordinates: t to starboard, y up from the waterline, s forward of the stern) |`,
      `| Surface | material \`${S.material || '?'}\`${S.part ? `, mesh \`${S.part}\`` : ''}, facing ${S.facing.join(', ')} |`,
      `| Seen from | t ${S.from[0]}, y ${S.from[1]}, s ${S.from[2]}, looking ${S.look.join(', ')}, ${S.distance} m away |`,
      `| Page | ${location.pathname.split('/').pop() || 'index.html'}?boat=${b.id} |`,
      `| Version | ${buildText() || 'unknown'} |`, '',
      this.page === 'walkthrough' ? `To look: open the walkthrough and run \`app.nav.standAt(${S.from[0]}, ${(S.from[1] - 1.6).toFixed(2)}, ${-S.from[2]}, ${Math.round(Math.atan2(S.look[0], S.look[2]) * 57.3)})\` in the console; the spot is ${S.distance} m ahead, ${S.look[1] < -0.2 ? 'below' : S.look[1] > 0.2 ? 'above' : 'at'} eye level.` : `To look: \`sim.player._stand(${S.from[0]}, ${(S.from[1] - 1.6).toFixed(2)}, ${-S.from[2]}, null)\` in the simulator's console.`,
      '', '_Filed from the in-model feedback tool._',
    ].join('\n');
    return { repo, title, body, labels: ['design-feedback', b.id], boat: b.id, kind, time: new Date().toISOString() };
  }

  /** File a report: through the API with a token, or keep it for the desktop panel to open by hand. */
  async send(kind, note) {
    const r = this.report(kind, note); if (!r) return;
    this.pin.visible = false; this.spot = null;
    if (!settings.ghToken) { this._keep([...this.kept, r]); this._say(`Kept (${this.kept.length} waiting). Open them on GitHub from the desktop panel, or add a token in the settings to file them at once.`); return r; }
    this._say('Filing the issue…');
    try { const url = await this._file(r); this._say(`Filed: ${url}`); r.url = url; }
    catch (e) { this._keep([...this.kept, r]); this._say(`Could not file it (${e.message}); kept for later.`); }
    return r;
  }

  async _file(r) {
    const go = (labels) => fetch(`https://api.github.com/repos/${r.repo}/issues`, { method: 'POST', headers: { Authorization: `Bearer ${settings.ghToken}`, Accept: 'application/vnd.github+json' }, body: JSON.stringify({ title: r.title, body: r.body, labels }) });
    let res = await go(r.labels); if (res.status === 422) res = await go([]);   // the labels may not exist there, or be ours to make
    if (!res.ok) throw new Error(`GitHub said ${res.status}`);
    return (await res.json()).html_url;
  }

  /** File every kept report (with a token). */
  async sendKept() {
    const left = []; let n = 0;
    for (const r of this.kept) { try { await this._file(r); n++; } catch { left.push(r); } }
    this._keep(left); this._say(`Filed ${n}${left.length ? `; ${left.length} could not be` : ''}.`);
  }
  /** The "new issue" page for a kept report, filled in. */
  static newIssue(r) { return `https://github.com/${r.repo}/issues/new?${new URLSearchParams({ title: r.title, body: r.body, labels: r.labels.join(',') })}`; }
  forget(i) { const l = this.kept; l.splice(i, 1); this._keep(l); this.onChange(); }
  cancel() { this.armed = false; this.spot = null; this.pin.visible = false; this._say(''); }
}

/** Developer settings for a settings box: the switch, and the token. */
export function mountDeveloper(el) {
  const d = document.createElement('div'); d.className = 'dev';
  d.innerHTML = `<label class="check"><input type="checkbox" data-k="developer"><span>Developer: design feedback<br><small>Mark spots on the boat that need fixing, and file them as GitHub issues.</small></span></label>
    <label class="token" hidden>GitHub token <small>(fine-grained, Issues: read and write; kept in this browser only)</small><input type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…"></label>`;
  const box = d.querySelector('[data-k=developer]'), tok = d.querySelector('.token'), field = tok.querySelector('input');
  const show = () => { box.checked = settings.developer; tok.hidden = !settings.developer; if (document.activeElement !== field) field.value = settings.ghToken ? '••••••••' : ''; };
  box.onchange = () => { changeSettings({ developer: box.checked }); show(); };
  field.onchange = () => { if (field.value !== '••••••••') changeSettings({ ghToken: field.value.trim() }); show(); };
  show(); el.append(d); return show;
}

/** The desktop panel's feedback box: mark, choose, note, send; and the kept reports. */
export function mountFeedback(el, fb) {
  el.innerHTML = `<h2>Design feedback</h2><div class="items"><button data-a="mark">Mark a spot</button><button data-a="cancel">Cancel</button></div>
    <p class="fb-text" role="status"></p><textarea id="fb-note" rows="2" placeholder="What is wrong (optional)"></textarea>
    <div class="items kinds"></div><div class="kept"></div>`;
  const $ = (q) => el.querySelector(q), kinds = $('.kinds');
  kinds.replaceChildren(...KINDS.map(([id, text]) => { const b = document.createElement('button'); b.textContent = text; b.onclick = async () => { await fb.send(id, $('textarea').value.trim()); $('textarea').value = ''; }; return b; }));
  $('[data-a=mark]').onclick = () => fb.arm(); $('[data-a=cancel]').onclick = () => fb.cancel();
  const draw = () => {
    el.hidden = !fb.on; if (!fb.on) return;
    $('.fb-text').textContent = fb.text; for (const b of kinds.children) b.disabled = !fb.spot;
    const kept = fb.kept;
    $('.kept').replaceChildren(...(kept.length ? [Object.assign(document.createElement('p'), { textContent: `${kept.length} kept:` })] : []), ...kept.map((r, i) => {
      const row = document.createElement('div'), a = document.createElement('a'), x = document.createElement('button');
      a.href = Feedback.newIssue(r); a.target = '_blank'; a.rel = 'noopener'; a.textContent = r.title; x.textContent = '×'; x.title = 'Forget it'; x.onclick = () => fb.forget(i);
      row.append(a, x); return row;
    }), ...(kept.length && settings.ghToken ? [Object.assign(document.createElement('button'), { textContent: 'File them all now', onclick: () => fb.sendKept() })] : []));
  };
  draw(); return draw;
}
