// Pull to refresh on Home, Earn and Coins (spec §90): the HSB app's, the same loader and the same motion (the user,
// 2 Dec 2026). A port of the app's gesture host (hsb_app docs/redesign/tools/ptr.js with the Tech release, TOKENS §9.5;
// in the app pull_refresh.dart); the drawing and the page's position after the release are the app's loader itself
// (shared/pull-loader.js).
//   At the top of the page, a pull moves the whole page down on a rubber band (150 · (1 − e^(−d/150))); the logo comes
//   in from the top safe area into the gap and splits as it is pulled. Let go at 72 or more: the halves slam, the logo
//   turns while the page refreshes, then it leaves and the page springs back. Less: everything springs back.
// The page stays the one it is: the same page, tab, state and chosen account.
// API: in the app, onRefresh revalidates every request of the page in place and resolves when they are back; the logo
// keeps turning until then. Do NOT reload the document: the sign-in token is kept in memory only (initWebview), and a
// reload in the webview can land back on Loyalty's first page.
import { HsbPullLoader } from './pull-loader.js';
import { tokNum } from './tokens.js';

const BAND = tokNum('pull-gesture-band'); // the rubber band's reach (px)
const SLOP = tokNum('pull-gesture-slop'); // the finger moves this far before a pull starts
const RATIO = tokNum('pull-gesture-vertical-ratio'); // and this much more down than sideways
const ARM = HsbPullLoader.constants.armY; // let go at or past it: refresh
const band = (d) => BAND * (1 - Math.exp(-Math.max(0, d) / BAND));

// PREVIEW ONLY: the mock data does not change, so the refresh is a stand-in of the time a refresh takes (as the app's
// own review page does).
const PREVIEW_REFRESH_MS = 1200;
const previewRefresh = () => new Promise((done) => setTimeout(done, PREVIEW_REFRESH_MS));

export function mountPullRefresh(onRefresh = previewRefresh) {
  const page = document.getElementById('app');
  const gap = document.createElement('div');
  gap.className = 'pull-refresh';
  gap.setAttribute('aria-hidden', 'true');
  document.body.append(gap);

  let loader = null; let y = 0; let armed = false; let refreshing = false; let raf = 0; let last = 0;
  let finger = null; let dragging = false; let startX = 0; let startY = 0;
  const root = document.documentElement;
  const busy = () => refreshing || loader !== null;
  // Not while a sheet, a dialog or the tour is open, and only from the very top.
  const blocked = () => window.scrollY > 0 || document.querySelector('[role="dialog"], .tour, .scrim');

  function draw() {
    const moved = Math.abs(y) > 0.05; // y dips below 0 for a moment: the page bounces up past rest
    page.style.transform = moved ? `translateY(${y.toFixed(2)}px)` : '';
    gap.style.height = `${Math.max(0, y)}px`;
    document.body.classList.toggle('is-pulled', moved);
  }
  function clear() {
    loader?.destroy(); loader = null;
    y = 0; armed = false; refreshing = false;
    draw();
  }
  function step(now) {
    const dt = Math.min(32, last ? now - last : 16); last = now;
    loader.step(dt);
    if (!dragging) y = loader.offset();
    draw();
    loader.render();
    if (!dragging && loader.phase === 'idle') { clear(); raf = 0; return; }
    raf = requestAnimationFrame(step);
  }
  const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(step); } };

  function pull(distance) {
    y = band(distance);
    armed = y >= ARM;
    loader ??= HsbPullLoader.create(gap, { style: 'tech', surface: root.dataset.theme === 'dark' ? 'dark' : 'light', premium: root.hasAttribute('data-premium') });
    loader.pull(y);
    run();
  }
  function letGo() {
    dragging = false;
    if (!loader) return;
    loader.release(armed);
    if (armed) {
      refreshing = true;
      const current = loader;
      Promise.resolve().then(onRefresh).catch(() => {}).finally(() => current.done());
    }
    run();
  }

  // One gesture for touch (the webview) and the mouse (a review in a desktop browser).
  const start = (id, x, fingerY) => {
    if (busy() || blocked()) return;
    finger = id; startX = x; startY = fingerY; dragging = false;
  };
  // Returns true when the move belongs to the pull (the page must not scroll or bounce with it).
  const move = (id, x, fingerY) => {
    if (finger !== id) return false;
    const dy = fingerY - startY; const dx = x - startX;
    if (!dragging) {
      if (dy < SLOP || Math.abs(dy) < Math.abs(dx) * RATIO || window.scrollY > 0) {
        if (Math.abs(dx) > 10 || dy < -6) finger = null;
        return dy > 0 && Math.abs(dy) >= Math.abs(dx) && finger !== null; // down at the top: no native bounce either
      }
      dragging = true; startY = fingerY - SLOP;
    }
    pull(fingerY - startY);
    return true;
  };
  const end = (id) => { if (finger !== id) return; finger = null; if (dragging) letGo(); };

  addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1) { finger = null; return; }
    const t = event.touches[0]; start(t.identifier, t.clientX, t.clientY);
  }, { passive: true });
  addEventListener('touchmove', (event) => {
    const t = [...event.changedTouches].find((touch) => touch.identifier === finger);
    if (t && move(t.identifier, t.clientX, t.clientY) && event.cancelable) event.preventDefault();
  }, { passive: false });
  addEventListener('touchend', (event) => { [...event.changedTouches].forEach((t) => end(t.identifier)); });
  addEventListener('touchcancel', (event) => { [...event.changedTouches].forEach((t) => end(t.identifier)); });
  addEventListener('pointerdown', (event) => { if (event.pointerType === 'mouse' && event.button === 0) start('mouse', event.clientX, event.clientY); });
  addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse' && move('mouse', event.clientX, event.clientY)) event.preventDefault(); });
  addEventListener('pointerup', (event) => { if (event.pointerType === 'mouse') end('mouse'); });
  // The click that ends a mouse pull must not open what is under it.
  addEventListener('click', (event) => { if (y > 4) { event.stopPropagation(); event.preventDefault(); } }, true);
}
