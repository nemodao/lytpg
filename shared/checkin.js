// Daily check-in (check-in brief, 16 Dec 2026): Earn's Daily check-in tab (Home has no card, owner 17 Dec).
// Everything is drawn from the getList answer as it is (fields D1–D11 of the brief); nothing is worked out on the device:
// not "today", not the streak, not a missed day (API guide R1).
import { coin } from './components.js';
import { tok, tokMs } from './tokens.js';
import { fetchCheckIn, sendCheckIn } from './data-source.js';
import { track } from './tracking.js';

// What the two screens draw, from getList's `result`. null when the card and tab must not show (display 0, M6).
export function checkInView(raw) {
  if (!raw || raw.display === 0 || !raw.display) return null;
  const { today } = raw.display;
  const schedule = raw.config.cycles[0].days.map((d) => ({ day: d.dayInCycle, coins: Number(d.pointValue) })).sort((a, b) => a.day - b.day); // D1, D2
  const all = raw.status.checkins || [];
  const mine = all.filter((row) => row.cycle === today.cycle); // D4: this streak only
  const doneDays = new Set(mine.map((row) => row.dayInCycle));
  const n = schedule.length;
  const coinsOf = (day) => schedule.find((d) => d.day === day)?.coins ?? 0;
  // D7, D8, D11: the button. not_allow wins over everything: the button is off, no reason shown.
  const state = raw.display.participateStatus !== 'allow' ? 'not-allow'
    : today.checkInState === 'can_checkin' ? 'can'
      : today.checkInState === 'completed' ? 'completed' : 'checked';
  return {
    taskId: raw.display.taskId,
    n,
    total: schedule.reduce((sum, d) => sum + d.coins, 0), // D3
    doneCount: doneDays.size, // D5
    todayDay: today.dayInCycle, // D6
    todayCoins: coinsOf(today.dayInCycle),
    state,
    // D9: tomorrow's coins, by dayInCycle (not array position): Day 1 after the last day. Only after checking in today.
    tomorrowCoins: state === 'checked' ? coinsOf((today.dayInCycle % n) + 1) : null,
    days: schedule.map((d) => ({
      ...d,
      last: d.day === n,
      status: doneDays.has(d.day) ? 'done' : d.day === today.dayInCycle && state !== 'completed' ? 'today' : 'later',
    })),
    // D10: every streak, newest first (the API sends oldest first), 10 rows; the Coins page has the rest.
    history: [...all].sort((a, b) => (a.checkinDate < b.checkinDate ? 1 : a.checkinDate > b.checkinDate ? -1 : b.cycle - a.cycle))
      .slice(0, 10).map((row) => ({ date: row.checkinDate, day: row.dayInCycle, coins: Number(row.pointEarned) })),
    // The rules from the task's config in CRM (Nemo, 18 Dec 2026): the coins' expiry and the T&C document. Missing or
    // null hides each line; "" counts as null.
    expiryDays: raw.display.pointExpirationType === 'days_after_claim' && Number(raw.display.pointExpirationWindow) > 0
      ? Number(raw.display.pointExpirationWindow) : null,
    noExpiry: raw.display.pointExpirationType === 'no_limit',
    termsUrl: (typeof raw.display.termsUrl === 'string' && raw.display.termsUrl.trim()) || null,
  };
}

export const loadCheckIn = () => fetchCheckIn().then(checkInView);

// Tracking (TRACKING.md §I): where the user is in the streak, as text. `checkin_done`: days done in this streak so
// far; `last_day`: today is the last day (the big reward).
const STATE_PARAM = { can: 'can', checked: 'checked', completed: 'completed', 'not-allow': 'not_allow' };
export const checkInParams = (view) => ({
  checkin_state: STATE_PARAM[view.state],
  checkin_day: view.todayDay,
  checkin_days: view.n,
  checkin_done: view.doneCount,
  last_day: view.todayDay === view.n,
});
// The answer of checkinTask/checkin: success, already (ALREADY_CHECKIN), or fail with the API's code.
const resultParams = (answer) => (answer.ok ? { result: 'success' }
  : answer.message === 'ALREADY_CHECKIN' ? { result: 'already', error_code: answer.message }
    : { result: 'fail', error_code: answer.message || 'ERROR_SYSTEM' });

// The streak (owner, 17 Dec 2026: "một chuỗi, rõ ràng về động lực"): the app's flame (trade guide's _FlamePainter, same
// paths) with the days done in this streak (D5) under it. The flame is out while the streak is at 0
// (a new customer, or back to Day 1) and burns once a day is done. `grew`: the count just went up (pressing worked).
// Drawn in 3D (owner, 17 Dec): a glow behind, a deeper copy under the body for thickness, the body, a shade on its lower
// right, a gloss along the left edge, and the core drawn small above the count so the count sits on even colour. Colours: the flame and HOT tokens
// (shared/checkin.css), grey while the streak is out.
const BODY = 'M12 11.33C14.61 7.63 12.19 2.57 10.88 1.32C10.88 5.12 8.38 7.25 6.77 8.83C5.17 10.41 4.16 12.89 4.16 15.09C4.16 19.24 7.67 22.6 12 22.6C16.33 22.6 19.84 19.24 19.84 15.09C19.84 13.17 18.46 10.16 17.23 8.83C14.89 12.59 13.58 12.59 12 11.33Z';
const FLAME = `<span class="ck-flame-box">
    <span class="ck-flame__glow"></span>
    <svg class="ck-flame" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <radialGradient id="ck-flame-body" cx=".5" cy=".72" r=".62"><stop offset="0" class="ck-f1"/><stop offset=".45" class="ck-f2"/><stop offset=".8" class="ck-f3"/><stop offset="1" class="ck-f4"/></radialGradient>
        <linearGradient id="ck-flame-shade" x1=".2" y1=".2" x2=".9" y2="1"><stop offset=".45" class="ck-fs0"/><stop offset="1" class="ck-fs1"/></linearGradient>
        <radialGradient id="ck-flame-core" cx=".5" cy=".7" r=".6"><stop offset="0" class="ck-c1"/><stop offset=".55" class="ck-c2"/><stop offset="1" class="ck-c3"/></radialGradient>
      </defs>
      <g class="ck-flame__body">
        <path class="ck-flame__depth" d="${BODY}" transform="translate(0 .8)"/>
        <path fill="url(#ck-flame-body)" d="${BODY}"/>
        <path fill="url(#ck-flame-shade)" d="${BODY}"/>
        <path class="ck-flame__gloss" d="M6.9 11.2C7.6 9.7 9.1 8.6 10.1 6.9C10.6 6 10.9 5 10.9 3.9C11.6 5.8 11 7.8 9.6 9.3C8.6 10.4 7.6 11.4 7.1 12.9C6.8 12.4 6.7 11.8 6.9 11.2Z"/>
        <ellipse class="ck-flame__gloss" cx="17.6" cy="11.6" rx=".55" ry=".9" transform="rotate(-20 17.6 11.6)"/>
      </g>
      <g class="ck-flame__inner"><path fill="url(#ck-flame-core)" transform="translate(12.2 9.4) scale(.42) translate(-12.2 -10.6)" d="M12.2 10.6C12.96 13.93 16.46 21 12.2 21C7.94 21 11.44 13.93 12.2 10.6Z"/></g>
    </svg>
  </span>`;
export function streakHead(ui, view, grew = false) {
  const lit = view.doneCount > 0;
  return `
    <div class="ck-streak${lit ? ' ck-streak--lit' : ''}${grew ? ' ck-streak--grew' : ''}">
      <span class="ck-streak__art">${FLAME}<b class="ck-streak__count num${String(view.doneCount).length > 2 ? ' ck-streak__count--long' : ''}">${ui.num(view.doneCount)}</b></span>
      <span class="ck-streak__label">${ui.t('checkin.streak.label')}</span>
    </div>`;
}

// The chain: the N days as links of one chain, joined by a bar that fills as days are done. Each link: its dot, the
// day's coins, its day: "Day 4" in full for today only, the others short ("D1", owner 17 Dec). Done: the flame disc with a tick. Today (to check in): the brand ring, pulsing. Later: plain.
// The last day is the big reward: the gift, larger. Up to 7 in one row; more: two even rows (N = 10: 5 + 5), above 14
// rows of 7. Columns follow N, so the chain never scrolls sideways.
export function streakChain(ui, view) {
  const n = view.days.length;
  const per = n <= 7 ? n : n <= 14 ? Math.ceil(n / 2) : 7;
  const link = (d) => {
    const gift = '<img class="ck-link__gift" src="../assets/images/home/giftbox.webp" alt="">';
    // The last day done keeps its gift hidden: it shows again while the checked-in moment plays, until the coins land.
    const dot = d.status === 'done' ? `${ui.icon('check')}${d.last ? gift : ''}`
      : d.last ? gift
        : coin('coin--xs');
    return `
      <li class="ck-link ck-link--${d.status}${d.last ? ' ck-link--last' : ''}" data-day="${d.day}">
        <span class="ck-link__dot">${dot}</span>
        <b class="ck-link__coins num">+${ui.num(d.coins)}</b>
        <span class="ck-link__day num">${ui.t(d.day === view.todayDay ? 'checkin.day' : 'checkin.dayShort', { day: ui.num(d.day) })}</span>
      </li>`;
  };
  const rows = [];
  for (let i = 0; i < n; i += per) rows.push(view.days.slice(i, i + per));
  return `<div class="ck-chain ck-chain--${view.state}">${rows.map((row) => `<ol class="ck-chain__row" style="--ck-cols:${per}">${row.map(link).join('')}</ol>`).join('')}</div>`;
}

// The line under the chain: what to do now and what it brings (D3, D9, the last day's coins). Nothing when the button
// is off for good (not allowed, completed): the button's own line says it.
export function streakMotive(ui, view) {
  const coins = (value) => `<span class="ck-inline num">${coin('coin--xs')}${ui.num(value)}</span>`;
  const big = view.days.find((d) => d.last);
  const goal = ui.tHtml('checkin.motive.goal', { n: ui.num(view.n), coins: coins(big.coins) });
  let text = '';
  if (view.state === 'can') text = view.doneCount ? ui.t('checkin.motive.keep') : `${ui.t('checkin.motive.start')} ${goal}`;
  else if (view.state === 'checked') {
    text = view.todayDay === view.n
      ? ui.tHtml('checkin.motive.full', { coins: coins(view.tomorrowCoins) }) // M3: the streak is full
      : `${ui.tHtml('checkin.tomorrow', { coins: coins(view.tomorrowCoins) })} ${goal}`;
  }
  return text ? `<p class="ck-motive">${ui.icon(view.state === 'checked' ? 'check' : 'bolt', 'icon--sm')}<span>${text}</span></p>` : '';
}

// The main button and, when it is off for good, the line in its place. Today's coins ride on the button (D2 of today).
const CHECKIN_NUDGE_AFTER = 1; // seconds after the button shows
export function checkInAction(ui, view, busy = false, nudged = false) {
  if (view.state === 'can') {
    const button = `<button class="btn btn--primary btn--lg btn--block ck-btn${busy ? ' is-busy' : ''}" type="button" data-action="checkin" data-track="loyalty_checkin_click" data-track-source="earn" data-track-checkin_day="${view.todayDay}" data-track-checkin_days="${view.n}" data-track-checkin_done="${view.doneCount}" data-track-last_day="${view.todayDay === view.n}"${busy ? ' aria-busy="true" disabled' : ''}>
      ${busy ? `<span class="spinner" aria-hidden="true"></span>${ui.t('checkin.sending')}` : `${ui.t('checkin.button')}<span class="ck-btn__coins num">+${ui.num(view.todayCoins)}${coin('coin--xs')}</span>`}
    </button>`;
    // While it can be pressed, the finger of Join's nudge (the tour's hand) comes in under it and keeps tapping it
    // (owner, 17 Dec); not while the check-in is being sent. `nudged`: already there before a redraw, it goes on tapping.
    if (busy) return button;
    return `<div class="join__cta ck-cta${nudged ? ' join__cta--nudged' : ''}" style="--nudge-after:${CHECKIN_NUDGE_AFTER}s">${button}<img class="join__finger" src="../assets/tour/finger.webp" alt=""></div>`;
  }
  // Completed (D8): the programme is used up: one line of text, no button, nothing about tomorrow.
  if (view.state === 'completed') return `<p class="ck-finished">${ui.icon('trophy', 'icon--sm')}<span>${ui.t('checkin.completed')}</span></p>`;
  const text = { checked: 'checkin.done', 'not-allow': 'checkin.button' }[view.state];
  return `<button class="btn btn--lg btn--block ck-btn" type="button" disabled>${view.state === 'checked' ? ui.icon('check', 'icon--sm') : ''}${ui.t(text)}</button>`;
}

// The "Please try again" line (M9): only when the redrawn screen still offers the button (API guide §5).
export const retryLine = (ui) => `<p class="ck-retry t-note" role="alert">${ui.icon('alert', 'icon--sm')}<span>${ui.t('checkin.retry')}</span></p>`;

// Pressing Check in: the button waits, the check-in is sent, then getList is read again and the screen
// redrawn whatever the answer (R7). Success: the coins of today's new row fly up from the button. A failure shows
// "Please try again" only when the button is still there (ALREADY_CHECKIN redraws silently).
export function mountCheckIn(root, { draw, onEarned, onError }) {
  preloadGift();
  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action="checkin"]');
    if (!button || button.disabled) return;
    const before = draw.view;
    draw(before, { busy: true });
    let answer;
    try { answer = await sendCheckIn(before.taskId); } catch { answer = { ok: false, message: 'ERROR_SYSTEM' }; }
    // Sent as soon as the answer is in, before getList is read again (which may fail). The streak as it was pressed.
    track('loyalty_checkin_result', { ...resultParams(answer), ...checkInParams(before), checkin_state: undefined });
    let after;
    // getList failed after pressing: no fresh answer, so no coins and no burst; the screen shows its getList error
    // (Home: the card goes; the tab: the error view).
    try { after = await loadCheckIn(); } catch { onError?.(); return; }
    if (!after) { draw(null); return; } // display 0 now: the card or tab goes
    const failed = !answer.ok && after.state === 'can';
    draw(after, { retry: failed, grew: answer.ok && after.doneCount > before.doneCount });
    // The button was redrawn: keep the keyboard and screen reader on it, or on the card when it is switched off.
    const next = root.querySelector('[data-action="checkin"]:not(:disabled)') || root.querySelector('.card');
    if (next) { if (!next.matches('button')) next.setAttribute('tabindex', '-1'); next.focus({ preventScroll: true }); }
    if (answer.ok) {
      // The coins come from the new history row (the answer does not say how many).
      const row = after.history.find((h) => h.day === after.todayDay) || after.history[0];
      if (row) onEarned?.(row.coins, before); // `before`: what the screen showed until now
    }
  });
}

// Checked in (owner, 17 Dec): a full-screen moment. The screen fades to dark and the closed gift lands at once,
// sharply, in a soft glow, on top; a few ticks later fireworks burst round it; under it "Check-in successful!" (one
// small line) and "You earned X coins"; only when the words are in the gift shakes, its lid flies off, coins big and
// small jump out and light shoots straight up out of the box. Then the dark fades away and the coins fly straight into today's
// day on the chain, which gets its tick, and one last burst of coins round it ends the moment. The light is built to
// read as real light: added together (plus-lighter), broad soft shafts going straight up out of the box, fading with
// height, specks rising. Skip (bottom corner) or Escape ends it at once, but today still gets its tick with the
// burst of coins round it.
// Timings: Earn's hero motion tokens. Reduced motion: no spreading or flying. Resolves when it has closed.
// The gift (owner, 17 Dec): the frosted-glass box in the fire tone, a rendered picture in two layers, body and lid,
// so the lid can fly off. Picture sizes: 3x the 180px it shows at (originals in Design Elements/checkin/).
const GIFT_SRC = { body: '../assets/images/checkin/gift-body.webp', lid: '../assets/images/checkin/gift-lid.webp' };
const GIFT = `<span class="ck-gift" aria-hidden="true">
  <img class="ck-gift__body" src="${GIFT_SRC.body}" alt="" decoding="async">
  <img class="ck-gift__lid" src="${GIFT_SRC.lid}" alt="" decoding="async">
</span>`;
// Load the two layers while the button waits, so the box is there the moment the effect starts.
let giftLoaded = false;
function preloadGift() {
  if (giftLoaded) return;
  giftLoaded = true;
  Object.values(GIFT_SRC).forEach((src) => { const im = new Image(); im.src = src; });
}
// Specks of light rising from the open box: each its own drift, size, speed and start, from a fixed seed (the same every
// time, nothing random on the device).
const EMBERS = Array.from({ length: 18 }, (_, i) => {
  const r = (n) => ((Math.sin((i + 1) * n) * 10000) % 1 + 1) % 1;
  return { x: (r(12.9) - 0.5) * 1.6, drift: (r(78.2) - 0.5) * 1.2, size: 1 + Math.round(r(37.7) * 2), speed: 1 + r(4.1) * 1.2, wait: r(93.3) * 2 };
});
// The coins out of the box: where each lands (in coin sizes from the box's mouth, upwards) and its size; big ones first
// and in front.
const COINS = [
  [0, -1.55, 1.15], [-1.25, -1.2, 0.85], [1.3, -1.25, 0.9], [-0.6, -2.3, 0.6], [0.7, -2.25, 0.65],
  [-2.05, -0.75, 0.55], [2.05, -0.8, 0.6], [-1.7, -2, 0.45], [1.75, -1.95, 0.45],
];
// The fireworks the moment opens with (owner, 17 Dec): needle fireworks, thin, sharp and tight, in the orange of the
// fire only, no round sparks; a few small ones round the gift (above, on both sides), all going off at the same moment.
// Each needle its own angle, reach, length and orange; places in gift sizes from the gift's middle; fixed seed.
const FIRE = ['var(--ui-hot-orange)', 'var(--ui-hot-amber)', 'var(--hsb-named-guide-flame-top)'];
const seed = (k) => (n) => ((Math.sin(k * n) * 10000) % 1 + 1) % 1;
const BURSTS = [
  { x: -1.0, y: -0.8, n: 18, reach: 0.55, wait: 0, from: 0 },
  { x: 0.08, y: -1.3, n: 20, reach: 0.6, wait: 0, from: 0 },
  { x: 1.05, y: -0.72, n: 18, reach: 0.5, wait: 0, from: 0 },
  { x: -1.2, y: 0.4, n: 16, reach: 0.45, wait: 0, from: 0 },
  { x: 1.22, y: 0.36, n: 16, reach: 0.48, wait: 0, from: 0 },
].map((b, k) => ({ ...b, needles: Array.from({ length: b.n }, (_, i) => {
  const r = seed(i + 1 + k * 40);
  return { a: ((i + (r(3.7) - 0.5) * 0.5) / b.n) * 360 + k * 7, d: b.reach * (0.8 + r(9.1) * 0.3), l: 0.35 + r(5.3) * 0.35, c: FIRE[(i + k) % FIRE.length] };
}) }));
const fireworks = () => `<div class="ck-cel__fireworks" aria-hidden="true">${BURSTS.map((b) => `<span class="ck-cel__burst" style="--ox:${b.x};--oy:${b.y};--wait:${b.wait};--from:${b.from}">${b.needles.map((f) => `<i class="ck-cel__streak" style="--a:${f.a.toFixed(1)}deg;--d:${f.d.toFixed(2)};--l:${f.l.toFixed(2)};--c:${f.c}"></i>`).join('')}</span>`).join('')}</div>`;
// The light out of the open box (owner, 17 Dec): a few broad shafts going straight up from inside it and staying put,
// fanning a little,
// each its own angle, width (degrees) and strength; spread so that together they rise from the whole mouth.
const SHAFTS = [[-32, 10, 0.5], [-21, 12, 0.7], [-10, 11, 0.85], [0, 14, 1], [11, 12, 0.85], [22, 11, 0.7], [33, 9, 0.5]];
// The last burst round today's day: coins thrown out all round, at uneven distances and sizes.
const SPARKS = Array.from({ length: 10 }, (_, i) => ({ a: (i / 10) * Math.PI * 2 + (i % 2) * 0.3, d: i % 3 ? 1.1 : 1.5, k: i % 2 ? 0.8 : 1.1 }));
// `target`: today's link on the chain (the coins fly into it; it holds back its tick until they land). None: the moment
// fades away where it is. `onLand`: called once, as the first coin lands or the moment is skipped (owner, 17 Dec: the
// streak count and today's tick change only then).
export function celebrate(ui, coins, target, onLand) {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    host.className = 'ck-cel';
    host.dataset.mode = 'dark'; // dark in both themes: its tokens take their dark values
    host.setAttribute('role', 'dialog');
    host.setAttribute('aria-modal', 'true');
    host.setAttribute('aria-label', ui.t('checkin.success.title'));
    const order = COINS.map((c, i) => ({ c, i })).reverse(); // small ones first in the page, so the big ones are in front
    host.innerHTML = `
      <div class="ck-cel__fill"></div>
      ${fireworks()}
      <div class="ck-cel__stage">
        <div class="ck-cel__gift">
          <span class="ck-cel__halo"></span>
          <span class="ck-cel__light">
            <span class="ck-cel__beam"></span>
            ${SHAFTS.map(([a, w, o], i) => `<span class="ck-cel__shaft" style="--a:${a}deg;--w:${w}deg;--o:${o};--i:${i}"></span>`).join('')}
          </span>
          ${EMBERS.map((e) => `<i class="ck-cel__ember" style="--x:${e.x.toFixed(2)};--drift:${e.drift.toFixed(2)};--s:${e.size};--speed:${e.speed.toFixed(2)};--wait:${e.wait.toFixed(2)}"></i>`).join('')}
          ${GIFT}
        </div>
        <h2 class="ck-cel__title">${ui.t('checkin.success.title')}</h2>
        <p class="ck-cel__earned num" role="status">${ui.tHtml('checkin.success.earned', { coins: `<b>${ui.num(coins)}</b>` })}</p>
      </div>
      <div class="ck-cel__coins">${order.map(({ c: [dx, dy, k], i }) => `<span class="ck-cel__coin" style="--i:${i};--dx:${dx};--dy:${dy};--k:${k}">${coin('coin--lg')}</span>`).join('')}</div>
      <button class="ck-cel__skip" type="button" data-track="loyalty_checkin_anim_skip">${ui.t('checkin.success.skip')}${ui.icon('right', 'icon--sm')}</button>`;
    document.body.append(host);
    // The fireworks burst where the gift shows; the coins start from the box's mouth (40% down the gift).
    const box = host.querySelector('.ck-cel__gift').getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    host.style.cssText = `--x:${x}px;--y:${y}px;--mx:${x}px;--my:${box.top + box.height * 0.4}px`;
    target?.classList.add('ck-link--stamp'); // today's tick waits for the coins
    let timer = 0;
    let flying = false;
    let landedOnce = false;
    const stamp = () => {
      if (landedOnce) return;
      landedOnce = true;
      if (target) { target.classList.remove('ck-link--stamp'); target.classList.add('ck-link--stamped'); }
      onLand?.();
    };
    const close = () => {
      if (!host.isConnected) return;
      clearTimeout(timer);
      host.remove();
      stamp();
      document.removeEventListener('keydown', onKey);
      resolve();
    };
    const onKey = (event) => { if (event.key === 'Escape') skip(); };
    document.addEventListener('keydown', onKey);
    host.querySelector('.ck-cel__skip').addEventListener('click', () => skip());

    // The last burst: coins thrown out all round today's day, then the moment is over.
    const burst = (tx, ty) => {
      host.insertAdjacentHTML('beforeend', `<span class="ck-cel__ring" style="left:${tx}px;top:${ty}px"></span>${SPARKS.map((p) => `<span class="ck-cel__spark" style="left:${tx}px;top:${ty}px;--sx:${(Math.sin(p.a) * p.d).toFixed(2)};--sy:${(-Math.cos(p.a) * p.d).toFixed(2)};--k:${p.k}">${coin('coin--xs')}</span>`).join('')}`);
      host.querySelector('.ck-cel__spark').addEventListener('animationend', close, { once: true });
    };
    // Skip (or Escape): the moment goes at once, but today still gets its tick and the coins still burst round it
    // (owner, 17 Dec).
    const skip = () => {
      if (!host.isConnected) return;
      if (flying) return; // the coins are on their way: they finish it
      flying = true;
      clearTimeout(timer);
      host.classList.add('is-skipped');
      const dot = target?.querySelector('.ck-link__dot');
      if (!dot) { close(); return; }
      const seen = dot.getBoundingClientRect();
      if (seen.top < 0 || seen.bottom > innerHeight) dot.scrollIntoView({ block: 'center' });
      const to = dot.getBoundingClientRect();
      stamp();
      burst(to.left + to.width / 2, to.top + to.height / 2);
    };
    // The coins fly straight into today's day; the first one in gives it its tick, the last one sets off the burst.
    const fly = () => {
      if (flying || !host.isConnected) return;
      flying = true;
      clearTimeout(timer);
      host.classList.add('is-flying');
      const dot = target?.querySelector('.ck-link__dot');
      if (!dot) { timer = setTimeout(close, tokMs('loyalty-earn-hero-lift-out-ms')); return; }
      const seen = dot.getBoundingClientRect();
      if (seen.top < 0 || seen.bottom > innerHeight) dot.scrollIntoView({ block: 'center' }); // behind the dark, unseen
      const to = dot.getBoundingClientRect();
      const tx = to.left + to.width / 2;
      const ty = to.top + to.height / 2;
      const list = [...host.querySelectorAll('.ck-cel__coin')].sort((a, b) => a.style.getPropertyValue('--i') - b.style.getPropertyValue('--i'));
      const duration = tokMs('loyalty-earn-hero-cup-pop-dur-ms');
      const step = tokMs('loyalty-earn-hero-burst-stagger-base-ms');
      const easing = tok('loyalty-earn-hero-hot-float-curve');
      let landed = 0;
      list.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const from = new DOMMatrix(getComputedStyle(el).transform);
        const end = DOMMatrix.fromMatrix(from);
        end.a = end.d = (to.width / r.width) * from.a; // shrinks to the dot
        end.e = from.e + tx - (r.left + r.width / 2);
        end.f = from.f + ty - (r.top + r.height / 2);
        el.animate([{ transform: from.toString() }, { transform: end.toString() }], { duration, delay: i * step, easing, fill: 'forwards' })
          .finished.then(() => {
            el.remove();
            landed += 1;
            if (landed === 1) stamp();
            if (landed === list.length) burst(tx, ty);
          }, () => {});
      });
    };
    // All the coins out: a beat to see them, then they fly (a tap sends them at once).
    const coinsOut = host.querySelectorAll('.ck-cel__coin');
    const lastOut = coinsOut[0]; // the smallest, out last
    const out = (event) => {
      if (event.animationName !== 'ck-cel-coin') return;
      lastOut.removeEventListener('animationend', out);
      host.classList.add('is-done');
      host.addEventListener('click', (event) => { if (!event.target.closest('.ck-cel__skip')) fly(); });
      timer = setTimeout(fly, tokMs('loyalty-earn-hero-hot-land-ms'));
    };
    lastOut.addEventListener('animationend', out);
    host.querySelector('.ck-cel__skip').focus({ preventScroll: true });
  });
}
