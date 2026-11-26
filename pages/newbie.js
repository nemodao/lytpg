// Newbie tasks (Newbie spec, Story 9): the campaign and up to three tasks (sign up, KYC, first deposit). The page reads
// what newbieTask/get (signed in) or guest/newbieTask/get (signed out) sends, through shared/data-source.js; it never
// works out a status itself. Opened on its own route for now: the entry point is not decided yet.
import { load } from '../shared/app.js';
import { appHeader, badge, coin, showStatus } from '../shared/components.js';

const { common, page, ui } = await load('newbie');
const app = document.getElementById('app');
const header = appHeader(ui, { title: ui.t('nb.title'), back: ui.href('dashboard.html') });

// Datetimes come in UTC ("Z") and show in the task's own time zone, `program.tzMinutes` (420 = GMT+7), not the
// device's: the same day for everyone.
const tz = page.program?.tzMinutes ?? 420;
const local = (iso) => new Date(Date.parse(iso) + tz * 60000); // read with getUTC*
const dayKey = (iso) => local(iso).toISOString().slice(0, 10);
const dateText = (iso) => {
  const day = local(iso);
  return ui.t('date.format', { day: day.getUTCDate(), month: ui.list('months')[day.getUTCMonth()], year: day.getUTCFullYear() });
};
const timeText = (iso) => local(iso).toISOString().slice(11, 16);
// `periodTo` is an open end: the campaign's last day is the day of periodTo minus one second.
const lastDay = (program) => new Date(Date.parse(program.periodTo) - 1000).toISOString();
// Calendar days in the task's time zone from the day of `now` (the server's time) to the last day: 0 on the last day.
const daysLeft = (program) => Math.round((Date.parse(dayKey(lastDay(program))) - Date.parse(dayKey(page.now))) / 86400000);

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

// The campaign: when it runs and how many days are left, or that it ended. A plain line above the tasks, no card.
function periodLine() {
  const { program } = page;
  if (program.ended) {
    return `<p class="nb-ended t-note num">${ui.icon('info', 'icon--sm')}<span>${ui.t('nb.ended', { date: dateText(lastDay(program)) })}</span></p>`;
  }
  const left = daysLeft(program);
  return `<div class="nb-period"><p class="t-caption c-2 num grow">${ui.t('nb.period', { from: dateText(program.periodFrom), to: dateText(lastDay(program)) })}</p>${
    badge('yellow', left <= 0 ? ui.t('nb.lastDay') : left === 1 ? ui.t('nb.daysLeft.one') : ui.t('nb.daysLeft', { days: ui.num(left) }))}</div>`;
}

// One task, in its own card. The mark shows its step (a tick once done); the right side shows what the status asks for: a button to do
// it, the coins once received, or a status tag. Not eligible and expired tasks are dimmed.
const ACTION = { kyc: ['kyc', 'nb.cta.kyc'], ftd: ['deposit', 'nb.cta.ftd'] };
function action(task) {
  if (task.status !== 'todo' || page.program.ended) return '';
  // Signed out: sign up on the sign-up task, log in on the others (the guest API sends every task as todo).
  if (common.guest) {
    const [intent, key] = task.event === 'signup' ? ['signup', 'nb.cta.signup'] : ['login', 'nb.cta.login'];
    return `<button class="btn btn--primary btn--sm" type="button" data-intent="${intent}">${ui.t(key)}</button>`;
  }
  // Signed in, sign-up is never todo (the account exists): no button for it.
  if (!ACTION[task.event]) return '';
  const [intent, key] = ACTION[task.event];
  return `<button class="btn btn--primary btn--sm" type="button" data-intent="${intent}">${ui.t(key)}</button>`;
}
// Coin amounts show the coin, never the word.
const coins = (text) => `<span class="nb-coins num">${coin('coin--xs')}${text}</span>`;
const TAG = {
  processing: () => badge('blue', ui.t('nb.status.processing')),
  clawed_back: () => badge('red', ui.t('nb.status.clawedBack')),
  not_eligible: () => badge('neutral', ui.t('nb.status.notEligible')),
  expired: () => badge('neutral', ui.t('nb.status.expired')),
};
// The finger (the tour's hand) taps the button of the next thing to do: the first task to do in order, never sign-up
// (signed out too, where KYC and first deposit show Log in). None once the campaign has ended.
const NUDGE_AFTER = 1; // seconds before the finger comes in
let nudged = false; // the finger comes in on the first render only; later renders keep it tapping
const nextTask = () => (page.program.ended ? null : page.tasks.find((task) => task.status === 'todo' && task.event !== 'signup' && action(task)));
const nudge = (button) => `
  <span class="join__cta nb-nudge above${nudged ? ' join__cta--nudged' : ''}" style="--nudge-after:${NUDGE_AFTER}s">
    ${button}<img class="join__finger" src="../assets/tour/finger.webp" alt="">
  </span>`;
// Right side: the button, the coins once received, or the status tag.
function side(task) {
  const button = action(task);
  if (button) return task === nextTask() ? nudge(button) : button;
  if (task.status === 'done') return `<span class="nb-earned">${coins(ui.signed(task.points))}</span>`;
  return TAG[task.status] ? TAG[task.status]() : '';
}
function line(task) {
  if (task.status === 'processing') return ui.t('nb.processing.body');
  if (task.status === 'clawed_back') return ui.t('nb.clawedBack.body');
  if (task.status === 'done' && task.issuedAt && task.expiresAt) {
    return ui.t('nb.done.body', { date: `${dateText(task.issuedAt)}, ${timeText(task.issuedAt)}`, expiry: dateText(task.expiresAt) });
  }
  return ui.tHtml('nb.reward', { points: coins(ui.num(task.points)) });
}
const taskRow = (task, index) => {
  const dim = task.status === 'not_eligible' || task.status === 'expired';
  const done = task.status === 'done';
  const next = task === nextTask();
  return `
    <section class="card nb-task${dim ? ' nb-task--dim' : ''}${done ? ' nb-task--done' : ''}${next ? ' nb-task--next' : ''}" data-event="${task.event}" data-status="${task.status}">
      <span class="nb-task__mark">${done ? ui.icon('check') : index + 1}</span>
      <span class="grow stack stack--tight">
        <span class="t-row">${ui.t(`nb.task.${task.event}`)}</span>
        <span class="t-caption c-2 num">${line(task)}</span>
      </span>
      <span class="nb-task__side">${side(task)}</span>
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
  if (showStatus(ui, common, app, header, 'page', skeleton())) return;
  if (!page.newbieTask) { app.innerHTML = notAvailable(); return; }
  app.innerHTML = `
    ${header}
    ${periodLine()}
    <div class="nb-tasks">${page.tasks.map(taskRow).join('')}</div>
    ${rulesCard()}
    ${termsOpen && page.program.termsUrl ? termsSheet() : ''}`;
  nudged = true;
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

// Loading: the dates line and three task cards as grey placeholders.
const skeleton = () => {
  const bar = (size) => `<span class="skeleton__bar skeleton__bar--${size}"></span>`;
  const row = `<div class="nb-skeleton-row"><span class="skeleton__dot"></span><div class="grow stack stack--tight">${bar('m')}${bar('l')}</div></div>`;
  return `
    <div class="skeleton" role="status" aria-label="${ui.t('common.loading')}">
      ${bar('l')}
      <div class="nb-tasks">
        <section class="card skeleton__card">${row}</section>
        <section class="card skeleton__card">${row}</section>
        <section class="card skeleton__card">${row}</section>
      </div>
    </div>`;
};

render();
