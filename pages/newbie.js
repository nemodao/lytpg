// Newbie tasks (Newbie spec, Story 9): the campaign and up to three tasks (sign up, KYC, first deposit). The page reads
// what newbieTask/get (signed in) or guest/newbieTask/get (signed out) sends, through shared/data-source.js; it never
// works out a status itself. Opened from Home's Missions shortcut or from Earn's Missions tab (27 Nov).
import { load } from '../shared/app.js';
import { appHeader, coin, earnTabs, mountTabs, showStatus } from '../shared/components.js';
import { mountNav } from '../shared/nav.js';
import { initTracking } from '../shared/tracking.js';

const { common, page, ui } = await load('newbie');
const app = document.getElementById('app');
initTracking('missions', common);
// Missions is Earn's second tab (27 Nov): no back button, Earn's tabs under the header, the bottom bar on Earn.
const header = `${appHeader(ui, { title: ui.t('nb.title') })}${earnTabs(ui, 'missions')}`;

// Datetimes come in UTC ("Z") and show in the task's own time zone, `program.tzMinutes` (420 = GMT+7), not the
// device's: the same day for everyone.
const tz = page.program?.tzMinutes ?? 420;
const local = (iso) => new Date(Date.parse(iso) + tz * 60000); // read with getUTC*
const dateText = (iso) => {
  const day = local(iso);
  return ui.t('date.format', { day: day.getUTCDate(), month: ui.list('months')[day.getUTCMonth()], year: day.getUTCFullYear() });
};
const timeText = (iso) => local(iso).toISOString().slice(11, 16);

// "Not available" (newbieTask false): the backend has nothing to show this user. The entry points are hidden then, so
// only a direct link lands here: say so and offer the way back.
const notAvailable = () => `
  ${header}
  <section class="card nb-off">
    <span class="nb-off__icon">${ui.icon('gift')}</span>
    <div class="stack stack--tight">
      <h2 class="t-title-s">${ui.t('nb.off.title')}</h2>
      <p class="t-body c-3">${ui.t('nb.off.body')}</p>
    </div>
    <a class="btn btn--primary btn--lg btn--block" href="${ui.href('dashboard.html')}">${ui.t('nb.off.cta')}</a>
  </section>`;

// The vault banner at the top (Animation's option A, approved 27 Nov): what the missions are worth, on the charcoal of
// Home's Earn card, with the vault on the right. All done: what was unlocked. Ended (not all done): that the missions are
// over. Signed out: the same as signed in.
function hero() {
  const amount = (value) => `<span class="nb-hero__amount">${ui.num(value)}</span>`;
  const allDone = page.tasks.length > 0 && page.tasks.every((task) => task.status === 'done');
  const [title, body] = allDone
    ? [ui.tHtml('nb.hero.done.title', { earned: amount(page.earnedPoints) }), ui.t('nb.hero.done.body')]
    : page.program.ended
      ? [ui.t('nb.hero.ended.title'), ui.t('nb.hero.ended.body')]
      : [ui.tHtml('nb.hero.title', { total: amount(page.totalPoints) }), ui.t('nb.hero.body')];
  return `
    <section class="nb-hero">
      <h2 class="nb-hero__title num">${title}</h2>
      <p class="nb-hero__body">${body}</p>
      <img class="nb-hero__art" src="../assets/images/newbie/vault.webp" alt="">
    </section>`;
}

// One task, in its own card: its picture, its name (and a line or two), and the reward box on the right. Not eligible and
// expired tasks are dimmed.
const ACTION = { kyc: ['kyc', 'nb.cta.kyc'], ftd: ['deposit', 'nb.cta.ftd'] };
function action(task) {
  if (task.status !== 'todo' || page.program.ended) return '';
  // Signed out: sign up on the sign-up task, log in on the others (the guest API sends every task as todo).
  if (common.guest) {
    const [intent, key] = task.event === 'signup' ? ['signup', 'nb.cta.signup'] : ['login', 'nb.cta.login'];
    return `<button class="btn btn--primary btn--sm" type="button" data-intent="${intent}" data-track="loyalty_${intent}_click" data-track-source="missions">${ui.t(key)}</button>`;
  }
  // Signed in, sign-up is never todo (the account exists): no button for it.
  if (!ACTION[task.event]) return '';
  const [intent, key] = ACTION[task.event];
  return `<button class="btn btn--primary btn--sm" type="button" data-intent="${intent}" data-track="loyalty_${intent}_click" data-track-source="missions">${ui.t(key)}</button>`;
}
// Coin amounts show the coin, never the word.
const coins = (text) => `<span class="nb-coins num">${coin('coin--xs')}${text}</span>`;
// The finger (the tour's hand) taps the button of the next thing to do: the first task to do in order, never sign-up
// (signed out too, where KYC and first deposit show Log in). None once the campaign has ended.
const NUDGE_AFTER = 1; // seconds before the finger comes in
let nudged = false; // the finger comes in on the first render only; later renders keep it tapping
const nextTask = () => (page.program.ended ? null : page.tasks.find((task) => task.status === 'todo' && task.event !== 'signup' && action(task)));
const nudge = (button) => `
  <span class="join__cta nb-nudge above${nudged ? ' join__cta--nudged' : ''}" style="--nudge-after:${NUDGE_AFTER}s">
    ${button}<img class="join__finger" src="../assets/tour/finger.webp" alt="">
  </span>`;
// The reward box, a card inside the card on the right: the coins on top, and under them what the status asks for: the
// button to do it, "Completed", or the status tag.
// Statuses read as a coloured line with an icon, not a tag: a long one ("Tidak memenuhi syarat") wraps cleanly in the box.
const STATUS_LINE = {
  done: ['check', 'green', 'nb.status.done'],
  processing: ['clock', 'brand', 'nb.status.processing'],
  clawed_back: ['alert', 'red', 'nb.status.clawedBack'],
  not_eligible: ['info', 'muted', 'nb.status.notEligible'],
  expired: ['clock', 'muted', 'nb.status.expired'],
};
const status = (task) => {
  const [icon, tone, key] = STATUS_LINE[task.status] || [];
  return key ? `<span class="nb-status nb-status--${tone}">${ui.icon(icon, 'icon--sm')}<span>${ui.t(key)}</span></span>` : '';
};
function reward(task) {
  const button = action(task);
  const below = button ? (task === nextTask() ? nudge(button) : button) : status(task);
  return `
    <span class="nb-reward">
      ${coins(ui.num(task.points))}
      ${below}
    </span>`;
}
// Under the task's name: when the coins came and until when they can be used (one line each), or what the status means.
// To do, not eligible and expired tasks have no line: the box says it all.
function lines(task) {
  if (task.status === 'processing') return [ui.t('nb.processing.body')];
  if (task.status === 'clawed_back') return [ui.t('nb.clawedBack.body')];
  if (task.status === 'done' && task.issuedAt && task.expiresAt) {
    return [ui.t('nb.done.received', { date: `${dateText(task.issuedAt)}, ${timeText(task.issuedAt)}` }), ui.t('nb.done.expiry', { expiry: dateText(task.expiresAt) })];
  }
  return [];
}
// The task's picture on the left: 3D art, one per event (assets/images/newbie/<event>.webp).
const art = (task) => `<img class="nb-task__art" src="../assets/images/newbie/${task.event}.webp" alt="">`;
const taskRow = (task) => {
  const dim = task.status === 'not_eligible' || task.status === 'expired';
  const next = task === nextTask();
  return `
    <section class="card nb-task${dim ? ' nb-task--dim' : ''}${next ? ' nb-task--next' : ''}" data-event="${task.event}" data-status="${task.status}">
      ${art(task)}
      <span class="grow stack stack--tight nb-task__text">
        <span class="t-row">${ui.t(`nb.task.${task.event}`)}</span>
        ${lines(task).map((text) => `<span class="t-caption c-2 num">${text}</span>`).join('')}
      </span>
      ${reward(task)}
    </section>`;
};

// Under the tasks: how long the coins last, and the Terms & Conditions. No card when there is neither.
function rulesCard() {
  const { program } = page;
  const expiry = program.expiryDays ? `<p class="t-note c-2">${ui.md('nb.rule.expiry', { days: ui.num(program.expiryDays) })}</p>` : '';
  // API: `program.termsUrl` null hides the button. The button opens the document in a bottom sheet, as on Earn.
  const terms = program.termsUrl
    ? `<button class="text-btn" type="button" data-action="open-terms" aria-haspopup="dialog">${ui.t('tt.terms')}${ui.icon('right', 'icon--sm')}</button>`
    : '';
  if (!expiry && !terms) return '';
  return `
    <section class="card">
      ${expiry}
      ${terms}
    </section>`;
}

// Terms & Conditions sheet, like Earn's but with no close button: a tap outside or a drag down closes it. The document
// (a PDF) sits in a frame. Check in the real app that its webview
// shows a PDF inside an iframe (Earn has the same note, spec §40).
let termsOpen = false;
const termsSheet = () => `
  <div class="scrim" data-action="close-sheet">
    <div class="sheet sheet--doc" role="dialog" aria-modal="true" aria-label="${ui.t('tt.terms')}">
      <span class="sheet__grab"></span>
      <div class="sheet__head">
        <h2 class="t-title-s grow">${ui.t('tt.terms')}</h2>
      </div>
      <div class="doc" data-theme="light" data-mode="light">
        <p class="doc__loading t-body c-3">${ui.t('tt.terms.loading')}</p>
        <iframe class="doc__frame" src="${ui.esc(page.program.termsUrl)}" title="${ui.t('tt.terms')}"></iframe>
      </div>
    </div>
  </div>`;

function render() {
  if (showStatus(ui, common, app, header, 'page', skeleton())) { mountTabs(app.querySelector('.earn-tabs')); return; }
  if (!page.newbieTask) { app.innerHTML = notAvailable(); mountTabs(app.querySelector('.earn-tabs')); return; }
  app.innerHTML = `
    ${header}
    ${hero()}
    <div class="nb-tasks">${page.tasks.map(taskRow).join('')}</div>
    ${rulesCard()}
    ${termsOpen && page.program.termsUrl ? termsSheet() : ''}`;
  nudged = true;
  mountTabs(app.querySelector('.earn-tabs'));
}

app.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  if (action === 'open-terms') termsOpen = true;
  else if (action === 'close-sheet') {
    if (event.target !== target) return; // taps inside the sheet do not close it
    termsOpen = false;
  } else return;
  render();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && termsOpen) { termsOpen = false; render(); }
});

// Loading: the banner and three task cards as grey placeholders.
const skeleton = () => {
  const bar = (size) => `<span class="skeleton__bar skeleton__bar--${size}"></span>`;
  const row = `<div class="nb-skeleton-row"><span class="skeleton__dot"></span><div class="grow stack stack--tight">${bar('m')}${bar('l')}</div></div>`;
  return `
    <div class="skeleton" role="status" aria-label="${ui.t('common.loading')}">
      <section class="card skeleton__card nb-hero-skeleton">${bar('l')}${bar('m')}</section>
      <div class="nb-tasks">
        <section class="card skeleton__card">${row}</section>
        <section class="card skeleton__card">${row}</section>
        <section class="card skeleton__card">${row}</section>
      </div>
    </div>`;
};

render();
mountNav(ui, common, 'earn');
