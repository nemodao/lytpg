// Floating bottom navigation, shared by every page: [ Exit ]  [ Home | Earn | Points ].
// To add, remove or reorder tabs, edit TABS: one entry per tab (id, label copy key, page file, artwork).
// Artwork comes in these versions (assets/images/nav/<id>-<version>.png):
//   light — not selected, light mode (silver glass)
//   dark  — not selected, dark mode (dark glass)
//   on    — selected, both modes (lime glass)
//   hot   — optional; with `flash: true`, the unselected icon turns into this version every few seconds
// `hot: true` adds the floating "HOT" badge on the icon's top-right corner, to draw attention to that tab
// (only while the tab is not selected).
// The selected tab sits on a pill. A tap slides the pill to the tapped tab (the switch motion of Earn's and Coins' tabs,
// TOKENS 9.1), then the page changes. No glass lens (removed 2 Dec 2026, the user: only the pill moves).
// API: the Exit button and other buttons that leave these pages carry data-intent; the host app attaches the real
// deeplinks (table in spec.md §30 and HANDOFF.md). No handler is wired here.
import { earnFile } from './components.js';
import { tok, tokMs } from './tokens.js';
import { mountPullRefresh } from './pull-refresh.js';

const TABS = [
  { id: 'home', label: 'nav.home', file: 'dashboard.html' },
  { id: 'earn', label: 'nav.earn', file: 'trading-task.html', hot: true, flash: true, needsTask: true },
  { id: 'points', label: 'nav.points', file: 'point-balance.html' },
];
// "HOT" badge; it floats gently up and down (CSS animation, off when the device asks for reduced motion).
const hot = `<img class="nav__hot" src="../assets/images/nav/hot.png" alt="">`;
const art = (id, version, extraClass = '') => `<img class="nav__image ${extraClass}" src="../assets/images/nav/${id}-${version}.png" alt="">`;

// The selected artwork (no Premium gold version since 3 Dec 2026).
const selected = (id) => art(id, 'on');

// `active` is the id of the current page's tab. Tabs marked `needsTask` are left out when the programme runs no
// trading task (`program.tradingTask: false`, the `no-task-trading` state).
// Close's dark sheen (7.32): the glow at the centre fading out through loyalty-kit-close-sheen-falloff at
// -close-sheen-at, in -close-sheen-shape, over the bar's fill. Light: the glow is transparent.
function closeSheen() {
  const at = tok('loyalty-kit-close-sheen-at').split(/\s+/);
  const stops = tok('loyalty-kit-close-sheen-falloff').split(/\s+/)
    .map((share, i) => `color-mix(in srgb, var(--ui-nav-exit-glow) ${share}, transparent) ${at[i]}`);
  return `radial-gradient(${tok('loyalty-kit-close-sheen-shape')}, var(--ui-nav-exit-glow), ${stops.join(', ')}, transparent), linear-gradient(var(--ui-nav-surface) 0 0), var(--hsb-color-bg)`; // solid, no blur (19 Nov 2026)
}

export function mountNav(ui, common, active) {
  mountPullRefresh(); // pull to refresh on the three pages with the bottom bar (spec §90)
  // Earn stays while there are missions, even without a trading task; it opens on Missions or Trade to Earn (earnFile).
  const tabs = TABS.filter((item) => !(item.needsTask && common.program.tradingTask === false && !common.missions));
  const fileOf = (item) => (item.id === 'earn' ? earnFile(common) : item.file);
  // A tab's artwork, selected (`on`) or not.
  const artwork = (item, on) => `
      <span class="nav__art ${item.flash && !on ? 'nav__art--flash' : ''}">
        ${on ? selected(item.id) : art(item.id, 'light', 'nav__image--on-light') + art(item.id, 'dark', 'nav__image--on-dark') + (item.flash ? art(item.id, 'hot', 'nav__image--flash') : '')}
        ${item.hot && !on ? hot : ''}
      </span>`;
  const tab = (item) => `
    <a class="nav__tab" href="${ui.href(fileOf(item))}" ${item.id === active ? 'aria-current="page"' : ''} data-track="loyalty_nav_click" data-track-target="${item.id === 'points' ? 'coins' : item.id}">
      ${artwork(item, item.id === active)}
      <span>${ui.t(item.label)}</span>
    </a>`;
  const nav = document.createElement('nav');
  nav.className = 'nav';
  nav.setAttribute('aria-label', ui.t('nav.label'));
  nav.innerHTML = `
    <button class="nav__exit" type="button" aria-label="${ui.t('nav.exit')}" data-intent="exit" data-track="loyalty_nav_click" data-track-target="exit">${ui.icon('close')}</button>
    <div class="nav__box">
      <div class="nav__tabs"><i class="nav__sel"></i>${tabs.map(tab).join('')}</div>
    </div>`;
  document.body.appendChild(nav);
  document.body.classList.add('has-nav');
  nav.querySelector('.nav__exit').style.setProperty('--nav-exit-surface', closeSheen());

  // The pill sits under the selected tab. A tap on another tab marks it at once (pill, colour, artwork), the pill slides
  // there, and the page changes once it has arrived. API: where the bar stays mounted across routes, route at once and
  // let the pill slide (CSS transition on .nav__sel).
  const row = nav.querySelector('.nav__tabs');
  const pill = row.querySelector('.nav__sel');
  const items = [...row.querySelectorAll('.nav__tab')];
  const place = (item) => { pill.style.width = `${item.offsetWidth}px`; pill.style.transform = `translateX(${item.offsetLeft}px)`; };
  const mark = (index) => items.forEach((item, i) => {
    const on = i === index;
    if (item.hasAttribute('aria-current') === on) return;
    item.toggleAttribute('aria-current', on);
    if (on) item.setAttribute('aria-current', 'page');
    item.querySelector('.nav__art').outerHTML = artwork(tabs[i], on);
  });
  // Without the slide: on load, on resize, once the font is in, and back to this page from the browser's memory.
  const rest = () => {
    pill.style.transition = 'none';
    place(items.find((item) => item.hasAttribute('aria-current')) ?? items[0]);
    pill.getBoundingClientRect();
    pill.style.transition = '';
  };
  rest();
  addEventListener('resize', rest);
  document.fonts?.ready.then(rest);
  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    mark(tabs.findIndex((item) => item.id === active));
    rest();
  });
  let leaving = 0;
  row.addEventListener('click', (event) => {
    const item = event.target.closest('.nav__tab');
    if (!item || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (item.hasAttribute('aria-current') && !leaving) return; // already on this page
    mark(items.indexOf(item));
    place(item);
    clearTimeout(leaving);
    leaving = setTimeout(() => { location.href = item.href; }, tokMs('motion-switch-move-dur'));
  });

  // Bottom sheets open above the bar: while one is on screen, the page is lifted over the bar so the sheet's
  // backdrop covers it too.
  const app = document.getElementById('app');
  const sync = () => document.body.classList.toggle('sheet-open', Boolean(app.querySelector('.scrim')));
  new MutationObserver(sync).observe(app, { childList: true });
  sync();
}
