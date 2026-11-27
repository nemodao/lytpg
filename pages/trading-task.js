// Trading Task (spec §4, §15): header, today's progress, account + rates + trade button, then rules and history as tabs.
import { load } from '../shared/app.js';
import { mountNav } from '../shared/nav.js';
import { createActivityFeed } from '../shared/activity-feed.js';
import { createDateFilter } from '../shared/date-filter.js';
import { initTracking, trackView } from '../shared/tracking.js';
import { TIERS, chosenAccountId, rememberAccount, sameGroup } from '../shared/tiers.js';
import { appHeader, badge, coin, earnTabs, joinPanel, mountTabs, notice, rateRangeLine, rulesList, showStatus, waitChip, watchAccountTags } from '../shared/components.js';
import { tokMs, tokNum } from '../shared/tokens.js';

const { common, page, ui } = await load('trading-task');
const { program, accounts } = common;
const { today, history } = page;

initTracking('earn', common);

const ended = program.ended;
const app = document.getElementById('app');

// Decorative sky behind the top of the page: a halo and rays of light spreading out from the cup (CSS only).
// Earn's tabs (Trade to Earn, Missions) between the header and the hero, on its sky, while the user has missions (27 Nov).
const tabs = common.missions ? earnTabs(ui, 'trade') : '';
const heroBg = '<div class="hero-bg" data-theme="dark" data-mode="dark" aria-hidden="true"><div class="hero-rays"></div></div>';

// Rewards close behind the cup, in an arc that frames it: name, x and y of its centre from the cup's centre (px), width
// (px), tilt (deg), and how far it dims (opacity at rest; the whitest ones dim further). Listed back to front, so the
// nearer ones cover the ones behind. On the first draw they burst out from behind the cup, the nearest first, while the
// cup pops up with a flash of light and the HOT badge; then they dim so only the cup and the badge stay bright. Later
// draws (an account switch, a sheet) show them settled.
const GIFTS = [
  ['starbucks', -116, 10, 50, -8], ['ewallet', 104, 18, 56, 8],
  ['switch', -92, -22, 62, -12, 0.25], ['marshall', 92, -20, 52, 10],
  ['ps5', -52, -18, 34, -4, 0.22], ['watch', 52, -12, 26, 6],
  ['almaz', -72, 36, 70, 0, 0.22], ['airpods', 60, 46, 34, 8],
];
let heroPlayed = false;
const giftField = () => `<div class="hero-gifts" aria-hidden="true">${GIFTS.map(([name, x, y, w, tilt, rest]) =>
  `<img class="hero-gift" src="../assets/images/earn/gifts/${name}.webp" alt="" style="--x:${x}px;--y:${y}px;--w:${w}px;--tilt:${tilt}deg;--delay:${Math.round(60 + Math.hypot(x, y) * 1.2)}ms${rest ? `;--gift-rest:${rest}` : ''}">`).join('')}</div>`;

// The only piece of state that changes without a reload: which account is selected.
// It opens on the account chosen for the session (spec §55, shared/tiers.js): the one picked earlier, else the eligible
// account on the highest tier. API: `selectedAccountId` is the account the app currently trades with (the tie-break,
// and the account shown when none is on a tier); picking another one here does not change the app's account.
// PREVIEW ONLY: `previewAccountId` lets a state show one account in particular.
let selectedId = chosenAccountId(common.accounts, page.selectedAccountId, page.previewAccountId);
let sheetOpen = false;
let termsOpen = false; // Terms & Conditions sheet
let upgradeOpen = false; // tier sheet (spec §51)
let nudged = false; // the join button's nudge plays on the first render only
// Rules and history share one card, switched by tabs; rules show first (spec §15).

// History filter (spec §15): last 7 days by default, last 30 days, or a custom range picked on a calendar.
const historyFilter = createDateFilter(ui, common.now, 'history');
if (new URLSearchParams(location.search).get('cal') === '1') historyFilter.openCalendar(); // preview aid

let tab = new URLSearchParams(location.search).get('tab') === 'history' ? 'history' : 'rules';

const account = (id) => accounts.find((item) => item.id === id) || accounts[0];
// One account in the field and in the sheet: number and tier on the left, eligible on the right, on one line as handoff
// 10. Number, tier and eligible tag shrink by one ratio to the floor (fit.js, TOKENS §3.4); past that the number takes line 1
//     and the tags line 2.
const accountLines = (item) => `<span class="grow account-lines"><span class="account-name"><span class="num">${ui.esc(item.id)}</span>${tierBadge(item)}</span>${eligibleBadge(item)}</span>`;
// An eligible account that has never been funded reads "Not active" instead of "Eligible" (spec §87).
const eligibleBadge = (item) => {
  if (inactive(item)) return badge('yellow', ui.t('badge.inactive'));
  return item.eligible ? badge('green', ui.t('badge.eligible')) : badge('neutral', ui.t('badge.notEligible'));
};
// An eligible account that has never been funded (API `activateTime` = 0, a newly opened account): nothing to trade
// with yet, so one card with Deposit into it takes the place of the upgrade row and the trade button (spec §87). Only
// reachable once the user has made a first deposit into another account: before that, Earn shows "How to start" and no
// account card.
const inactive = (item) => item.eligible && item.active === false;

// Account tiers (spec §51): TIERS and sameGroup live in shared/tiers.js (the user's tier is also sent with events).
// The four tiers in order, each with its rates from the API (null when the programme has none for it).
const tiers = TIERS.map((tier) => ({ ...tier, rates: (common.tiers ?? []).find((item) => sameGroup(item.group, tier.group))?.rates ?? null }));
const tierAt = (item) => tiers.findIndex((tier) => sameGroup(item.group, tier.group));
const tierName = (tier) => ui.t(`tier.${tier.key}`);
// The tier the way up points to (spec §76): the highest tier above the account's that its lifetime deposit already
// reaches (its group has not been changed yet), else the next one. Null on the top tier. Events keep the next tier.
const targetTier = (item, at) => {
  const above = tiers.slice(at + 1);
  return above.filter((tier) => item.lifetimeDeposit != null && item.lifetimeDeposit >= tier.minDeposit).pop() ?? above[0] ?? null;
};
// Right after the account number, for eligible accounts only.
const tierBadge = (item) => (item.eligible && tierAt(item) >= 0
  ? `<span class="badge tier tier--${tiers[tierAt(item)].key}">${tierName(tiers[tierAt(item)])}</span>`
  : '');
const maxRate = (rates) => Math.max(0, ...rates.map((rate) => rate.ptsPerLot));
// Whole dollars: amounts still to deposit round up (the Deposit button's amount does too), what was deposited rounds
// down, so "$999 of $1,000" never reads as reached.
const usd = (amount, round = Math.ceil) => ui.t('money.usd', { amount: ui.num(round(amount)) });

// The hero always keeps the sky and the cup; the Today card under the cup changes with the page state (spec §23).
// Ended: the programme is over. The page shows only this message under the cup: no figures, no account, no rules or
// history, nothing to tap (spec §47). No HOT badge.
const endedCard = () => `
  <section class="card hero-card hero-message">
    <span class="hero-card__sky" data-theme="dark" data-mode="dark" aria-hidden="true"></span>
    <span class="hero-message__icon">${ui.icon('info')}</span>
    <div class="stack stack--tight">
      <h2 class="t-card">${ui.t('tt.ended.title')}</h2>
    </div>
  </section>`;

// Recent activity card (spec §50), the same as on Home and linked to it: one list and one place in the loop per session.
const feed = createActivityFeed(ui, common, common.activity);

// Not yet allowed to take part (KYC or first deposit missing): "How to start" in place of today's progress (spec §39).
const joinCard = () => `
  <section class="card hero-card">
    <span class="hero-card__sky" data-theme="dark" data-mode="dark" aria-hidden="true"></span>
    ${joinPanel(ui, common, { flat: true, nudged })}
  </section>`;

function progressCard() {
  if (program.joinRequirement) return joinCard();
  const hasTrades = today.lots > 0;
  // Same Today panel as the Dashboard's task card, laid flat on the blend card (spec §15).
  const foot = (icon, text) => `<div class="today__foot today__foot--icon num">${ui.icon(icon, 'icon--sm')}<span>${text}</span></div>`;
  // API: `today.status` decides the line. Lots are the positions closed today (spec §79); their coins arrive up to 15
  // minutes later, so right after a trade the card can read some lots and 0 coins while the status is "earning".
  let footer;
  if (today.capped) { footer = foot('trophy', ui.t('task.capped')); trackView('loyalty_daily_cap_view'); }
  else if (today.status === 'earning') footer = foot('clock', ui.t('tt.status.earning'));
  // `pending` (delayed programmes): coins that are not credited yet are never shown, so no line at all (spec §41).
  // Checked before "no trade yet" (spec §47).
  else if (today.status === 'pending') footer = '';
  else if (!hasTrades) footer = foot('chart', ui.t('tt.empty.body'));
  else if (today.status === 'credited') footer = foot('check', ui.t('tt.status.credited'));
  else footer = '';
  return `
    <section class="card hero-card">
      <span class="hero-card__sky" data-theme="dark" data-mode="dark" aria-hidden="true"></span>
      <div class="today today--flat">
        <div class="today__label">
          <h2 class="t-card grow">${ui.t('task.todayLabel')}</h2>
          <p class="t-caption c-2 num">${ui.t('task.updateEvery', { minutes: program.creditWithinMinutes })}</p>
        </div>
        <div class="today__stats">
          <div><p class="t-caption c-2">${ui.t('task.traded')}</p><p class="today__value num">${ui.lots(today.lots)}<small>${ui.lotUnit(today.lots)}</small></p></div>
          <div><p class="t-caption c-2">${ui.t('task.earned')}</p><p class="today__value num">${coin('coin--sm')}${ui.num(today.points)}</p></div>
        </div>
        ${footer}
      </div>
    </section>`;
}

// Earning rates belong to a trading account (spec §42): the table shows the rates of the selected account.
// API: `accounts[].rates[]` = { type, value, ptsPerLot }, highest rate first, the catch-all row last, no zero rows.
//   type "symbol_group": value is one of RATE_GROUPS (label from copy key rate.<value>)
//   type "symbol": value is a symbol such as XAUUSD, shown as is
//   type "any": everything else; value is "other" or null, shown as "Others"
const RATE_GROUPS = ['forex', 'metal', 'energy', 'index', 'stocks', 'other'];
const rateLabel = (rate) => {
  if (rate.type === 'any' || rate.value == null) return ui.t('rate.other');
  if (rate.type === 'symbol_group' && RATE_GROUPS.includes(rate.value)) return ui.t(`rate.${rate.value}`);
  return ui.esc(rate.value); // a symbol, or a group this version does not know yet
};
const rateRow = (rate) => `
  <div class="list__row">
    <span class="grow t-label">${rateLabel(rate)}</span>
    <span class="rate num c-2">${ui.tHtml('rate.value', { pts: ui.num(rate.ptsPerLot), coin: coin('coin--xs') })}</span>
  </div>`;

const ratesList = (item) => `<div class="list">${item.rates.map(rateRow).join('')}</div>`;

function accountsCard() {
  const rates = (item) => `
      <div class="stack stack--tight"><h3 class="t-label num">${ui.t('tt.rates', { account: item.id })}</h3><p class="t-note c-2">${ui.t('tt.rates.intro')}</p></div>
      <div class="rates-frame sunk sunk--inset">${ratesList(item)}</div>
      <p class="t-caption c-2">${ui.t('tt.rates.note')}</p>`;
  // Users who still need KYC or a first deposit have no trading account, and so no rates table: the Today card
  // carries their rate range and their button (spec §39, §42).
  if (program.joinRequirement) return '';
  // Allowed to trade but no live account (only demo accounts, or the live one was removed): nothing to pick and no
  // rates table; a message, the programme's rate range and a button back to the app to open an account (spec §42).
  // API: `accounts` is empty and `selectedAccountId` is missing in this case.
  if (!accounts.length) {
    return `
    <section class="card">
      <div class="stack stack--tight">
        <h2 class="t-card">${ui.t('tt.accounts.label')}</h2>
        <p class="t-note c-2">${ui.t('tt.noAccount.body')}</p>
      </div>
      ${rateRangeLine(ui, common)}
      <p class="t-caption c-2">${ui.t('join.ratesByAccount')}</p>
      ${ended ? '' : `<button class="btn btn--primary btn--lg btn--block" type="button" data-intent="open-account" data-track="loyalty_open_account_click">${ui.t('tt.noAccount.cta')}</button>`}
    </section>`;
  }
  const selected = account(selectedId);
  const single = accounts.length === 1;
  const eligibleCount = accounts.filter((item) => item.eligible).length;

  const selector = single
    ? `<div class="select select--static sunk sunk--inset">${accountLines(selected)}</div>`
    : `<button class="select sunk sunk--inset" type="button" data-action="open-sheet" aria-haspopup="dialog">${accountLines(selected)}<span class="select__chevron">${ui.icon('down')}</span></button>`;
  return `
    <section class="card" data-account-card>
      <div class="stack stack--tight">
        <h2 class="t-card">${ui.t('tt.accounts.label')}</h2>
        ${single ? '' : `<p class="t-note c-2 num">${ui.t('tt.accounts.summary', { eligible: eligibleCount, total: accounts.length })}</p>`}
      </div>
      ${selector}
      ${inactive(selected) ? inactiveCard(selected) : selected.eligible ? upgradeRow(selected) : ''}
      ${selected.eligible
        ? rates(selected)
        : notice(ui, { icon: 'alert', tone: 'warning', text: ui.t('tt.accounts.ineligible') })}
      ${inactive(selected) ? '' : tradeButton()}
    </section>`;
}

// Inactive account (spec §87), under the account field: the upgrade row's tint holding art, two lines and Deposit into
// that account (API: the app's Deposit screen for that account, `data-account`, like the tier sheet's button). Once the
// programme has ended there is nothing to earn: the card is not shown, like the trade button.
function inactiveCard(item) {
  if (ended) return '';
  return `
    <div class="inactive-card">
      <div class="inactive-card__head">
        <img class="upgrade-row__art" src="../assets/images/earn/money-bag.webp" alt="">
        <span class="grow stack stack--tight"><span class="t-row">${ui.t('tt.inactive.title')}</span><span class="t-caption c-2">${ui.t('tt.inactive.body')}</span></span>
      </div>
      <button class="btn btn--primary btn--lg btn--block" type="button" data-intent="deposit" data-account="${ui.esc(item.id)}" data-track="loyalty_deposit_click" data-track-source="inactive">${ui.t('tt.inactive.cta', { account: ui.esc(item.id) })}</button>
    </div>`;
}

// Under the account field: the way to a higher tier, or, on the top tier, a quiet look at it (no border, muted, since
// there is nothing left to upgrade). Opens the tier sheet.
function upgradeRow(item) {
  const at = tierAt(item);
  if (at < 0 || ended) return '';
  const next = tiers[at + 1];
  const target = targetTier(item, at);
  const title = next ? ui.t('upgrade.row.title') : ui.t('upgrade.row.topTitle', { tier: tierName(tiers[at]) });
  const body = !next ? ui.t('upgrade.row.topBody')
    : target.rates ? ui.t('upgrade.row.body', { tier: tierName(target), max: ui.num(maxRate(target.rates)) })
      : ui.t('upgrade.row.bodyNoRate', { tier: tierName(target) });
  // Seen: once per page load for each tier shown (the row changes with the selected account); the denominator of
  // loyalty_upgrade_open.
  trackView('loyalty_upgrade_row_view', { tier: tiers[at].key, next_tier: next ? next.key : 'none' }, tiers[at].key);
  return `
    <button class="upgrade-row${next ? '' : ' upgrade-row--top sunk sunk--inset'}" type="button" data-action="open-upgrade" aria-haspopup="dialog" data-track="loyalty_upgrade_open" data-track-tier="${tiers[at].key}" data-track-next_tier="${next ? next.key : 'none'}">
      <img class="upgrade-row__art" src="../assets/images/earn/${next ? 'money-bag' : 'crown'}.webp" alt="">
      <span class="grow stack stack--tight"><span class="t-row">${title}</span><span class="t-caption c-2 num">${body}</span></span>
      ${ui.icon('right', 'icon--sm')}
    </button>`;
}

// Coins per lot on every tier the programme has rates for (spec §51), with `nowKey`'s column highlighted ("Now").
// Rows: every row any tier lists, in the order of the top tier. A tier without that row: its catch-all row for a group
// row; "—" for a symbol row (e.g. XAUUSD), because the page cannot tell which group a symbol falls in. Too wide for the
// screen: the first column stays, the tiers scroll (render() brings the "Now" column to the middle).
function tierTable(nowKey = null) {
  const shown = tiers.filter((tier) => tier.rates);
  const key = (rate) => `${rate.type}:${rate.value}`;
  const rows = [];
  [...shown].reverse().forEach((tier) => tier.rates.forEach((rate) => { if (!rows.some((row) => key(row) === key(rate))) rows.push(rate); }));
  rows.sort((x, y) => Number(x.type === 'any') - Number(y.type === 'any')); // catch-all row last
  const valueIn = (rates, row) => {
    const same = rates.find((rate) => key(rate) === key(row));
    if (same) return same.ptsPerLot;
    return row.type === 'symbol' ? null : rates.find((rate) => rate.type === 'any')?.ptsPerLot ?? null;
  };
  const isNow = (tier) => nowKey && tier.key === nowKey;
  const cell = (tier, row) => {
    const value = valueIn(tier.rates, row);
    return `<td class="num${isNow(tier) ? ' is-now' : ''}">${value == null ? '—' : ui.num(value)}</td>`;
  };
  return `
    <div class="tier-table" data-tier-table>
      <table>
        <thead><tr><th scope="col"><span class="sr-only">${ui.t('upgrade.table.group')}</span></th>${shown.map((tier) => `<th scope="col"${isNow(tier) ? ' class="is-now"' : ''}>${isNow(tier) ? `<span class="tier-table__now">${ui.t('upgrade.table.now')}</span>` : ''}${tierName(tier)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((row) => `<tr><th scope="row">${rateLabel(row)}</th>${shown.map((tier) => cell(tier, row)).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <p class="t-caption c-2">${ui.t('upgrade.table.unit')}</p>`;
}

// Tier sheet (spec §51) for the selected account: its tier among the four, then either the way up (lifetime deposit
// against the threshold of the target tier, §76: the highest one already reached, else the next; rates; Deposit now)
// or, on the top tier, its rates and the trade button.
function upgradeSheet() {
  const item = account(selectedId);
  const at = tierAt(item);
  const next = tiers[at + 1];
  const target = next ? targetTier(item, at) : null;
  const ladder = tiers.map((tier, index) => {
    const state = index < at ? 'done' : index === at ? 'current' : 'later';
    return `<li class="ladder__step ladder__step--${state}"${state === 'current' ? ' aria-current="step"' : ''}><span class="ladder__dot">${state === 'current' ? ui.icon('check', 'icon--sm') : ''}</span><span class="ladder__name">${tierName(tier)}</span></li>`;
  }).join('');
  const table = tierTable(tiers[at].key);
  let body;
  if (next) {
    const deposited = item.lifetimeDeposit;
    // API: Deposit opens the app's Deposit screen for this account with the amount still needed already filled in
    // (data-account, data-amount: whole USD, rounded up; none once the deposit is reached or unknown). The names of
    // these parameters on the app side are to be agreed with the app team.
    const missing = deposited == null ? 0 : Math.max(0, Math.ceil(target.minDeposit - deposited));
    const progress = deposited == null ? '' : `
      <div class="upgrade-progress sunk sunk--inset">
        <p class="t-caption c-2 num">${ui.t('upgrade.progress', { deposited: usd(deposited, Math.floor), target: usd(target.minDeposit) })}</p>
        <span class="upgrade-progress__bar"><i style="width:${Math.min(100, Math.round((deposited / target.minDeposit) * 100))}%"></i></span>
        <p class="t-note num">${deposited < target.minDeposit
          ? ui.md('upgrade.need', { amount: usd(target.minDeposit - deposited), tier: tierName(target) })
          : ui.md('upgrade.reached', { tier: tierName(target) })}</p>
      </div>`;
    body = `
      ${progress}
      ${table}
      <p class="t-caption c-2">${ui.t('upgrade.note')}</p>
      <div class="sheet__sticky"><button class="btn btn--primary btn--lg btn--block" type="button" data-intent="deposit" data-account="${ui.esc(item.id)}"${missing > 0 ? ` data-amount="${missing}"` : ''} data-track="loyalty_deposit_click" data-track-source="upgrade" data-track-tier="${tiers[at].key}" data-track-next_tier="${next.key}">${ui.t('upgrade.deposit')}</button></div>`;
  } else {
    body = `
      <p class="t-note c-2 num">${ui.md('upgrade.topBody', { max: ui.num(maxRate(item.rates)) })}</p>
      ${table}
      <p class="t-caption c-2">${ui.t('upgrade.note')}</p>
      <div class="sheet__sticky">${tradeButton('upgrade', tiers[at].key)}</div>`;
  }
  return `
    <div class="scrim" data-action="close-sheet">
      <div class="sheet sheet--upgrade" role="dialog" aria-modal="true" aria-label="${next ? ui.t('upgrade.sheet.title') : ui.t('upgrade.sheet.topTitle')}">
        <div class="sheet__top">
          <span class="sheet__grab"></span>
          <div class="sheet__head">
            <h2 class="t-title-s grow">${next ? ui.t('upgrade.sheet.title') : ui.t('upgrade.sheet.topTitle')}</h2>
            <button class="header-action" type="button" data-action="close-upgrade" aria-label="${ui.t('common.close')}">${ui.icon('close')}</button>
          </div>
        </div>
        <p class="t-label num">${ui.t('upgrade.account', { account: item.id })}</p>
        <ol class="ladder">${ladder}</ol>
        ${body}
      </div>
    </div>`;
}

// `source`: 'upgrade' when the button sits in the tier sheet, with the account's `tier` (sent with loyalty_trade_click,
// like Deposit now there; on Platinum next_tier is 'none').
function tradeButton(source, tier) {
  if (ended) return '';
  const selected = account(selectedId);
  if (!selected.eligible) {
    return `<button class="btn btn--primary btn--lg btn--block" type="button" data-action="open-sheet">${ui.t('tt.trade.switch')}</button>`;
  }
  // Capped: plain wording, nothing about earning points (spec §4 states).
  const label = today.capped ? ui.t('task.trade') : ui.t('tt.trade.account', { account: ui.esc(selected.id) });
  return `<button class="btn btn--primary btn--lg btn--block" type="button" data-intent="trade-account" data-account="${ui.esc(selected.id)}" data-track="loyalty_trade_click" data-track-capped="${today.capped}"${source ? ` data-track-source="${source}" data-track-tier="${tier}" data-track-next_tier="none"` : ''}>${label}</button>`;
}


function historyList() {
  // API: `tradingTask/getHistory` days, newest first; today is one of them once it has coins arriving.
  // A day shows here only once coins have arrived for it: days still `pending` are left out (spec §41).
  const days = history.filter((day) => day.status !== 'pending');
  const statusBadge = { credited: badge('green', ui.t('badge.credited')), earning: badge('blue', ui.t('badge.earning')) };
  // One row per day, no per-deal breakdown. Lots and points sit in fixed columns so they line up down the list (spec §15).
  const row = (day) => `
    <div class="list__row">
      <div class="grow stack stack--tight">
        <div class="day__head">
          <p class="t-label num grow">${ui.isToday(day.date) ? ui.t('tt.history.today') : ui.dateYear(day.date)}</p>
          ${statusBadge[day.status]}
        </div>
        <div class="day__figures t-caption c-2 num">
          <span>${ui.lots(day.lots)} ${ui.lotUnit(day.lots)}</span>
          <span class="day__points">${coin('coin--xs')}${ui.num(day.points)}${day.capped ? `<span class="day__capped">${ui.t('badge.capped')}</span>` : ''}</span>
        </div>
      </div>
    </div>`;
  const shown = days.filter((day) => historyFilter.includes(day.date));
  return `
    ${historyFilter.chips()}
    ${shown.length
      ? `<div class="list">${shown.map(row).join('')}</div>`
      : `<div class="list-none"><span class="list-none__orb sunk sunk--inset">${ui.icon('calendar')}</span><p class="t-body c-2">${ui.t('tt.history.none')}</p></div>`}`;
}

function infoCard() {
  const tabButton = (id, key) =>
    `<button class="tab" type="button" role="tab" aria-selected="${tab === id}" data-action="tab" data-tab="${id}" data-track="loyalty_tab_click" data-track-tab="${id}">${ui.t(key)}</button>`;
  // Guests have no history (spec §53): the rules only, under a plain title.
  if (common.guest) {
    return `
    <section class="card">
      <h2 class="t-card">${ui.t('tt.rules')}</h2>
      ${rulesList(ui, common)}${termsButton()}
    </section>`;
  }
  return `
    <section class="card">
      <div class="tabs-box">
        <div class="tabs" role="tablist"><i class="nav__sel"></i>${tabButton('rules', 'tt.rules')}${tabButton('history', 'tt.history')}</div>
      </div>
      ${tab === 'rules' ? rulesList(ui, common) + termsButton() : historyList()}
    </section>`;
}

// Terms & Conditions (spec §40): a text button after the rules opens the document in a bottom sheet.
// API: `program.termsUrl` (new field) is the document's address, served by the backend; null or missing hides the
// button. The document is a PDF (decided, spec §40). Check it in the real app: an in-app webview may not display a PDF
// inside an iframe (Android shows nothing). If so, draw it with a PDF viewer library inside `.doc`, or have the app
// open the PDF in its own viewer when the button is tapped.
const termsButton = () =>
  program.termsUrl
    ? `<button class="text-btn" type="button" data-action="open-terms" aria-haspopup="dialog" data-track="loyalty_terms_open">${ui.t('tt.terms')}${ui.icon('right', 'icon--sm')}</button>`
    : '';

function termsSheet() {
  return `
    <div class="scrim" data-action="close-sheet">
      <div class="sheet sheet--doc" role="dialog" aria-modal="true" aria-label="${ui.t('tt.terms')}">
        <span class="sheet__grab"></span>
        <div class="sheet__head">
          <h2 class="t-title-s grow">${ui.t('tt.terms')}</h2>
          <button class="header-action" type="button" data-action="close-terms" aria-label="${ui.t('common.close')}">${ui.icon('close')}</button>
        </div>
        <div class="doc" data-theme="light" data-mode="light">
          <p class="doc__loading t-body c-3">${ui.t('tt.terms.loading')}</p>
          <iframe class="doc__frame" src="${ui.esc(program.termsUrl)}" title="${ui.t('tt.terms')}"></iframe>
        </div>
      </div>
    </div>`;
}

function sheet() {
  // Eligible accounts first (spec §4.3).
  const sorted = [...accounts].sort((a, b) => Number(b.eligible) - Number(a.eligible));
  return `
    <div class="scrim" data-action="close-sheet">
      <div class="sheet" role="dialog" aria-modal="true" aria-label="${ui.t('tt.accounts.sheet')}">
        <div class="sheet__top"><span class="sheet__grab"></span><h2 class="t-title-s">${ui.t('tt.accounts.sheet')}</h2></div>
        <div>
          ${sorted.map((item) => `
            <button class="option ${item.eligible ? '' : 'option--muted'}" type="button" data-action="select-account" data-id="${ui.esc(item.id)}" data-track="loyalty_account_select" data-track-eligible="${item.eligible}">
              ${accountLines(item)}
              <span class="radio ${item.id === selectedId ? 'radio--on' : ''}"></span>
            </button>`).join('')}
        </div>
      </div>
    </div>`;
}

function render() {
  app.innerHTML = `
    ${appHeader(ui, { title: ui.t('task.title') })}
    ${tabs}
    <div class="hero${ended ? ' hero--ended' : heroPlayed ? ' hero--settled' : ' hero--burst'}">
      ${heroBg}
      ${ended ? '' : giftField()}
      <div class="today-cup-wrap">
        ${ended ? '' : '<span class="hero-glow" aria-hidden="true"></span>'}
        <img class="today-cup" src="../assets/images/cups/lime.webp" alt="">
        ${ended ? '' : '<img class="hero-hot" src="../assets/images/hot-badge.png" alt="">'}
      </div>
    </div>
    ${ended ? endedCard() : `${progressCard()}${feed.html()}${accountsCard()}${infoCard()}`}
    ${sheetOpen ? sheet() : ''}
    ${termsOpen ? termsSheet() : ''}
    ${upgradeOpen ? upgradeSheet() : ''}
    ${historyFilter.sheet()}`;
  feed.start(app);
  nudged = true;
  heroPlayed = true;
  app.querySelectorAll('.tabs-box').forEach((box) => mountTabs(box)); // Earn's tabs at the top, and How it works / History
  watchAccountTags(app);
  // API: `waitChip()` while the app switches the account. PREVIEW ONLY: ?pending=1 shows it.
  if (new URLSearchParams(location.search).get('pending') === '1' && !document.querySelector('.wait')) document.body.insertAdjacentHTML('beforeend', waitChip(ui));
  historyFilter.watchChips(app);
  watchSky();
  // Tier sheet: when the table scrolls sideways, open it with the account's column as near the middle of the scrolling
  // part as it goes, so the tiers on both sides of it show (e.g. VIP with Standard and Platinum).
  const box = app.querySelector('.sheet [data-tier-table]');
  const now = box?.querySelector('th.is-now');
  if (now) {
    const frozen = box.querySelector('th').offsetWidth;
    const middle = frozen + (box.clientWidth - frozen) / 2;
    box.scrollLeft = Math.max(0, now.offsetLeft + now.offsetWidth / 2 - middle);
  }
}

app.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  if (historyFilter.handle(target, event)) { render(); return; }
  if (action === 'open-sheet') sheetOpen = true;
  else if (action === 'open-terms') termsOpen = true;
  else if (action === 'close-terms') termsOpen = false;
  else if (action === 'open-upgrade') upgradeOpen = true;
  else if (action === 'close-upgrade') upgradeOpen = false;
  else if (action === 'tab') tab = target.dataset.tab;
  else if (action === 'select-account') { selectedId = target.dataset.id; rememberAccount(selectedId); sheetOpen = false; }
  else if (action === 'close-sheet') {
    if (event.target !== target) return; // taps inside the sheet do not close it
    sheetOpen = false;
    termsOpen = false;
    upgradeOpen = false;
  } else return;
  render();
});

// The hero answers touch; decorative, so no event is sent. A tap on the cup bounces it with its badge. Holding the
// hero (not on Ended) brings the rewards back, lights the halo and rays and zooms the cup, until the finger lifts; a
// tap on the cup or a reward shows that at 30% for PEEK_MS (.hero--peek), a taste of the hold.
// Moving more than MOVE_PX before the hold starts is a scroll, and cancels it. While the first draw's burst still runs
// on the rewards or rays, the hold waits for it to end, or the burst would dim what the finger lights. Only the finger
// that started counts, a press as long as a hold is not a tap, and a tap during a bounce is ignored, so it never snaps.
const HOLD_MS = tokMs('loyalty-earn-hero-lift-hold-delay-ms');
const MOVE_PX = tokNum('bubble-scroll-slop');
const TAP_GAP_MS = tokMs('loyalty-earn-hero-lift-tap-bounce-ms'); // the bounce's length
const PEEK_MS = tokMs('loyalty-earn-hero-lift-tap-ms'); // 0.3s in, a moment at 30%, then back
// How long the burst still runs on the rewards and rays (0 once it is over, and under reduced motion).
const burstLeft = (hero) => Math.max(0, ...hero.getAnimations({ subtree: true })
  .filter((anim) => anim.effect.target.matches('.hero-gift, .hero-rays') && anim.playState !== 'finished')
  .map((anim) => anim.effect.getComputedTiming().endTime - (anim.currentTime || 0)));
function watchHeroTouch() {
  let press = null;
  let tappedAt = 0;
  let peekTimer = 0;
  const release = () => {
    if (!press) return;
    clearTimeout(press.timer);
    press.hero.classList.remove('hero--held');
    press = null;
  };
  app.addEventListener('pointerdown', (event) => {
    const hero = event.target.closest('.hero');
    if (!event.isPrimary || !hero || hero.matches('.hero--loading')) return;
    release();
    const current = { hero, id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now(), held: false, onCup: Boolean(event.target.closest('.today-cup-wrap')), onGift: Boolean(event.target.closest('.hero-gift')) };
    if (!hero.matches('.hero--ended')) current.timer = setTimeout(() => { current.held = true; hero.classList.add('hero--held'); }, Math.max(HOLD_MS, burstLeft(hero) + 20));
    press = current;
  });
  app.addEventListener('pointermove', (event) => {
    if (press && event.pointerId === press.id && !press.held && Math.hypot(event.clientX - press.x, event.clientY - press.y) > MOVE_PX) release();
  });
  // On the document: a mouse can be let go over the bottom bar, outside #app.
  document.addEventListener('pointerup', (event) => {
    if (!press || event.pointerId !== press.id) return;
    const tap = !press.held && performance.now() - press.at < HOLD_MS;
    if (tap && press.onCup && performance.now() - tappedAt > TAP_GAP_MS) {
      tappedAt = performance.now();
      const wrap = press.hero.querySelector('.today-cup-wrap');
      wrap.classList.remove('is-tapped');
      void wrap.offsetWidth; // restart the bounce on a later tap
      wrap.classList.add('is-tapped');
    }
    // Not during the burst: it would dim the peek, as it would a hold.
    if (tap && (press.onCup || press.onGift) && !press.hero.matches('.hero--ended') && !burstLeft(press.hero)) {
      const { hero } = press;
      hero.classList.add('hero--peek');
      clearTimeout(peekTimer);
      peekTimer = setTimeout(() => hero.classList.remove('hero--peek'), PEEK_MS);
    }
    release();
  });
  document.addEventListener('pointercancel', (event) => { if (press && event.pointerId === press.id) release(); });
  // iPadOS can lift a long-pressed image for drag and drop, which would end the hold.
  app.addEventListener('dragstart', (event) => { if (event.target.closest('.hero')) event.preventDefault(); });
}
watchHeroTouch();

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && (sheetOpen || termsOpen || upgradeOpen || historyFilter.isOpen())) { sheetOpen = false; termsOpen = false; upgradeOpen = false; historyFilter.close(); render(); }
});

// Loading or failed to load: the header on its sky and a placeholder, nothing else (spec §44).
const bar = (size) => `<span class="skeleton__bar skeleton__bar--${size}"></span>`;
// A bar on one line of the real text style, inside the page's real blocks, so nothing moves when the data lands.
const line = (style, size) => `<p class="${style} skeleton__line">${bar(size)}</p>`;
const lines = (style, sizes) => sizes.map((size) => line(style, size)).join('');
const skeletonRow = `<div class="list__row"><div class="grow">${line('t-label', 'm')}</div>${line('t-body skeleton__end', 'full')}</div>`;
const earnSkeleton = `
  <div class="skeleton skeleton--earn" role="status" aria-label="${ui.t('common.loading')}">
    <section class="card hero-card"><span class="hero-card__sky" data-theme="dark" data-mode="dark" aria-hidden="true"></span>
      <div class="today today--flat">
        <div class="today__label"><div class="grow">${line('t-card', 's')}</div>${line('t-caption skeleton__end', 'full')}</div>
        <div class="today__stats">
          <div>${line('t-caption', 'm')}${line('today__value', 'l')}</div>
          <div>${line('t-caption', 'm')}${line('today__value', 'l')}</div>
        </div>
        <div class="today__foot"><div class="grow">${line('t-caption', 'l')}</div></div>
      </div>
    </section>
    <div class="sunk activity"><div class="activity__row"><span class="skeleton__dot activity__icon"></span><div class="grow">${bar('l')}</div></div></div>
    <section class="card skeleton__card">
      <div class="stack stack--tight">${line('t-card', 'm')}${line('t-note', 'l')}</div>
      <div class="select sunk sunk--inset"><div class="grow account-lines"><div class="account-name">${line('t-row skeleton__number', 'full')}<span class="skeleton__bar skeleton__tier"></span></div><span class="skeleton__bar skeleton__tier"></span></div><span class="skeleton__dot skeleton__chevron"></span></div>
      <div class="upgrade-row sunk sunk--inset"><span class="skeleton__dot upgrade-row__art"></span><div class="grow stack stack--tight">${line('t-row', 'm')}<div>${lines('t-caption', ['full', 'm'])}</div></div></div>
      <div class="stack stack--tight">${line('t-label', 'm')}<div>${lines('t-note', ['full', 'full', 'm'])}</div></div>
      <div class="rates-frame sunk sunk--inset"><div class="list">${skeletonRow.repeat(6)}</div></div>
      <div>${lines('t-caption', ['full', 'm'])}</div>
      <span class="skeleton__bar skeleton__button"></span>
    </section>
    <section class="card skeleton__card">
      <div class="tabs"><span class="tab" aria-selected="true">${ui.t('tt.rules')}</span><span class="tab">${ui.t('tt.history')}</span></div>
      <ul class="rules">${`<li><span class="grow">${lines('t-body', ['full', 'l'])}</span></li>`.repeat(4)}<li><span class="grow">${line('t-body', 'full')}</span></li></ul>
      <div class="text-btn">${bar('s')}</div>
    </section>
  </div>`;
const cup = '<div class="today-cup-wrap"><img class="today-cup" src="../assets/images/cups/lime.webp" alt=""></div>';
// While the night sky is under the header, the pill and title stay on the sky, and the fade behind them takes the
// sky's colour, turning into the page's as the sky's edge passes under it. The pill turns as soon as the card's top
// reaches its middle: the card is in the page's colour, so a sky pill over it would be a dark blob in light mode.
function watchSky() {
  const header = app.querySelector('.app-header');
  const sky = app.querySelector('.hero-card, .page-error');
  if (!header || !sky) return;
  const top = sky.getBoundingClientRect().top;
  const edge = top + sky.offsetHeight / 2;
  const middle = header.offsetHeight / 2 + header.getBoundingClientRect().top;
  // 2 either side, so a finger resting at the edge does not flick it.
  header.classList.toggle('is-over-sky', header.classList.contains('is-over-sky') ? top > middle - 2 : top > middle + 2);
  header.style.setProperty('--sky-over', Math.max(0, Math.min(1, edge / header.getBoundingClientRect().bottom)).toFixed(3));
}
addEventListener('scroll', watchSky, { passive: true });
// Loading or failed to load: the header on its sky and a placeholder, nothing else (spec §44).
if (!showStatus(ui, common, app, `${appHeader(ui, { title: ui.t('task.title') })}${tabs}<div class="hero hero--loading">${heroBg}${common.view === 'loading' ? cup : ''}</div>`, 'page', earnSkeleton)) {
  render();
  // Opened from the tier label on Home or Coins (?focus=account, spec §55): bring the account field into view.
  if (new URLSearchParams(location.search).get('focus') === 'account') app.querySelector('[data-account-card]')?.scrollIntoView({ block: 'start' });
}
watchSky();
mountNav(ui, common, 'earn');
