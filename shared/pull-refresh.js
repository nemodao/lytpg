// Pull to refresh (the user, 1 Dec 2026), on Home, Earn and Coins: at the top of the page, pulling down brings a round
// loader down under the header; let go past PULL_AT and the page refreshes while the loader turns, as in the app.
// The page stays the one it is: the same page, tab, state and chosen account.
// API: in the app, refresh the data in place (revalidate every request of the page), do NOT reload the document: the
// sign-in token is kept in memory only (initWebview), so a reload loses it until the app sends it again, and a reload
// in the webview can land back on Loyalty's first page. Here (demo, no token) a reload of the same address does it.
const PULL_AT = 64; // px of pull that triggers the refresh
const PULL_MAX = 96; // the loader does not travel further
const RESIST = 0.5; // the loader moves half as far as the finger

export function mountPullRefresh(onRefresh = () => location.reload()) {
  const loader = document.createElement('div');
  loader.className = 'pull-refresh';
  loader.setAttribute('aria-hidden', 'true');
  loader.innerHTML = '<span class="pull-refresh__chip"><span class="spinner"></span></span>';
  document.body.append(loader);

  let startY = null;
  let pull = 0;
  let busy = false;
  const show = (distance) => {
    loader.style.setProperty('--pull', `${distance}px`);
    loader.style.setProperty('--pull-turn', `${(distance / PULL_AT) * 270}deg`);
    loader.classList.toggle('is-ready', distance >= PULL_AT);
  };
  const reset = () => { startY = null; pull = 0; loader.classList.remove('is-pulling'); show(0); };

  addEventListener('touchstart', (event) => {
    // Only from the very top, one finger, and not inside an open sheet.
    if (busy || window.scrollY > 0 || event.touches.length !== 1 || document.querySelector('[role="dialog"]')) return;
    startY = event.touches[0].clientY;
  }, { passive: true });
  addEventListener('touchmove', (event) => {
    if (startY === null) return;
    const dy = event.touches[0].clientY - startY;
    if (dy <= 0 && pull === 0) { startY = null; return; } // a scroll up: not a pull
    pull = Math.min(PULL_MAX, Math.max(0, dy * RESIST));
    loader.classList.add('is-pulling');
    show(pull);
  }, { passive: true });
  addEventListener('touchend', () => {
    if (startY === null) return;
    if (pull < PULL_AT) { reset(); return; }
    busy = true;
    loader.classList.remove('is-pulling');
    loader.classList.add('is-busy');
    show(PULL_AT);
    Promise.resolve(onRefresh()).finally(() => {
      busy = false;
      loader.classList.remove('is-busy');
      reset();
    });
  });
  addEventListener('touchcancel', () => { if (!busy) reset(); });
}
