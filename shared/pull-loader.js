/* Copy of the HSB app's pull-to-refresh loader: Icons/hsb-pull-loader/hsb-pull-loader.js, the source the app's
 * Flutter port (pull_loader.dart) is checked against (Flutter Developer, 2 Dec 2026). Keep it in step with that file.
 * Changes from it, and only these:
 *   - an ES module (export HsbPullLoader) instead of window.HsbPullLoader;
 *   - no colours in code: the logo gradient, the pixels and the glow come from the design tokens (tokenColors), as the
 *     app takes the logo from its logoGradient token since Brand 2026; `opts.colors` can pass others.
 * Used by shared/pull-refresh.js, which moves the page and drives this loader frame by frame.
 *
 * The original's header:
 * HSB pull-to-refresh loader: "Công nghệ" (tech) and "Thiên hà" (galaxy) styles.
 * Self-contained; each instance owns its canvas and state, so several can live on one page.
 *
 *   const L = HsbPullLoader.create(boxEl, { style: 'tech', surface: 'dark', premium: false });
 *   // finger down:      L.pull(y)              y = band travel 0…150 (the host moves the page by y)
 *   // finger up:        L.release(y >= 72)
 *   // refresh done:     L.done()               plays out the current turn, then exits
 *   // every frame:      L.step(dtMs); L.render(); page offset = L.offset()
 *   // back at rest:     await L.finished      (or opts.onFinish)
 *   // the halves meet:  opts.onImpact()        fires on the step of the slam (also L.impactCount)
 *   L.set({ surface: 'light' }); L.destroy();
 *
 * boxEl is the clip box of the gap: full width, from the top edge (bottom of the status bar)
 * down to the moved page. The loader draws into a canvas it appends there; the box's
 * overflow:hidden does the clipping.
 *
 * The pull phase follows UI Designer's ptr.js / TOKENS §9.5 (band, 34px logo box sitting 10px
 * above the page, opacity y/24, scale .8 + .2·y/72), except the halves split straight up/down
 * and further (the user's call, 30 Oct). From the release on it is the loader's own release:
 * slam, glow, jets, dust, turns. The burst grows with how far it was pulled, and the first spin
 * packs two turns into its time. The page is part of it: it is pulled in on the slam from the
 * first frame, takes one short bounce at the hit, then holds while the logo turns.
 * Cancel and exit both end on the page spring
 * w 19, z .61 in ≤4ms sub-steps (a light bounce above rest), matching §9.5.
 */

const LOGO_A = "M45.2227 59.508C47.0181 51.4842 52.9337 44.98 60.8058 42.3586L81.2535 35.5658L71.5553 80.1374H109.297L123.2 16.0609L102.054 3.97201C92.7932 -1.324 81.3839 -1.324 72.1153 3.97201L14.954 36.6523C5.70079 41.9407 0 51.7197 0 62.2966V127.672C0 138.249 5.70079 148.021 14.954 153.317L23.8543 158.4L45.2227 59.508Z";
const LOGO_B = "M161.027 31.6607L152.291 26.396L130.995 130.727C129.197 139.202 123.274 146.071 115.391 148.84L94.9169 156.015L104.597 108.954H66.7828L52.8003 176.728L73.8125 189.401C83.0855 194.994 94.5097 194.994 103.79 189.401L161.027 154.891C170.292 149.306 176 138.977 176 127.805V58.7465C176 47.5751 170.292 37.2544 161.027 31.6607Z";

// logo: the pull reveal's 34px-wide SVG box (viewBox -10 -10 196 214), so the glyph is 34·194/196 tall
const SHAPE = { ah: 84, bh: 24, bv: 15, av: 15, n: 1.12, ray: 1.2, rmax: 0.5, rmin: 0.2, logo: 34 * 194 / 196, gap: 2 };
// Colours are not set here: they come from the design tokens (tokenColors below). Only how the pixels fade stays.
const PALETTES = {
  // light surfaces: no logo glow at all (impact, per-turn, exit). The user found it ugly on light.
  light:           { amin: 0.2, gamma: 0.95, glowBlur: 0 },
  dark:            { amin: 0.0, gamma: 1.1, glowBlur: 14 },
  "premium-light": { amin: 0.2, gamma: 0.95, glowBlur: 0 },
  "premium-dark":  { amin: 0.0, gamma: 1.1, glowBlur: 14 },
};
// The logo's gradient (--logo-stop-1..3, Brand 2026, as the app's logoGradient token), the pixels (--pull-dot) and
// the glow on dark surfaces (--pull-glow), for the theme and brand on the page when the loader is made.
const tokenColors = () => {
  const style = getComputedStyle(document.documentElement);
  const v = (name) => style.getPropertyValue(name).trim();
  return { dot: v("--pull-dot"), logo: [v("--logo-stop-1"), v("--logo-stop-2"), v("--logo-stop-3")], glowColor: v("--pull-glow") };
};
const SEED = 7;
const T = {
  // pull phase (UI Designer's spec, see header)
  band: 150, armY: 72, fadeY: 24, logoBox: 34, padBottom: 10,
  split: 52,                 // logo units per half at the threshold (§9.5: 30); about 18px apart in total
  splitW: 34, splitZ: 0.9,   // split spring
  backW: 19, backZ: 0.61,    // page spring for cancel and exit: a light bounce above rest (as §9.5, ≤4ms sub-steps)
  // release onward
  refreshH: 76,
  windMs: 0, windExtra: 0, slamMs: 125,      // no wind-up: a pause here read as a hitch, the halves pull in on the first frame
  slamLead: .42,                             // share of the slam that runs from its first frame, the rest on u³
  // snapMs (release → impact) is derived below as windMs + slamMs, so the hit always lands on the slam's last frame
  settleMs: 320,
  // the page moves with the halves: it gives a little in the wind-up, is pulled in on the slam
  // (same u³), then takes one short, hard bounce at the hit; the logo only turns once it has settled
  giveY: 0,                                  // px the page gives during a wind-up, if there is one
  // no reversal at the hit: the page carries on up a little (the loader rides the middle of the gap),
  // then dips lightly below the hold and settles there (the user's call, 30 Oct)
  bounceV: -560, bounceW: 34, bounceZ: 0.52,
  spinDelay: 200,                            // ms after the hit before the first turn starts
  glowMs: 620,                               // soft glow around the logo at impact
  impactFx: 1,                               // 0 = a quiet hit: no glow, no jets, no flash as the pixels come up
  impactByPull: 1, impactLow: .3, impactFull: 140,   // 1 = the burst grows with the pull: this share at the threshold, full by this far
  sweepFrom: 60 / 360,                       // tech: a later turn's energy sweep leaves once the logo has turned 60° of it
  jetDrag: 5.1,                              // 1/s: how fast the galaxy jet streams slow
  // tech jets crack out: a frame ahead of the hit, already 20px out, very fast, braking hard
  techJetLeadMs: 18, techJetHead: 20, techJetDrag: 9,
  techJetEdgeFadeDark: .55,                    // dark surfaces only: 0 = no extra fade, 1 = gone at the screen edge. Read at draw time
  spin1Ms: 1050, spinMs: 900, holdMs: 620,
  spinTurns: 2,                              // full turns packed into the first spin, same spin1Ms
  exitMs: 880, exitRiseAt: 440,              // exit: stars go out rim-first, the logo breathes and fades, then the page rises
};
// derived, never stale: a host that tunes windMs/slamMs gets the impact on the slam's last frame
Object.defineProperty(T, "snapMs", { get() { return T.windMs + T.slamMs; }, set() {}, enumerable: true });
const DISK_K = SHAPE.bh / SHAPE.ah;          // tilt of the galaxy disk (y squash)
const CLEAR = SHAPE.logo / 2 + SHAPE.gap;    // the hexagon is ~round, so a circle keeps it clear
const LOGO_K = SHAPE.logo / 194;
const BOX_H = T.logoBox * 214 / 196;
const SPLIT_Y = -1;                          // straight up/down (ptr.js uses the H's slant)

// ---------------------------------------------------------------- easing
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t;
  const dsx = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) { const d = dsx(t); if (Math.abs(d) < 1e-6) break; t -= (sx(t) - x) / d; }
    return sy(Math.min(1, Math.max(0, t)));
  };
}
const easeSpin1 = bezier(.18, .62, .22, 1);    // kicked by the impact: fast start, soft stop
const easeSpin = bezier(.62, 0, .3, 1);        // later turns: soft both ends
const easeOut = bezier(.22, 1, .36, 1);
const clamp01 = t => Math.max(0, Math.min(1, t));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const springStep = (p, v, target, w, z, h) => { const a = -w * w * (p - target) - 2 * z * w * v; v += a * h; return [p + v * h, v]; };
// page and split springs, integrated in ≤4ms sub-steps so they behave the same at any frame rate
const pageSpring = (p, v, target, dt, w = T.backW, z = T.backZ) => {
  const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
  for (let i = 0; i < n; i++) [p, v] = springStep(p, v, target, w, z, h);
  return [p, v];
};
const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

// past the threshold the halves keep drawing apart with the pull, ever slower, toward 2.5x
const splitTarget = y => y <= T.armY ? y / T.armY : 1 + 1.5 * (1 - Math.exp(-(y - T.armY) / 55));
// logo centre during the pull: its box sits 10px above the moved page, clipped by the top edge
const pullCy = y => y - T.padBottom - BOX_H / 2;
// the lower half rides with the page; the upper half stays behind, so the pull stretches the gap
const splitCy = (y, sepUnits, scale) => pullCy(y) - sepUnits * LOGO_K * scale;

// ---------------------------------------------------------------- fields (immutable, shared)
function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function shapeF(x, y) {
  const ax = Math.abs(x), ay = Math.abs(y), n = SHAPE.n;
  const fH = Math.pow(ax / SHAPE.ah, n) + Math.pow(ay / SHAPE.bh, n);
  const fV = Math.pow(ax / SHAPE.av, n) + Math.pow(ay / SHAPE.bv, n);
  let f = Math.min(fH, fV);
  if (ay < 1.2) f = Math.min(f, ax / (SHAPE.ah * SHAPE.ray));
  return f;
}

function makeGalaxy(pal) {
  const rnd = mulberry32(SEED * 9973 + 11);
  const pts = [], grid = new Map(), cell = 3;
  const key = (x, y) => Math.floor(x / cell) + "," + Math.floor(y / cell);
  const near = (x, y, d) => {
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const list = grid.get((gx + i) + "," + (gy + j)); if (!list) continue;
      for (const q of list) if ((q.x - x) ** 2 + (q.y - y) ** 2 < d * d) return true;
    }
    return false;
  };
  const add = p => { pts.push(p); const k = key(p.x, p.y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); };
  const W = SHAPE.ah * SHAPE.ray, Hh = SHAPE.bh;
  let rMaxDisk = 0;
  for (let tries = 0; tries < 60000 && pts.length < 360; tries++) {
    const x = (rnd() * 2 - 1) * W;
    const y = Math.sign(rnd() - .5) * Math.pow(rnd(), 1.35) * Hh;   // biased to the midline
    const f = shapeF(x, y);
    if (f > 1) continue;
    if (rnd() > Math.pow(1 - f, 0.6) + 0.04) continue;
    if (Math.hypot(x, y) < CLEAR + 0.6) continue;
    if (near(x, y, 1.15 + 2.2 * f)) continue;                       // tight at the core, airy at the tips
    const t = Math.pow(1 - f, pal.gamma);
    let r = SHAPE.rmin + (SHAPE.rmax - SHAPE.rmin) * t * (0.45 + 0.55 * rnd());
    let bright = false;
    if (rnd() < 0.025 + 0.07 * t) { r = SHAPE.rmax * (1.25 + 0.55 * rnd()); bright = true; }
    const a = Math.min(1, pal.amin + (1 - pal.amin) * t * (0.55 + 0.45 * rnd()) + (bright ? 0.25 : 0));
    const R = Math.hypot(x, y / DISK_K), th = Math.atan2(y / DISK_K, x);
    rMaxDisk = Math.max(rMaxDisk, R);
    add({ x, y, R, th, r, a,
      tw: rnd() < 0.55 ? 0.22 + 0.4 * rnd() : 0.06 * rnd(), twf: 0.45 + 0.9 * rnd(), twp: rnd() * Math.PI * 2,
      wob: 0.15 + 0.25 * rnd(), wobf: 0.2 + 0.4 * rnd(), wobp: rnd() * 6.28, r0: 1.5 + 4 * rnd(), jitter: rnd() });
  }
  // bright bar on the horizontal axis: the centre ray at rest, the two trailing arms while turning
  for (let i = 0, made = 0; i < 4000 && made < 90; i++) {
    const side = rnd() < .5 ? -1 : 1;
    const x = side * (CLEAR + 1 + Math.pow(rnd(), 0.8) * (W - CLEAR - 1));
    const f = Math.abs(x) / W;
    const y = (rnd() + rnd() + rnd() - 1.5) * (0.9 + 2.6 * (1 - f));
    if (near(x, y, 1.0 + 1.6 * f)) continue;
    const t = Math.pow(1 - f, pal.gamma);
    const R = Math.hypot(x, y / DISK_K), th = Math.atan2(y / DISK_K, x);
    rMaxDisk = Math.max(rMaxDisk, R);
    add({ x, y, R, th,
      r: SHAPE.rmin + (SHAPE.rmax - SHAPE.rmin) * (0.5 + 0.5 * t) * (0.7 + 0.3 * rnd()),
      a: Math.min(1, 0.25 + 0.75 * t * (0.75 + 0.25 * rnd())),
      tw: 0.12 + 0.25 * rnd(), twf: 0.45 + 0.9 * rnd(), twp: rnd() * Math.PI * 2,
      wob: 0.1 + 0.15 * rnd(), wobf: 0.2 + 0.4 * rnd(), wobp: rnd() * 6.28, r0: 1.5 + 4 * rnd(), jitter: rnd() });
    made++;
  }
  for (const p of pts) {
    const rn = p.R / rMaxDisk;
    p.w = 30 - 25 * Math.pow(rn, 0.7);         // follow stiffness: inner tight, outer lazy
    p.burst = 520 + 640 * rn + 160 * p.jitter; // outer dust takes longer to arrive
    p.over = 0.12 + 0.22 * rn * p.jitter;      // how far past its orbit the blast throws it
  }
  // bipolar jets at the impact
  const jets = [];
  for (let i = 0; i < 230; i++) {
    jets.push({ side: i % 2 ? 1 : -1, delay: 140 * Math.pow(rnd(), 1.3), v0: 500 + 680 * rnd(),
      spread: (rnd() + rnd() + rnd() - 1.5) * 7.5, y0: (rnd() + rnd() - 1) * 2.2,
      drift: 0.6 + 1.6 * rnd(), driftF: 1.2 + 2.2 * rnd(), driftP: rnd() * 6.28,
      life: 620 + 420 * rnd(), r: 0.2 + 0.32 * rnd(), a: 0.28 + 0.4 * rnd() });
  }
  return { pts, jets, rMaxDisk };
}

// tech: square pixels on a 3px grid, in horizontal lanes that hold the lens shape
function makeTech(pal) {
  const rnd = mulberry32(SEED * 7919 + 3);
  const g = 3, Lmax = SHAPE.ah * SHAPE.ray, lanes = [];
  for (let j = -5; j <= 5; j++) {
    const y = j * g;
    const L = Lmax * Math.pow(Math.max(0, 1 - Math.abs(j) / 6.2), 1.2);
    const px = [];
    for (const side of [-1, 1]) for (let i = 1; i * g < L; i++) {
      const x = i * g, f = x / L;
      if (Math.hypot(x, y * 1.15) < CLEAR + 2.5) continue;
      if (rnd() > 0.84 * Math.pow(1 - f, 0.7) + 0.05) continue;
      const t = Math.pow(1 - f, pal.gamma);
      const sz = (0.5 + 1.3 * Math.pow(1 - f, 1.3)) * (0.8 + 0.4 * rnd());   // ~1.8px by the logo, ~0.5px at the tips
      px.push({ side, x, s: Math.round(sz * 4) / 4,
        a: Math.min(1, 0.06 + (pal.amin * 0.5 + (1 - pal.amin) * t * (0.65 + 0.35 * rnd())) * 0.78),
        seed: rnd() * 1000, flick: rnd() < 0.35 });
    }
    lanes.push({ y, L, speed: 1 - Math.abs(j) * 0.11, px });
  }
  const jets = [];
  for (const side of [-1, 1]) for (const j of [-2, -1, 0, 1, 2]) {
    jets.push({ side, y: j * g, v0: [1700, 2400, 3000, 2400, 1700][j + 2] * (0.9 + 0.2 * rnd()), life: 460 + 240 * rnd(), seed: rnd() * 1000 });
  }
  return { lanes, jets, g, Lmax };
}

const fieldCache = {};
function fields(palKey) {
  if (!fieldCache[palKey]) fieldCache[palKey] = { galaxy: makeGalaxy(PALETTES[palKey]), tech: makeTech(PALETTES[palKey]) };
  return fieldCache[palKey];
}
let logoPaths = null;
const paths = () => logoPaths || (logoPaths = [new Path2D(LOGO_A), new Path2D(LOGO_B)]);

// ---------------------------------------------------------------- instance
function create(box, opts) {
  opts = opts || {};
  const cfg = { style: opts.style || "tech", surface: opts.surface || "dark", premium: !!opts.premium,
    reducedMotion: opts.reducedMotion != null ? !!opts.reducedMotion
      : (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches),
    onFinish: opts.onFinish || null, onImpact: opts.onImpact || null };
  let colors = (opts.colors || tokenColors)();
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:" + (opts.height || 170) + "px;pointer-events:none;display:block";
  box.appendChild(canvas);
  let ctx = null, cw = 0, ch = 0, dpr = 1;

  const S = {
    phase: "idle", t: 0, clock: 0, offset: 0, vOff: 0,
    s: 0, vs: 0, sepFrom: 0, offFrom: 0,
    impactT: 0, phi: 0, spinIdx: 0, spinT: 0, holding: false, wantDone: false,
    flow: 0, vFlow: 0, prevPhi: 0, spinE: -1, sweepAt: -1, risen: false, impacts: 0,
    debugZoom: 1,
  };
  let psi = null, vel = null;   // galaxy spring state per particle, per instance
  let finishedResolve = null, finished = Promise.resolve();

  const palKey = () => (cfg.premium ? "premium-" : "") + cfg.surface;

  function setPhase(ph) {
    S.phase = ph; S.t = 0;
    if (ph === "idle") {
      S.offset = 0; S.vOff = 0; S.s = 0; S.vs = 0;
      if (finishedResolve) { const r = finishedResolve; finishedResolve = null; r(); }
      if (cfg.onFinish) cfg.onFinish();
    }
  }
  function startRefresh() {
    setPhase("refresh");
    Object.assign(S, { impactT: 0, phi: 0, spinIdx: 0, spinT: 0, holding: false, flow: 0, vFlow: 0, prevPhi: 0, spinE: -1, sweepAt: -1 });
    const n = fields(palKey()).galaxy.pts.length;
    psi = new Float32Array(n); vel = new Float32Array(n);
  }

  // ---- public: input from the host
  function pull(y) {
    if (S.phase === "idle" || S.phase === "cancel") {
      if (S.phase === "idle") { S.s = 0; S.vs = 0; finished = new Promise(r => { finishedResolve = r; }); }
      S.phase = "pull"; S.t = 0;
    }
    if (S.phase === "pull") S.offset = Math.max(0, y);
  }
  function release(armed) {
    if (S.phase !== "pull") return;
    S.sepFrom = S.s * T.split; S.offFrom = S.offset; S.vOff = 0;
    S.power = T.impactByPull ? T.impactLow + (1 - T.impactLow) * smooth(T.armY, T.impactFull, S.offset) : 1;
    setPhase(armed ? "snap" : "cancel");
  }
  function done() { S.wantDone = true; }

  // ---- simulation
  function step(dtMs) {
    const dt = Math.max(0, Math.min(64, dtMs));
    S.t += dt; S.clock += dt;
    const h = Math.min(0.032, dt / 1000);
    if (S.phase === "pull" || S.phase === "cancel") {
      if (S.phase === "cancel") [S.offset, S.vOff] = pageSpring(S.offset, S.vOff, 0, h);
      [S.s, S.vs] = pageSpring(S.s, S.vs, splitTarget(Math.max(0, S.offset)), h, T.splitW, T.splitZ);
      if (S.phase === "cancel" && Math.abs(S.offset) < 0.3 && Math.abs(S.vOff) < 3) setPhase("idle");
    } else if (S.phase === "snap") {
      S.offset = cfg.reducedMotion ? S.offFrom + (T.refreshH - S.offFrom) * easeOut(clamp01(S.t / T.settleMs)) : snapOffset(S.t);
      if (S.t >= T.snapMs) {
        if (cfg.reducedMotion) { setPhase("refresh"); S.impactT = 0; S.spinIdx = 0; S.holding = true; S.spinT = 0; }
        else {
          startRefresh();
          // the hit: the page arrives at the hold height and rebounds once, harder for a longer slam
          const slam = Math.max(0, S.offFrom + T.giveY - T.refreshH);
          S.offset = T.refreshH; S.vOff = T.bounceV * (0.75 + 0.25 * clamp01(slam / 40));
        }
        // the halves have met: the host can hang its screen knock on this exact step
        S.impacts++;
        if (cfg.onImpact) cfg.onImpact();
      }
    } else if (S.phase === "refresh") {
      S.impactT += dt;
      if (cfg.reducedMotion) S.offset = S.offFrom + (T.refreshH - S.offFrom) * easeOut(clamp01((S.impactT + T.snapMs) / T.settleMs));
      else if (S.impactT < T.spinDelay) [S.offset, S.vOff] = pageSpring(S.offset, S.vOff, T.refreshH, h, T.bounceW, T.bounceZ);
      else { S.offset = T.refreshH; S.vOff = 0; }   // the page holds still while the logo turns
      if (cfg.reducedMotion) {
        if (S.wantDone) { setPhase("exit"); S.offFrom = S.offset; S.risen = false; }
      } else if (S.impactT >= T.spinDelay) {   // the first turn waits for the bounce to settle
        S.spinT += Math.min(dt, S.impactT - T.spinDelay);
        const dur = S.spinIdx === 0 ? T.spin1Ms : T.spinMs;
        if (!S.holding) {
          const e = (S.spinIdx === 0 ? easeSpin1 : easeSpin)(clamp01(S.spinT / dur));
          S.phi = (S.spinIdx === 0 ? e * T.spinTurns : S.spinIdx + T.spinTurns - 1 + e) * Math.PI * 2;
          if (S.spinE < T.sweepFrom && e >= T.sweepFrom && S.spinIdx > 0) S.sweepAt = S.impactT;
          S.spinE = e;
          if (S.spinT >= dur) { S.holding = true; S.spinT = 0; S.spinE = -1; }
        } else {
          S.phi = (S.spinIdx + T.spinTurns) * Math.PI * 2;
          if (S.wantDone && S.spinT > 140) { setPhase("exit"); S.offFrom = S.offset; S.risen = false; }
          else if (S.spinT >= T.holdMs) { S.holding = false; S.spinT = 0; S.spinIdx++; }
        }
        integrate(dt); flowStep(dt);
      } else { integrate(dt); flowStep(dt); }
    } else if (S.phase === "exit") {
      // the page waits for the logo to fade, then rises on the bounce spring
      if (S.t >= T.exitRiseAt) [S.offset, S.vOff] = pageSpring(S.offset, S.vOff, 0, h);
      if (!cfg.reducedMotion) { integrate(dt); flowStep(dt); }
      if (S.t >= T.exitMs && Math.abs(S.offset) < 0.3 && Math.abs(S.vOff) < 3) setPhase("idle");
    }
  }
  function flowStep(dt) {   // tech: lanes stream outward at a speed that trails the spin (inertia)
    const h = Math.max(1e-4, dt / 1000);
    const phiDot = (S.phi - S.prevPhi) / h; S.prevPhi = S.phi;
    S.vFlow += (phiDot * 9 - S.vFlow) * (1 - Math.exp(-h / 0.28));
    S.flow += S.vFlow * h;
  }
  function integrate(dt) {  // galaxy: each particle follows the logo angle through a damped spring
    if (cfg.style !== "galaxy" || !psi) return;
    const pts = fields(palKey()).galaxy.pts, zeta = 0.78;
    let h = dt / 1000;
    const sub = Math.max(1, Math.ceil(h / (1 / 240)));
    h /= sub;
    for (let k = 0; k < sub; k++) for (let i = 0; i < pts.length; i++) {
      const w = pts[i].w;
      const acc = w * w * (S.phi - psi[i]) - 2 * zeta * w * vel[i];
      vel[i] += acc * h; psi[i] += vel[i] * h;
    }
  }

  // ---- drawing
  function resize() {
    dpr = window.devicePixelRatio || 1;
    cw = canvas.clientWidth; ch = canvas.clientHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // page during the release: gives with the wind-up, then is pulled in on the slam's u³,
  // reaching the hold height at full speed on the step the halves meet
  const slamCurve = u => T.slamLead * u + (1 - T.slamLead) * u * u * u;
  function snapOffset(t) {
    const from = S.offFrom + T.giveY;
    if (t < T.windMs) return S.offFrom + T.giveY * easeOut(t / T.windMs);
    const u = clamp01((t - T.windMs) / T.slamMs);
    return from + (T.refreshH - from) * slamCurve(u);
  }
  function snapSep(t) {
    if (t < T.windMs) return S.sepFrom + T.windExtra * easeOut(t / T.windMs);
    const u = clamp01((t - T.windMs) / T.slamMs);
    return (S.sepFrom + T.windExtra) * (1 - slamCurve(u));
  }
  function drawHalf(path, sgn, cx, cy, o, pal) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(o.rot);
    ctx.scale(o.scale * o.sx, o.scale * o.sy);
    ctx.translate(-88 * LOGO_K, -97 * LOGO_K);
    ctx.scale(LOGO_K, LOGO_K);
    ctx.translate(0, -sgn * SPLIT_Y * o.sep);   // logo units: A straight up, B straight down
    const g = ctx.createLinearGradient(0, 0, 176, 194);
    g.addColorStop(0, pal.logo[0]); g.addColorStop(0.5, pal.logo[1]); g.addColorStop(1, pal.logo[2]);
    ctx.globalAlpha = o.alpha;
    ctx.fillStyle = g;
    if (o.glow > 0.01 && pal.glowBlur > 0) { ctx.shadowColor = pal.glowColor; ctx.shadowBlur = o.glow * pal.glowBlur * dpr * S.debugZoom; }
    ctx.fill(path);
    ctx.restore();
  }

  function render() {
    if (!ctx || canvas.clientWidth !== cw || canvas.clientHeight !== ch) resize();
    ctx.clearRect(0, 0, cw, ch);
    if (S.phase === "idle") return;
    const pal = { ...PALETTES[palKey()], ...colors }, F = fields(palKey());
    const off = Math.max(0, S.offset);

    const galaxyCy = Math.max(10, Math.min(56, off / 2));
    let cy = galaxyCy;
    if (S.phase === "snap" || S.phase === "refresh") {
      const since = S.phase === "snap" ? S.t : S.impactT + T.snapMs;
      const e = easeOut(clamp01(since / T.settleMs));
      const ride = splitCy(off, S.phase === "snap" ? snapSep(S.t) : 0, 1);   // ride the page while closing
      cy = ride + (galaxyCy - ride) * e;
    }
    const cx = cw / 2, sec = S.clock / 1000, Z = S.debugZoom;

    let sep = 0, alpha = 1, scale = 1, rot = 0, sx = 1, sy = 1, glow = 0;
    if (S.phase === "pull" || S.phase === "cancel") {
      alpha = Math.min(1, off / T.fadeY);
      scale = 0.8 + 0.2 * Math.min(1, off / T.armY);
      sep = S.s * T.split;
      cy = splitCy(off, sep, scale);
    } else if (S.phase === "snap") {
      sep = snapSep(S.t);
    } else {
      const it = S.impactT, u = it / 1000;
      const amt = Math.exp(-u * 13) * Math.cos(u * 36);   // a light squash from the vertical hit
      sx = 1 + 0.07 * amt; sy = 1 - 0.09 * amt;
      if (!cfg.reducedMotion) {
        glow = T.impactFx * S.power * smooth(0, 70, it) * (1 - smooth(70, T.glowMs, it));
        if (cfg.style === "tech" && S.sweepAt >= 0) {
          const st = it - S.sweepAt;
          glow = Math.max(glow, 0.32 * smooth(0, 90, st) * (1 - smooth(90, 520, st)));
        }
      }
      rot = S.phi;
      if (S.phase === "exit") {
        if (!cfg.reducedMotion) glow = 0.55 * Math.sin(Math.PI * clamp01(S.t / 460));
        const e = easeSpin(clamp01((S.t - 260) / 380));
        scale *= 1 - 0.12 * e; alpha = 1 - e;
      }
    }

    if (Z !== 1) { ctx.save(); ctx.translate(cx, cy); ctx.scale(Z, Z); ctx.translate(-cx, -cy); }
    if (S.phase === "snap" && cfg.style === "tech" && !cfg.reducedMotion && T.impactFx) {
      drawTechJets(F.tech, pal, cx, cy, S.t - (T.snapMs - T.techJetLeadMs));
      ctx.globalAlpha = 1;
    }
    if ((S.phase === "refresh" || S.phase === "exit") && !cfg.reducedMotion) {
      const exiting = S.phase === "exit";
      if (cfg.style === "tech") drawTech(F.tech, pal, cx, cy, S.impactT, exiting, sec);
      else drawGalaxy(F.galaxy, pal, cx, cy, S.impactT, exiting, sec);
      ctx.globalAlpha = 1;
    }
    const [pa, pb] = paths();
    const o = { sep, alpha, scale, rot, sx, sy, glow };
    drawHalf(pa, -1, cx, cy, o, pal);
    drawHalf(pb, 1, cx, cy, o, pal);
    ctx.globalAlpha = 1;
    if (Z !== 1) ctx.restore();
  }

  function drawGalaxy(gf, pal, cx, cy, it, exiting, sec) {
    // jets: dust fired out of both sides, bright only near the core
    if (!exiting && it < 1200) {
      ctx.strokeStyle = pal.dot; ctx.lineCap = "round";
      for (const j of gf.jets) {
        const t = (it - j.delay) / 1000;
        if (t <= 0 || t * 1000 > j.life) continue;
        const u = t * 1000 / j.life, k = T.jetDrag;
        const dist = (j.v0 / k) * (1 - Math.exp(-k * t)), v = j.v0 * Math.exp(-k * t);
        const x = j.side * (CLEAR + dist);
        const float = j.drift * Math.sin(t * j.driftF * 6.28 + j.driftP) * smooth(0.05, 0.35, t);
        const y = j.y0 + j.spread * Math.pow(dist / 220, 1.2) + float;
        const near = 0.2 + 0.8 * Math.exp(-dist / 48), taper = Math.pow(clamp01(1 - dist / 250), 0.6);
        ctx.globalAlpha = j.a * near * taper * Math.pow(1 - u, 1.4) * smooth(0, 0.05, u);
        if (ctx.globalAlpha < 0.008) continue;
        const tail = Math.min(2.4, v * 0.0035);
        ctx.lineWidth = 2 * j.r * (0.6 + 0.4 * Math.exp(-dist / 50));
        ctx.beginPath(); ctx.moveTo(cx + x - j.side * tail, cy + y); ctx.lineTo(cx + x + j.side * 0.01, cy + y); ctx.stroke();
      }
    }
    // dust: thrown past its orbit by the burst, pulled back in, then swirls with the logo
    ctx.fillStyle = pal.dot;
    const pts = gf.pts;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const b = clamp01(it / p.burst), be = 1 - Math.pow(1 - b, 3.4);
      let R = p.r0 + (p.R - p.r0) * be + p.R * p.over * Math.sin(Math.PI * clamp01(b * 1.25)) * (1 - b);
      let fade = 0;
      if (exiting) {
        const start = 300 * (1 - p.R / gf.rMaxDisk) + 90 * p.jitter;   // the rim goes out first
        fade = easeSpin(clamp01((S.t - start) / 300));
        R *= 1 + 0.1 * fade;
      }
      const th = p.th + (psi ? psi[i] : 0);
      const x = R * Math.cos(th) + p.wob * Math.sin(sec * p.wobf * 6.28 + p.wobp);
      const y = R * Math.sin(th) * DISK_K + p.wob * 0.7 * Math.cos(sec * p.wobf * 5.1 + p.wobp);
      const tw = 1 - p.tw * (0.5 + 0.5 * Math.sin(sec * p.twf * 6.28 + p.twp));
      const hot = 1 - be;
      const a = Math.min(1, p.a * (1 + hot * 1.1)) * tw * (1 - fade) * smooth(CLEAR - 1.5, CLEAR + 2.5, Math.hypot(x, y));
      if (a < 0.01) continue;
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(cx + x, cy + y, p.r * (1 + 0.4 * hot), 0, Math.PI * 2); ctx.fill();
    }
  }

  // data-burst jets: broken runs of pixels on the middle lanes, cracking out to the screen edges.
  // jt is ms since they fired (a frame ahead of the hit)
  function drawTechJets(tf, pal, cx, cy, jt) {
    if (jt <= 0 || jt > 800) return;
    const g = tf.g, t = jt / 1000, k = T.techJetDrag, edge = cw / 2 + 4;
    const px = v => Math.round(v * dpr) / dpr;
    const crack = 1 - smooth(60, 150, jt);                         // the first ~100ms burn brighter and bigger
    // dark only: thin out toward the screen edge, from about mid-way, smoothly
    const edgeFade = cfg.surface === "dark" ? clamp01(T.techJetEdgeFadeDark) : 0;
    ctx.fillStyle = pal.dot;
    for (const j of tf.jets) {
      const u = jt / j.life;
      if (u >= 1) continue;
      const head = T.techJetHead + (j.v0 * (0.3 + 0.7 * S.power) / k) * (1 - Math.exp(-k * t));   // a light hit carries less far
      for (let d = 0; d <= head && CLEAR + d <= edge; d += g) {
        if (hash(Math.round(d / g), j.seed) < 0.3) continue;       // dropouts read as data, not a beam
        const far = 0.42 + 0.58 * Math.exp(-d / 90);               // still visible out at the edges
        let a = 0.9 * (0.5 + 0.5 * S.power) * (1 + 0.4 * crack) * far * Math.pow(1 - u, 1.4) * (0.22 + 0.78 * Math.pow(d / head, 2));
        if (edgeFade) a *= 1 - edgeFade * smooth(0.4, 1, (CLEAR + d) / edge);
        if (a < 0.01) continue;
        ctx.globalAlpha = Math.min(1, a);
        const js = (0.6 + 0.7 * Math.exp(-d / 110)) * (1 + 0.35 * crack);
        ctx.fillRect(px(cx + j.side * (CLEAR + d) - js / 2), px(cy + j.y - js / 2), js, js);
      }
    }
  }

  function drawTech(tf, pal, cx, cy, it, exiting, sec) {
    const g = tf.g;
    const px = v => Math.round(v * dpr) / dpr;                    // crisp pixels on the device grid
    const near = d => 0.2 + 0.8 * Math.exp(-d / 48);
    ctx.fillStyle = pal.dot;
    if (!exiting && T.impactFx) drawTechJets(tf, pal, cx, cy, it + T.techJetLeadMs);
    // the field boots up from the centre and streams outward while the logo turns;
    // a later turn's sweep leaves once the logo has turned 60° of it
    const q = S.spinE >= T.sweepFrom ? (S.spinE - T.sweepFrom) / (1 - T.sweepFrom) : -1;
    const front = q >= 0 ? CLEAR + easeOut(q) * (tf.Lmax - CLEAR) : -999;
    for (const lane of tf.lanes) {
      const span = Math.max(1, lane.L - CLEAR);
      for (const p of lane.px) {
        const b = clamp01((it - ((p.x - CLEAR) / 0.75 + (p.seed % 40))) / 90);   // cascade at 750 px/s
        if (b <= 0) continue;
        let d = ((p.x - CLEAR) + S.flow * lane.speed) % span; if (d < 0) d += span;
        const x = CLEAR + Math.round(d / g) * g;                    // step from cell to cell
        let a = T.impactFx ? p.a * (1 + (1 - b) * 0.8 * S.power) : p.a * b;
        a *= smooth(lane.L, lane.L - 12, x) * smooth(CLEAR, CLEAR + 5, x);
        if (p.flick && hash(Math.floor(sec * 7 + p.seed), p.seed) < 0.16) a *= 0.2;   // LED flicker
        if (front > 0) a += 0.3 * p.a * Math.exp(-Math.pow((x - front) / 7, 2));
        if (exiting) a *= 1 - clamp01((S.t - (320 * (1 - x / tf.Lmax) + (p.seed % 3) * 30)) / 70);
        if (a < 0.01) continue;
        ctx.globalAlpha = Math.min(1, a);
        ctx.fillRect(px(cx + p.side * x - p.s / 2), px(cy + lane.y - p.s / 2), p.s, p.s);
      }
    }
  }

  function beat() {
    if (S.phase !== "refresh") return S.phase;
    if (S.impactT < 500) return "burst";
    if (S.spinIdx === 0) return S.holding ? "hold" : "spin";
    return S.holding ? "hold" : "loop";
  }

  return {
    pull, release, done, step, render,
    offset: () => S.offset,
    get phase() { return S.phase; },
    get beat() { return beat(); },
    get finished() { return finished; },
    get impactCount() { return S.impacts; },
    set(o) {
      if (o.style) cfg.style = o.style;
      if (o.surface) cfg.surface = o.surface;
      if (o.premium != null) cfg.premium = !!o.premium;
      if (o.reducedMotion != null) cfg.reducedMotion = !!o.reducedMotion;
      if (o.surface || o.premium != null) colors = (opts.colors || tokenColors)();
      if ("onFinish" in o) cfg.onFinish = o.onFinish;
      if ("onImpact" in o) cfg.onImpact = o.onImpact;
      if (psi && psi.length !== fields(palKey()).galaxy.pts.length) { psi = null; vel = null; }
    },
    destroy() { canvas.remove(); if (finishedResolve) { finishedResolve(); finishedResolve = null; } },
    _state: S,   // for tests
  };
}

export const HsbPullLoader = { create, constants: T };
