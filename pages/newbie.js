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

// The campaign: when it runs, how many days are left (or that it ended), and coins to earn against coins earned.
function summaryCard() {
  const { program } = page;
  const left = daysLeft(program);
  const when = program.ended
    ? `<p class="nb-ended t-note num">${ui.icon('info', 'icon--sm')}<span>${ui.t('nb.ended', { date: dateText(lastDay(program)) })}</span></p>`
    : `<div class="nb-period"><p class="t-caption c-2 num grow">${ui.t('nb.period', { from: dateText(program.periodFrom), to: dateText(lastDay(program)) })}</p>${
      badge('yellow', left <= 0 ? ui.t('nb.lastDay') : left === 1 ? ui.t('nb.daysLeft.one') : ui.t('nb.daysLeft', { days: ui.num(left) }))}</div>`;
  const share = page.totalPoints > 0 ? Math.min(100, Math.round((page.earnedPoints / page.totalPoints) * 100)) : 0;
  return `
    <section class="card nb-summary">
      ${when}
      <div class="nb-figures">
        <div><p class="t-caption c-2">${ui.t('nb.total')}</p><p class="today__value num">${coin('coin--sm')}${ui.num(page.totalPoints)}</p></div>
        <div><p class="t-caption c-2">${ui.t('nb.earned')}</p><p class="today__value num">${coin('coin--sm')}${ui.num(page.earnedPoints)}</p></div>
      </div>
      <span class="nb-bar" role="presentation"><i style="width:${share}%"></i></span>
    </section>`;
}

// One task. The mark shows its step (a tick once done); the right side shows what the status asks for: a button to do
// it, or a tag. Not eligible and expired tasks are dimmed.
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
// Right side: the button, or the coins once received. Other statuses show a tag under the line.
const side = (task) => action(task) || (task.status === 'done' ? `<span class="nb-earned num">${ui.signed(task.points)}</span>` : '');
const TAG = {
  processing: () => badge('blue', ui.t('nb.status.processing')),
  clawed_back: () => badge('red', ui.t('nb.status.clawedBack')),
  not_eligible: () => badge('neutral', ui.t('nb.status.notEligible')),
  expired: () => badge('neutral', ui.t('nb.status.expired')),
};
function line(task) {
  if (task.status === 'processing') return ui.t('nb.processing.body');
  if (task.status === 'clawed_back') return ui.t('nb.clawedBack.body');
  if (task.status === 'done' && task.issuedAt && task.expiresAt) {
    return ui.t('nb.done.body', { date: `${dateText(task.issuedAt)}, ${timeText(task.issuedAt)}`, expiry: dateText(task.expiresAt) });
  }
  return ui.tHtml('nb.reward', { points: ui.num(task.points) });
}
const taskRow = (task, index) => {
  const dim = task.status === 'not_eligible' || task.status === 'expired';
  const done = task.status === 'done';
  return `
    <div class="list__row nb-task${dim ? ' nb-task--dim' : ''}${done ? ' nb-task--done' : ''}" data-event="${task.event}" data-status="${task.status}">
      <span class="nb-task__mark">${done ? ui.icon('check') : index + 1}</span>
      <span class="grow stack stack--tight">
        <span class="t-row">${ui.t(`nb.task.${task.event}`)}</span>
        <span class="t-caption c-2 num">${line(task)}</span>
        ${TAG[task.status] ? `<span class="nb-task__tag">${TAG[task.status]()}</span>` : ''}
      </span>
      <span class="nb-task__side">${side(task)}</span>
    </div>`;
};

function rulesCard() {
  const { program } = page;
  const rules = [ui.t('nb.rule.once'), program.expiryDays ? ui.md('nb.rule.expiry', { days: ui.num(program.expiryDays) }) : ''].filter(Boolean);
  // API: `program.termsUrl` null hides the button. The app opens the document in its own webview.
  const terms = program.termsUrl
    ? `<button class="text-btn" type="button" data-intent="terms" data-url="${ui.esc(program.termsUrl)}">${ui.t('tt.terms')}${ui.icon('right', 'icon--sm')}</button>`
    : '';
  return `
    <section class="card">
      <ul class="nb-rules t-note c-2">${rules.map((rule) => `<li>${rule}</li>`).join('')}</ul>
      ${terms}
    </section>`;
}

function render() {
  if (showStatus(ui, common, app, header, 'page', skeleton())) return;
  if (!page.newbieTask) { app.innerHTML = notAvailable(); return; }
  app.innerHTML = `
    ${header}
    ${summaryCard()}
    <section class="card">
      <h2 class="t-card">${ui.t('nb.tasks')}</h2>
      <div class="list">${page.tasks.map(taskRow).join('')}</div>
    </section>
    ${rulesCard()}`;
}

// Loading: the summary and three task rows as grey placeholders.
const skeleton = () => {
  const bar = (size) => `<span class="skeleton__bar skeleton__bar--${size}"></span>`;
  const row = `<div class="nb-skeleton-row"><span class="skeleton__dot"></span><div class="grow stack stack--tight">${bar('m')}${bar('l')}</div></div>`;
  return `
    <div class="skeleton" role="status" aria-label="${ui.t('common.loading')}">
      <section class="card skeleton__card">${bar('m')}${bar('full')}${bar('l')}</section>
      <section class="card skeleton__card">${bar('s')}${row}${row}${row}</section>
    </div>`;
};

render();
