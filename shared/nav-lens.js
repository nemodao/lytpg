// Glass lens on the bottom bar (TOKENS 8.2), ported from the app's approved tab bar. Touching the bar lifts the selected
// pill into a clear lens: a tap travels to the tapped tab and drops in, a hold or a drag grows it fully and it follows
// the finger, and release snaps to the nearest tab. Inside the lens a copy of the row shows at 118%, in the brand colour.
// Items never scale or change colour themselves. No refraction of the screen behind (removed 19 Nov 2026: heavy on Android).
// In this handoff a tab is a separate page, so the page changes once the lens has dropped in. API: where the bar stays
// mounted across routes, route at once and let the lens finish.
import { tokMs, tokSpring } from './tokens.js';
const POSITION = { down: tokSpring('lens-finger-down'), snap: tokSpring('lens-snap') };
const LIFT = { up: tokSpring('lens-lift'), sink: tokSpring('lens-sink') };
const SQUASH = tokSpring('lens-squash');
const PINK_AT = 29; // the fringe's pink patch peaks this many degrees after the conic start angle
const HOLD_MS = tokMs('tab-bar-hold-full-dur'); const DEAD_ZONE = 4; // the lens's drag dead zone (8.2)
const RIM_POINTS = 16; const RIM_IDLE = 0.3;
// The fringe is fainter towards the top-right and bottom-left, down to 40%.
const RIM_TILT = Array.from({ length: RIM_POINTS }, (_, k) => 1 - 0.6 * Math.max(0, Math.cos(2 * ((k * 2 * Math.PI) / RIM_POINTS - Math.PI / 4))));
const LANDED_BY = tokMs('loyalty-kit-lens-fallback-ms'); // the page changes by then even if animation frames stall
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// The lens picks the tab, so a pointer's own click on a bar is dropped, once per gesture whatever its length: the
// click a press or drag on a bar ends in. Any new press, anywhere, ends that gesture. A screen reader or the keyboard
// (detail 0) and the lens's own click (not trusted) activate the tab directly.
let gestureBar = null;
addEventListener('pointerdown', () => { gestureBar = null; }, true);
export const pointerClick = (event) => event.isTrusted && event.detail > 0 && Boolean(gestureBar?.contains(event.target));
// Lenses still mounted; a page that redraws its bar mounts a new one, and the old one's listeners go (none build up).
const lenses = new Set();

// `bar` is the row and `item` its tabs. Only the bottom bar has a lens since 19 Nov 2026 (the user: glass only on the
// bottom bar); Earn's and Coins' tabs slide a plain pill (components.js mountTabs). `speed` stays for a slower bar.
export function mountLens(box, onChoose, { bar: barSelector = '.nav__tabs', item = '.nav__tab', inset = 4, speed = 1 } = {}) {
  const bar = box.querySelector(barSelector);
  const pill = bar.querySelector('.nav__sel');
  const lens = box.querySelector('.nav__lens');
  const items = [...bar.querySelectorAll(item)];
  const S = { x: 0, vx: 0, tx: 0, p: 0, vp: 0, tp: 0, q: 0, vq: 0, k: 1, full: true, ang: 315, down: false, raf: 0, last: 0, release: 0, sel: 0, fAcc: 0, fc: new Array(RIM_POINTS).fill(RIM_IDLE), hold: 0, id: null, from: 0, done: null };
  for (const old of lenses) if (!old.bar.isConnected) { old.stop.abort(); lenses.delete(old); }
  const stop = new AbortController();
  lenses.add({ bar, stop });
  // Geometry is read once (on rest, resize and each new touch), never inside a frame: a read after the frame's style
  // writes forces a layout on every frame (19 Nov 2026, the jank review).
  const G = { w: 0, left: [], barW: 0, barH: 0, rect: null, marks: [] };
  const measure = () => {
    G.w = items[0].offsetWidth; G.left = items.map((tab) => tab.offsetLeft);
    G.barW = bar.clientWidth; G.barH = bar.clientHeight; G.rect = bar.getBoundingClientRect();
    G.marks = items.flatMap((tab) => [...tab.querySelectorAll('img, span:last-child')].filter((el) => el.offsetWidth).map((el) => el.getBoundingClientRect()));
  };
  const local = (event) => event.clientX - G.rect.left;
  const nearest = (cx) => G.left.reduce((best, x, i) => (Math.abs(x + G.w / 2 - cx) < Math.abs(G.left[best] + G.w / 2 - cx) ? i : best), 0);

  function draw() {
    const w = G.w; const p = Math.max(0, S.p);
    const stretch = 12 * S.q * p; const squash = 4.5 * S.q * p;
    // A tap caps the size: no taller than the bar, 8 wider each side. A hold or drag opens the cap (k 0 to 1).
    const grow = Math.min(15 * p, 8 + 7 * S.k); const lift = Math.min(11 * p, 4 + 7 * S.k);
    pill.style.width = `${w}px`; pill.style.transform = `translateX(${S.x}px)`; pill.style.opacity = String(Math.max(0, 1 - p * 1.6));
    const lw = w + 2 * grow + stretch; const lx = S.x - grow - stretch / 2; const liftE = lift - squash;
    const barW = G.barW; const barH = G.barH; const radius = barH / 2;
    Object.entries({ '--lx': `${lx}px`, '--lift': `${liftE}px`, '--barw': `${barW}px`, '--barh': `${barH}px`, '--cl': `${Math.max(0, -lx)}px`, '--cr': `${Math.max(0, lx + lw - barW)}px`, '--rl': `${lx < radius ? radius : 0}px`, '--rr': `${lx + lw > barW - radius ? radius : 0}px`, '--ox': `${lx + lw / 2}px`, '--mag': String(1 + 0.18 * p), '--swirl': `${S.ang - PINK_AT}deg`, '--swirl2': `${S.ang + 150}deg` }).forEach(([name, value]) => lens.style.setProperty(name, value));
    lens.style.width = `${lw}px`; lens.style.transform = `translateX(${lx}px)`; lens.style.top = `${inset - liftE}px`; lens.style.bottom = `${inset - liftE}px`;
    lens.style.opacity = String(Math.min(1, p * 1.4));
    box.style.transform = p > 0.001 ? `scale(${1 + 0.025 * Math.min(p, 0.4 + 0.6 * S.k)})` : '';
    S.geo = { lx, lw, liftE };
    if (box.classList.contains('is-lensing') !== p > 0.4) box.classList.toggle('is-lensing', p > 0.4);
  }

  // What the rim touches lights the fringe: an icon or label, the bar's edge, or content on the screen behind.
  const contentAt = (x, y) => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el.closest('.nav')) continue;
      if (el.closest('img, svg, .card, .sunk, .btn')) return 1;
      return [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()) ? 1 : 0;
    }
    return 0;
  };
  function fringe(dt) {
    if (S.p < 0.02 || !S.geo) return;
    // From the cached geometry and the last frame's lens, not from layout reads.
    const b = G.rect; const rad = b.height / 2;
    const r = { left: b.left + S.geo.lx, width: S.geo.lw, top: b.top + inset - S.geo.liftE, height: G.barH - inset * 2 + 2 * S.geo.liftE };
    const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
    const marks = G.marks;
    const inBar = (x, y) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
    const edge = (x, y) => Math.abs(Math.hypot(Math.max(Math.abs(x - (b.left + b.width / 2)) - (b.width / 2 - rad), 0), Math.abs(y - (b.top + rad))) - rad);
    const stops = [];
    for (let k = 0; k < RIM_POINTS; k++) {
      const a = (k * 2 * Math.PI) / RIM_POINTS;
      const x = cx + Math.sin(a) * (r.width / 2 - 3) * 0.82; const y = cy - Math.cos(a) * (r.height / 2 - 3) * 0.82;
      let c = 0;
      if (marks.some((m) => x >= m.left - 2 && x <= m.right + 2 && y >= m.top - 2 && y <= m.bottom + 2)) c = 1;
      else if (edge(x, y) < 4) c = 0.9;
      else if (!inBar(x, y)) c = contentAt(x, y);
      S.fc[k] += (RIM_IDLE + (1 - RIM_IDLE) * c - S.fc[k]) * Math.min(1, dt * 12);
      stops.push(`rgba(0,0,0,${(S.fc[k] * RIM_TILT[k]).toFixed(3)}) ${((k * 360) / RIM_POINTS).toFixed(1)}deg`);
    }
    stops.push(`rgba(0,0,0,${(S.fc[0] * RIM_TILT[0]).toFixed(3)}) 360deg`);
    lens.style.setProperty('--fmask', `conic-gradient(from 0deg, ${stops.join(', ')})`);
  }

  function step(now) {
    const dt = Math.min(0.05, (now - (S.last || now)) / 1000) || 0.016;
    S.last = now;
    const sx = { ...(S.down ? POSITION.down : POSITION.snap) }; const sp = { ...(S.tp ? LIFT.up : LIFT.sink) };
    sx.w *= speed; sp.w *= speed;
    // Sub-steps of 4ms or less: one stiff step on a slow frame makes the lens shake and fly off.
    const n = Math.max(1, Math.ceil(dt / 0.004)); const h = dt / n;
    for (let i = 0; i < n; i++) {
      S.vx += (-(sx.w * sx.w) * (S.x - S.tx) - 2 * sx.z * sx.w * S.vx) * h; S.x += S.vx * h;
      S.vp += (-(sp.w * sp.w) * (S.p - S.tp) - 2 * sp.z * sp.w * S.vp) * h; S.p += S.vp * h;
      const tq = Math.min(1, Math.abs(S.vx) / 500);
      S.vq += (-(SQUASH.w * SQUASH.w) * (S.q - tq) - 2 * SQUASH.z * SQUASH.w * S.vq) * h; S.q += S.vq * h;
    }
    const lo = G.left[0] - 24; const hi = G.left.at(-1) + 24;
    if (S.x < lo || S.x > hi) { S.x = Math.max(lo, Math.min(hi, S.x)); S.vx = 0; }
    S.q = Math.max(-0.45, Math.min(1.3, S.q));
    if (!S.down && S.tp === 1 && now > S.release) S.tp = 0; // hold over the tab a moment, then sink
    S.k += ((S.full ? 1 : 0) - S.k) * Math.min(1, dt * 14);
    const target = 315 + Math.max(-25, Math.min(25, S.vx * 0.05)); // the pink patch sways, it never spins
    S.ang += (target - S.ang) * Math.min(1, dt * 10);
    S.fAcc += dt;
    if (S.fAcc >= 0.033) { fringe(S.fAcc); S.fAcc = 0; } // its hit tests read layout: before this frame's writes
    draw();
    if (S.done && S.tp === 0 && S.p < 0.08) S.done();
    const still = Math.abs(S.x - S.tx) < 0.2 && Math.abs(S.vx) < 2 && Math.abs(S.p - S.tp) < 0.003 && Math.abs(S.vp) < 0.01 && Math.abs(S.q) < 0.003 && Math.abs(S.vq) < 0.01;
    if (still && !S.down && S.tp === 0) { S.x = S.tx; S.p = 0; draw(); S.raf = 0; S.last = 0; return; }
    S.raf = requestAnimationFrame(step);
  }
  const run = () => { if (!S.raf) { S.last = 0; S.raf = requestAnimationFrame(step); } };

  function rest() {
    if (!bar.isConnected) return; // the page redrew this bar
    S.sel = Math.max(0, items.findIndex((tab) => tab.hasAttribute('aria-current') || tab.getAttribute('aria-selected') === 'true'));
    box.style.transform = ''; measure();
    S.x = S.tx = G.left[S.sel]; S.vx = S.p = S.vp = S.tp = 0; S.down = false;
    draw();
  }
  rest();
  addEventListener('resize', rest, { signal: stop.signal });
  document.fonts?.ready.then(rest);

  // A link or picture must not start a native drag or a long-press menu: either would cancel the pointer.
  ['dragstart', 'contextmenu'].forEach((type) => bar.addEventListener(type, (event) => event.preventDefault()));
  bar.addEventListener('pointerdown', (event) => {
    gestureBar = bar;
    clearTimeout(S.stall); S.done = null; // a new touch replaces a tab still waiting to land
    S.down = true; S.tp = 1; S.id = event.pointerId; S.full = false;
    if (S.p < 0.01) measure(); // the page may have scrolled or reflowed since the last touch
    try { bar.setPointerCapture(event.pointerId); } catch { /* the pointer has already gone */ }
    clearTimeout(S.hold);
    S.hold = setTimeout(() => { if (S.down) { S.full = true; run(); } }, HOLD_MS);
    S.tx = G.left[nearest(local(event))];
    S.from = local(event);
    if (reduced.matches) { S.x = S.tx; S.p = 1; draw(); return; }
    run();
  });
  bar.addEventListener('pointermove', (event) => {
    if (!S.down || event.pointerId !== S.id) return;
    const cx = local(event);
    if (Math.abs(cx - S.from) < DEAD_ZONE) return;
    if (!S.full) { S.full = true; run(); }
    S.tx = Math.max(G.left[0] - 6, Math.min(G.left.at(-1) + 6, cx - G.w / 2));
  });
  ['pointerup', 'pointercancel'].forEach((type) => bar.addEventListener(type, (event) => {
    if (!S.down || event.pointerId !== S.id) return;
    S.down = false; clearTimeout(S.hold);
    const chosen = nearest(S.tx + G.w / 2);
    if (type === 'pointerup') {
      S.sel = chosen;
      const landed = () => { if (S.done === landed) S.done = null; else if (!S.done) return; clearTimeout(S.stall); onChoose(items[chosen], 'landed'); };
      S.done = landed;
      S.stall = setTimeout(landed, LANDED_BY);
      onChoose(items[chosen], 'chosen');
    }
    S.tx = G.left[S.sel];
    S.release = performance.now() + tokMs(S.full ? 'motion-lens-release-hold-dur' : 'motion-lens-tap-drop-dur'); // a tap drops in sooner
    if (reduced.matches) { S.x = S.tx; S.p = 0; S.tp = 0; draw(); S.done?.(); return; }
    run();
  }));
  return { rest };
}
