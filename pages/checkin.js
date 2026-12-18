// Daily check-in (check-in brief, 16 Dec 2026): Earn's third tab. The streak (flame, chain of N days, the last one the
// big reward), the Check in button, then How it works / History in one tabbed card as on Trade to Earn. Read from
// checkinTask/getList through shared/checkin.js; the page works nothing out itself. Signed out: a short intro and "Log in to check in", no strip (the guest has no data).
import { load } from '../shared/app.js';
import { CHECKIN_ON } from '../shared/data-source.js';
import { appHeader, coin, earnTabs, mountTabs, showStatus } from '../shared/components.js';
import { celebrate, checkInAction, checkInParams, loadCheckIn, mountCheckIn, retryLine, streakChain, streakHead, streakMotive } from '../shared/checkin.js';
import { mountNav } from '../shared/nav.js';
import { initTracking, trackView } from '../shared/tracking.js';

// API: with the check-in switch off there is no tab: a direct link goes to Earn, with the same address parameters.
if (!CHECKIN_ON) {
  location.replace(`trading-task.html${location.search}`);
  await new Promise(() => {});
}
const { common, ui } = await load('checkin');
const app = document.getElementById('app');
initTracking('checkin', common);
const header = appHeader(ui, { tabs: earnTabs(ui, common, 'checkin') });
// The main card, a streak (owner, 17 Dec): first on the page (no banner), dark in both themes (data-mode="dark": every
// R3 token inside takes its dark value), the flame and the days in a row, the chain of N days with what each brings
// (the last one the big reward), the line that says what to do and what it brings next, then the button.
function progressCard(view, { busy = false, retry = false, grew = false } = {}) {
  const nudged = progressCard.shown; // the finger came in already: on a redraw it simply goes on
  progressCard.shown = true;
  return `
    <section class="card ck-card" data-tour="checkin" data-mode="dark" data-theme="dark">
      ${streakHead(ui, view, grew)}
      <div class="ck-chain-tray">
        <div class="ck-chain-box">
          ${streakChain(ui, view)}
          ${streakMotive(ui, view)}
        </div>
      </div>
      ${checkInAction(ui, view, busy, nudged)}
      ${retry ? retryLine(ui) : ''}
    </section>`;
}

// The rules in plain words. The coins' expiry and the T&C document come from getList (the task's config in CRM, Nemo
// 18 Dec 2026): days_after_claim + N days, or no_limit; no termsUrl hides the button.
// How it works and History share one card, switched by tabs, as on Trade to Earn (owner, 17 Dec): the same tabs, labels
// (tt.rules, tt.history) and tab event; How it works first, or History with ?tab=history.
let tab = new URLSearchParams(location.search).get('tab') === 'history' ? 'history' : 'rules';
function rulesBody(view) {
  const items = [
    ui.t('checkin.rule.once'),
    ui.t('checkin.rule.miss'),
    ui.t('checkin.rule.after', { n: ui.num(view.n) }),
    ui.t('checkin.rule.credit'),
    view.expiryDays ? ui.md('nb.rule.expiry', { days: ui.num(view.expiryDays) }) : '',
    view.noExpiry ? ui.t('checkin.rule.noExpiry') : '',
  ].filter(Boolean);
  const terms = view.termsUrl
    ? `<button class="text-btn" type="button" data-intent="terms" data-url="${ui.esc(view.termsUrl)}" data-track="loyalty_terms_open">${ui.t('tt.terms')}${ui.icon('right', 'icon--sm')}</button>`
    : '';
  return `<ul class="rules">${items.map((text) => `<li><span>${text}</span></li>`).join('')}</ul>${terms}`;
}

const withTab = (url) => `${url}${url.includes('?') ? '&' : '?'}tab=history`;
// Recent check-ins (D10): every streak, newest first, 10 rows, then the way to the whole coin history.
function historyBody(view) {
  const row = (h) => `
    <div class="list__row">
      <p class="t-label grow ck-hist__label">${ui.t('checkin.day', { day: ui.num(h.day) })}<span class="t-caption c-3 num">${ui.date(h.date)}</span></p>
      <p class="t-label num ck-hist__coins">+${ui.num(h.coins)}${coin('coin--xs')}</p>
    </div>`;
  if (!view.history.length) return `<div class="list-none"><span class="list-none__orb sunk sunk--inset">${ui.icon('calendar')}</span><p class="t-body c-2">${ui.t('checkin.history.empty')}</p></div>`;
  return `<div class="list list--compact">${view.history.map(row).join('')}</div>
    <a class="text-btn" href="${withTab(ui.href('point-balance.html'))}" data-track="loyalty_checkin_history_all">${ui.t('checkin.history.all')}${ui.icon('right', 'icon--sm')}</a>`;
}

function infoCard(view) {
  const tabButton = (id, key) =>
    `<button class="tab" type="button" role="tab" aria-selected="${tab === id}" data-action="tab" data-tab="${id}" data-track="loyalty_tab_click" data-track-tab="${id}">${ui.t(key)}</button>`;
  return `
    <section class="card">
      <div class="tabs-box">
        <div class="tabs" role="tablist"><i class="nav__sel"></i>${tabButton('rules', 'tt.rules')}${tabButton('history', 'tt.history')}</div>
      </div>
      ${tab === 'rules' ? rulesBody(view) : historyBody(view)}
    </section>`;
}

// Signed out (M10): only what the tab is about and the way in. No strip, no coins, no rules: the guest gets no data.
const guestIntro = () => `
  <section class="card ck-guest">
    <img class="ck-guest__art" src="../assets/images/home/coin-cup.webp" alt="">
    <div class="stack stack--tight">
      <h2 class="t-title-s">${ui.t('checkin.guest.title')}</h2>
      <p class="t-body c-2">${ui.t('checkin.guest.body')}</p>
    </div>
    <button class="btn btn--primary btn--lg btn--block" type="button" data-intent="login" data-track="loyalty_login_click" data-track-source="checkin">${ui.t('checkin.guest.cta')}</button>
  </section>`;

const skeleton = () => {
  const bar = (size) => `<span class="skeleton__bar skeleton__bar--${size}"></span>`;
  return `
    <div class="skeleton" role="status" aria-label="${ui.t('common.loading')}">
      <section class="card skeleton__card ck-card-skeleton">${bar('m')}<span class="ck-skeleton-grid">${'<span class="skeleton__bar"></span>'.repeat(6)}</span>${bar('full')}</section>
      <section class="card skeleton__card">${bar('m')}${bar('full')}${bar('l')}</section>
    </div>`;
};

const done = () => { mountTabs(app.querySelector('.earn-tabs')); };

// The bottom bar first: it must not wait for getList (the loading state still has it).
mountNav(ui, common, 'earn');

if (common.guest) {
  app.innerHTML = `${header}${guestIntro()}`;
  done();
} else if (!showStatus(ui, common, app, header, 'page', skeleton())) {
  app.innerHTML = header + skeleton();
  done();
  let view;
  try {
    view = await loadCheckIn();
  } catch {
    showStatus(ui, { ...common, view: 'error' }, app, header, 'page');
    done();
    view = undefined;
  }
  if (view === null) {
    // display 0 (M6): there is no tab. A direct link goes to Earn.
    location.replace(ui.href('trading-task.html'));
  } else if (view) {
    app.innerHTML = `${header}<div class="ck-slot"></div><div class="ck-info"></div>`;
    done();
    const slot = app.querySelector('.ck-slot');
    const info = app.querySelector('.ck-info');
    const drawInfo = () => { info.innerHTML = infoCard(draw.view); mountTabs(info.querySelector('.tabs-box')); };
    const draw = (next, opts) => {
      if (!next) { location.replace(ui.href('trading-task.html')); return; }
      draw.view = next;
      slot.innerHTML = progressCard(next, opts);
      drawInfo();
    };
    draw(view);
    // What the user found on opening the tab (TRACKING.md §I), once per page load.
    trackView('loyalty_checkin_view', checkInParams(view));
    info.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="tab"]');
      if (!button || button.dataset.tab === tab) return;
      tab = button.dataset.tab;
      drawInfo();
    });
    mountCheckIn(slot, {
      draw,
      // The full-screen moment; its coins fly into today's day on the chain. Until they land (or it is skipped) the flame
      // still shows the count from before and today has no tick; then the count pops up to the new one (owner, 17 Dec).
      onEarned: async (coins, before) => {
        const now = draw.view;
        const head = (view, grew) => { const t = document.createElement('template'); t.innerHTML = streakHead(ui, view, grew).trim(); return t.content.firstElementChild; };
        slot.querySelector('.ck-streak')?.replaceWith(head(before, false));
        await celebrate(ui, coins, slot.querySelector(`.ck-link[data-day="${now.todayDay}"]`), () => {
          if (draw.view === now) slot.querySelector('.ck-streak')?.replaceWith(head(now, true));
        });
      },
      onError: () => { showStatus(ui, { ...common, view: 'error' }, app, header, 'page'); done(); },
    });
  }
}
