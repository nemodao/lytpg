// Dashboard (spec §3 for content and states, §10 for layout, §49 for the rewards grid, §50 for the activity card): header,
// balance, recent activity, rewards grid.
import { load } from '../shared/app.js';
import { mountNav } from '../shared/nav.js';
import { mountTour } from '../shared/tour.js';
import { createActivityFeed } from '../shared/activity-feed.js';
import { initTracking, priceRange, shortRange, timeLeftRange, trackView } from '../shared/tracking.js';
import { appHeader, balanceBlock, coin, earnFile, mountJoinSheet, tierCard, mountStoreLinks, redeemAttrs, showStatus, tourButton } from '../shared/components.js';
import { refit } from '../shared/fit.js';
import { MISSIONS_ON, STRATEGIC_HOME, fetchHomeCatalog, previewClockShift } from '../shared/data-source.js';
import { TIERS, rememberAccount, tierIndex, topAccount } from '../shared/tiers.js';

const { common, page, ui } = await load('dashboard');
// `no-task-trading` state: the programme runs no trading task, so the "earn coins" card (and the Earn tab) are hidden.
const hasTask = common.program.tradingTask !== false;
initTracking('home', common);
const { rewards, checkIn } = page;
const feed = createActivityFeed(ui, common, common.activity);

const balanceHref = ui.href('point-balance.html');

// Daily check-in (future feature, spec §20): hidden unless the `check-in` state is on. Style follows the review
// mockup's "Keep it up" streak card. Days already checked are filled, today is outlined, later days are plain.
function checkInCard() {
  if (!checkIn.enabled) return '';
  const today = checkIn.checkedToday ? -1 : checkIn.checkedDays; // index of the day to claim now
  const day = (points, index) => {
    const state = index < checkIn.checkedDays ? 'done' : index === today ? 'today' : 'later';
    return `<li class="checkin__day checkin__day--${state} num"><b>${coin('coin--tiny')}${ui.num(points)}</b><span>${ui.t('checkin.day', { day: index + 1 })}</span></li>`;
  };
  const days = `<b class="checkin__count">${checkIn.checkedDays}</b>`;
  return `
    <section class="card checkin">
      <div class="stack stack--tight">
        <h2 class="t-card num">${ui.tHtml('checkin.title', { days })}</h2>
        <p class="t-note c-2 num">${ui.tHtml('checkin.subtitle', { points: `<span class="checkin__pts">${coin('coin--tiny')}${ui.num(Math.max(...checkIn.rewards))}</span>` })}</p>
      </div>
      <ol class="checkin__days">${checkIn.rewards.map(day).join('')}</ol>
      ${checkIn.checkedToday
        ? `<button class="btn btn--lg btn--block" type="button" disabled>${ui.t('checkin.done')}</button>`
        : `<button class="btn btn--primary btn--lg btn--block" type="button" data-intent="checkin">${ui.t('checkin.button')}</button>`}
    </section>`;
}

// Rewards grid (spec §49): up to GRID_CELLS cards, two per row. The whole card is one button; its Redeem is a label
// inside it. Users who still need KYC or a first deposit get the "How to start" sheet instead of Tada (redeemAttrs).
// API: `rewards` comes from HSB's catalog (toRewards, data-source rewardsList): up to GRID_CELLS shown, in the order
// sent. None (empty answer or the catalog failed): no title and no grid; the rest of Home stays. The id travels with
// the `reward` intent (data-reward): HSB's own key, not a Tada link. Until Tada gives a link per reward, the app
// treats `reward` like `redeem` (the Tada catalog).
const GRID_CELLS = 10;
// TEMPORARY (spec §82): the "Prices exclude taxes and fees." line under each reward card's price. One switch: false
// removes the line from every card (copy key rewards.taxNote can stay). Nothing else depends on it.
const PRICE_TAX_NOTE = false; // off since 19 Nov 2026 (the user, spec §85)
const EARN_CELL = 3; // the "earn coins" card is the 3rd cell
// Tracking (loyalty_reward_click): `position` is the reward's rank among the rewards (1–10; the "earn coins" card is
// not counted), `reward_id` and `reward_name` as HSB sends them, `affordable` whether the balance covers the price (no
// amount is sent; not sent for guests, whose balance is always 0: spec §62), and since spec §62 `section` = home, the
// reward's `category`, `badge` = none (Home's cards show no label) and `price_range`.
// With catalog_strategic (spec §89) the event also names the reward's `part`: p1 (a deal), p2 or p3.
const rewardAttrs = (item, position) => `${redeemAttrs(common, 'reward', 'reward')} data-reward="${ui.esc(item.id)}" data-track="loyalty_reward_click" data-track-position="${position}" data-track-reward_id="${ui.esc(item.id)}" data-track-reward_name="${ui.esc(item.name)}"${common.guest ? '' : ` data-track-affordable="${common.balance.available >= item.points}"`} data-track-section="home"${item.section ? ` data-track-part="${item.section}"` : ''} data-track-category="${ui.esc(item.category || 'none')}" data-track-badge="none" data-track-price_range="${priceRange(item.points)}"`;
const rewardCard = (item, position) => `
  <button class="card card--solid reward-card" type="button" ${rewardAttrs(item, position)}>
    <span class="reward-card__art">${item.image ? `<img src="${ui.esc(item.image)}" alt="" loading="lazy" decoding="async">` : ''}</span>
    <span class="reward-card__name">${ui.esc(item.name)}</span>
    <span class="reward-card__foot">
      <span class="reward-card__price num">${coin('coin--xs')}${ui.num(item.points)}</span>
      <span class="btn btn--xs btn--soft">${ui.t('balance.redeem')}</span>
    </span>
    ${PRICE_TAX_NOTE ? `<span class="reward-card__tax">${ui.t('rewards.taxNote')}</span>` : ''}
  </button>`;

// The "earn coins" card: opens Earn, on the tab the bottom bar's Earn would open (earnFile). A brand card (TOKENS
// 4.4), so it stands out among the rewards. Hidden without a
// trading task or once the programme has ended.
const earnCard = () => {
  const max = common.program.rateRange?.max;
  return `
  <a class="card card--solid card--brand reward-card reward-card--earn" href="${ui.href(earnFile(common))}" data-track="loyalty_card_click" data-track-target="earn">
    <span class="reward-card__art"><img src="../assets/images/home/coin-cup.webp" alt=""><span class="earn-plus" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></span>
    <span class="reward-card__name">${ui.t('rewards.earn.title')}</span>
    <span class="t-caption reward-card__note num">${max ? ui.t('rewards.earn.body', { max: ui.num(max) }) : ui.t('rewards.earn.bodyNoRate')}</span>
    <span class="btn btn--sm btn--onbrand btn--block reward-card__cta">${ui.t('rewards.earn.button')}</span>
  </a>`;
};

// Shortcuts island under the Coin Balance (and its tier card), above the activity feed (Nemo, 3 Dec, option B; was above
// the rewards on 27 Nov): Trade to Earn (Earn) and Missions, each its own small card straight on
// the page (no card around them), with a picture and its name. Trade to
// Earn shows with a trading task, Missions while the user has missions (`common.missions`); no island without either.
// Only with the Missions switch on (data-source MISSIONS, spec §97): off, Home is as before.
function earnLinks() {
  if (!MISSIONS_ON) return '';
  const links = [
    hasTask && ['trade', 'trading-task.html', 'earn/trade-kv-icon.webp', 'earn.tab.trade'],
    common.missions && ['missions', 'newbie.html', 'newbie/vault.webp', 'earn.tab.missions'],
  ].filter(Boolean);
  if (!links.length) return '';
  return `
    <nav class="earn-links" aria-label="${ui.t('nav.earn')}">
      ${links.map(([target, file, art, key]) => `
      <a class="card earn-link" href="${ui.href(file)}" data-track="loyalty_card_click" data-track-target="${target}">
        <img class="earn-link__art" src="../assets/images/${art}" alt="">
        <span class="t-row">${ui.t(key)}</span>
        ${ui.icon('right', 'icon--sm earn-link__go')}
      </a>`).join('')}
    </nav>`;
}

// Last card under the grid: the rest of the catalogue is in Tada (intent `redeem`, the store). Gated like every Redeem.
// The line names the user's balance when there is one, as a reason to go and look. Without a grid above it, its title
// does not say "something else".
const moreCard = () => {
  const { available } = common.balance;
  return `
  <section class="card rewards-more">
    <div class="rewards-more__head">
      <img class="rewards-more__art" src="../assets/images/home/giftbox.webp" alt="">
      <div class="stack stack--tight grow">
        <h3 class="t-card">${ui.t(shownCount() ? 'rewards.more.title' : 'rewards.more.titleAlone')}</h3>
        <p class="t-note c-2 num">${available > 0 ? ui.t('rewards.more.body', { points: ui.num(available) }) : ui.t('rewards.more.bodyNoCoins')}</p>
        <button class="btn btn--primary btn--sm rewards-more__cta" type="button" ${redeemAttrs(common, 'redeem', 'explore')} data-track="loyalty_card_click" data-track-target="rewards">${ui.t('rewards.more.button')}${ui.icon('right', 'icon--sm')}</button>
      </div>
    </div>
  </section>`;
};

const withEarn = hasTask && !common.program.ended;
const shownRewards = rewards.slice(0, withEarn ? GRID_CELLS - 1 : GRID_CELLS);
function rewardsGrid() {
  const cells = shownRewards.map((item, index) => ({ item, position: index + 1 }));
  if (withEarn) cells.splice(Math.min(EARN_CELL - 1, cells.length), 0, { earn: true });
  return `<div class="reward-grid">${cells.map((cell) => (cell.earn ? earnCard() : rewardCard(cell.item, cell.position))).join('')}</div>`;
}

// ---- Home's catalog in three parts (spec §89), when catalog_strategic is on (data-source STRATEGIC_HOME) ----
// P1 "deals": the gifts just out of reach, with a struck price, % off and one countdown for all of them (in the head);
// each card shows how far the balance is (progress), "Earn N more" (to Earn) and about how many lots that is, or Redeem
// once the balance covers the price. P2 and P3 follow as "More rewards", plain cards, in the order sent. When the deals
// end, the cards turn plain and the catalog is asked for again (the backend refreshes the deals); if the answer still
// ends in the past (the phone's clock is off), they stay plain: no second call. `catalog` null = the call failed: an
// error with Try again in this section only; the rest of Home stays. Empty: no rewards sections (the Explore card stays).
let catalog = page.catalog;
const shift = previewClockShift(common); // PREVIEW ONLY: 0 with the real API
let endAt = 0;
let asked = false; // the catalog was asked for again after the deals ended
const setEnd = () => {
  const deal = catalog?.find((item) => item.section === 'p1' && item.discountExpiration);
  endAt = deal ? Date.parse(deal.discountExpiration) + shift : 0;
};
setEnd();
const dealsLive = () => endAt > Date.now();
const shownCount = () => (STRATEGIC_HOME ? catalog?.length ?? 0 : rewards.length);

// Lots still to trade (computed here; the backend sends none): the coins still needed at the best rate (the first row of
// the rates, which come highest first) of the user's eligible account on the highest tier, rounded up to 0.01 lot as
// lots show everywhere (spec §79). The deal's Trade button opens Earn on that same account, so the rate matches. None
// for guests, users who still need KYC or a first deposit, and users with no eligible account on one of the four tiers.
const lotAccount = common.guest || common.program.joinRequirement ? null : topAccount(common.accounts ?? [], common.selectedAccountId);
const lotRate = lotAccount?.rates?.[0]?.ptsPerLot || null;
const lotsFor = (short) => Math.ceil((short / lotRate) * 100 - 1e-9) / 100;

const pad = (value) => String(value).padStart(2, '0');
function timeLeft() {
  const s = Math.max(0, Math.floor((endAt - Date.now()) / 1000));
  const time = `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  const days = Math.floor(s / 86400);
  return days ? ui.t('catalog.countdown.days', { days, time }) : time;
}

// What every tap on a discount item carries (spec §93; "discount item", not "deal", so it is not read as a trade):
// which item, its % off, the part of the card tapped (`tap`) and the coins still needed, as a range (not for guests,
// and not once the balance covers the price). The card and Redeem add them to loyalty_reward_click (rewardAttrs, which
// names the item already); the Trade button names the item here.
const itemAttrs = (item, position) => ` data-track-position="${position}" data-track-reward_id="${ui.esc(item.id)}" data-track-reward_name="${ui.esc(item.name)}"`;
function discountAttrs(item, tap, short) {
  return ` data-track-tap="${tap}"${item.discountPct ? ` data-track-discount_pct="${item.discountPct}"` : ''}${!common.guest && short > 0 ? ` data-track-short_range="${shortRange(short)}"` : ''}`;
}

// Not yet covered: "Trade N lots more" to Earn, on the account the lots are counted with (kept for the session, so Earn
// opens on it, spec §55). Without lots (guests, no tier yet): "Start earning", to Earn as it opens.
function tradeButton(item, position, short) {
  const lots = lotRate ? lotsFor(short) : 0;
  const label = lotRate ? ui.t('catalog.trade', { lots: ui.lots(lots), lotUnit: ui.lotUnit(lots) }) : ui.t('rewards.earn.button');
  const account = lotRate ? ` data-deal-account="${ui.esc(lotAccount.id)}" data-track-tier="${TIERS[tierIndex(lotAccount)].key}"` : '';
  return `<a class="btn btn--primary btn--sm btn--block deal__trade num" href="${ui.href('trading-task.html')}"${account} data-track="loyalty_card_click" data-track-target="discount_item"${itemAttrs(item, position)}${discountAttrs(item, lotRate ? 'trade' : 'start', short)}>${label}</a>`;
}

function dealCard(item, position, wide) {
  const balance = common.guest ? 0 : common.balance.available;
  const short = item.points - balance;
  const progress = Math.min(100, Math.max(0, Math.floor((balance / item.points) * 100)));
  const toEarn = hasTask && !common.program.ended;
  const earn = ui.tHtml('catalog.earnMore', { points: `<span class="deal__coins">${coin('coin--xs')}${ui.num(short)}</span>` });
  const goal = short <= 0
    ? `<button class="btn btn--soft btn--sm btn--block" type="button" ${rewardAttrs(item, position)}${discountAttrs(item, 'redeem', short)}>${ui.t('balance.redeem')}</button>`
    : `<span class="deal__bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><i style="width:${progress}%"></i></span>
      <span class="deal__earn num">${earn}</span>
      ${toEarn ? tradeButton(item, position, short) : ''}`;
  return `
  <article class="card card--solid deal${wide ? ' deal--wide' : ''}">
    <button class="deal__main" type="button" ${rewardAttrs(item, position)}${discountAttrs(item, 'card', short)}>
      <span class="reward-card__art deal__art">${item.image ? `<img src="${ui.esc(item.image)}" alt="" loading="lazy" decoding="async">` : ''}${item.discountPct ? `<b class="deal__off num">${ui.t('catalog.off', { pct: item.discountPct })}</b>` : ''}</span>
      <span class="deal__info">
        <span class="reward-card__name">${ui.esc(item.name)}</span>
        <span class="deal__price num"><span class="deal__now">${coin('coin--xs')}${ui.num(item.points)}</span>${item.originalPoints ? `<s class="deal__was">${ui.num(item.originalPoints)}</s>` : ''}</span>
      </span>
    </button>
    <div class="deal__goal">${goal}</div>
  </article>`;
}

// More rewards (the user, 1 Dec 2026): the "earn coins" card of the flat grid sits in the 3rd cell (when there is a
// trading task), and the last row always holds two cards: a reward left alone on it is not shown.
function moreCells(more, from) {
  const cells = more.map((item, i) => ({ item, position: from + i + 1 }));
  if (withEarn && cells.length) cells.splice(Math.min(EARN_CELL - 1, cells.length), 0, { earn: true });
  if (cells.length % 2) cells.splice(cells.findLastIndex((cell) => !cell.earn), 1);
  return cells;
}
const shownCatalog = () => {
  const deals = (catalog ?? []).filter((item) => item.section === 'p1');
  const more = moreCells((catalog ?? []).filter((item) => item.section !== 'p1'), deals.length);
  return { deals, more, rewards: deals.length + more.filter((cell) => !cell.earn).length, earn: more.some((cell) => cell.earn) };
};

// The sale's title, drawn as a sticker in SVG (after the flash-sale reference, the user): the word on an arch, twice,
// the lower copy the hard shadow, the upper one filled yellow with a thick deep-red outline, and a lightning bolt in a
// gap of the word: between the first word and the rest (two words: the middle; three or more: after the first), or
// in the middle of a word with no spaces (Chinese). SVG so the outline's corners can be round (stroke-linejoin): a CSS
// text-stroke breaks into spikes at sharp corners (M, A). fitSaleWord places the bolt and sizes the drawing once it is
// laid out (and again once the font is in). The heading's text is in .sr-only beside it.
const BOLT_GAP = ' '; // an em space keeps the bolt's room in the word
function boltSplit(title) {
  const words = title.trim().split(/\s+/);
  if (words.length > 1) return `${words[0]}${BOLT_GAP}${words.slice(1).join(' ')}`;
  const chars = [...title.trim()];
  const half = Math.ceil(chars.length / 2);
  return chars.length > 1 ? `${chars.slice(0, half).join('')}${BOLT_GAP}${chars.slice(half).join('')}` : `${BOLT_GAP}${title}`;
}
// The arch: a gentle curve with its top in the middle; the word is centred on it.
const SALE_ARC = 'M0 32 Q200 -32 400 32';
// The bolt drawn inline (the path of shared/icons.svg#bolt, 24 units square), not as a <use> of the sprite: the
// sprite can arrive after the first fit, and the drawing measured without it came out a pixel off now and then.
const BOLT_PATH = 'M13.5 2 4.5 13.5h6L9 22l10.5-12.5h-6.5z';
const SALE_MAX_SCALE = 1.5;
// The title spans this share of the head's width, a little short of the full width (the user, 3 Dec 2026: too big).
const SALE_WIDTH_SHARE = 0.85;
const saleWord = (title) => {
  const word = ui.esc(boltSplit(title.toLocaleUpperCase()));
  const onArc = (cls, extra = '') => `<text class="${cls}"${extra}><textPath href="#sale-arc" startOffset="50%" text-anchor="middle">${word}</textPath></text>`;
  return `<svg class="sale__word" aria-hidden="true"><defs><path id="sale-arc" d="${SALE_ARC}"></path><linearGradient id="sale-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sale__stop sale__stop--top"></stop><stop offset="0.35" class="sale__stop sale__stop--mid"></stop><stop offset="1" class="sale__stop sale__stop--end"></stop></linearGradient></defs><g class="sale__art">${onArc('sale__shadow')}${onArc('sale__ink', ' fill="url(#sale-fill)"')}<g class="sale__bolt"><path d="${BOLT_PATH}"></path></g></g></svg>`;
};
// The arch above as a parabola: y = SALE_BEND * dx² below its top, dx in the arch's own units (32 at 200 from the
// middle). On screen, scaled by `scale`, that is (SALE_BEND / scale) * dx² in pixels.
const SALE_BEND = 32 / 200 ** 2;
// The sale card's top edge follows the title's arch (the user): its background is clipped to the same parabola, its top in the
// middle of the card's top edge, the ends lower; rounded corners kept. Drawn again whenever the card changes size.
function curveSale(card) {
  const k = Number(card.dataset.bend);
  const W = card.offsetWidth;
  const H = card.offsetHeight;
  if (!k || !W || !H) return;
  const R = parseFloat(getComputedStyle(card).borderBottomLeftRadius) || 0;
  const y = (x) => k * (x - W / 2) ** 2; // the edge at x
  const a = W / 2 - R; // half the span between the top corners
  const end = y(0);
  const path = [
    `M0 ${end + R}`,
    `Q0 ${end} ${R} ${y(R)}`, // top-left corner
    `Q${W / 2} ${-k * a * a} ${W - R} ${y(W - R)}`, // the arch: a parabola is one quadratic curve
    `Q${W} ${end} ${W} ${end + R}`, // top-right corner
    `L${W} ${H - R}`, `Q${W} ${H} ${W - R} ${H}`,
    `L${R} ${H}`, `Q0 ${H} 0 ${H - R}`, 'Z',
  ].join(' ');
  card.style.setProperty('--sale-clip', `path('${path}')`); // the card's background layer (CSS .sale::before)
}
const saleResize = typeof ResizeObserver === 'function' ? new ResizeObserver((entries) => entries.forEach((entry) => curveSale(entry.target))) : null;

function fitSaleWord() {
  const svg = app.querySelector('.sale__word');
  if (!svg) return;
  const style = getComputedStyle(svg);
  const pad = parseFloat(style.getPropertyValue('--o')) || 0;
  const drop = parseFloat(style.getPropertyValue('--drop')) || 0;
  const ink = svg.querySelector('.sale__ink');
  const bolt = svg.querySelector('.sale__bolt');
  const at = ink.textContent.indexOf(BOLT_GAP);
  if (at >= 0) {
    const gap = ink.getExtentOfChar(at);
    const size = parseFloat(style.fontSize) * 1.5; // the bolt stands taller than the letters
    const cx = gap.x + gap.width / 2;
    const cy = gap.y + gap.height / 2;
    bolt.setAttribute('transform', `rotate(${ink.getRotationOfChar(at)} ${cx} ${cy}) translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 24})`);
    bolt.dataset.tip = String(cy - size / 2 + size * (22 / 24));
  }
  const box = svg.querySelector('.sale__art').getBBox();
  const x = box.x - pad;
  const y = box.y - pad;
  const w = box.width + pad * 2;
  const h = box.height + pad * 2 + drop;
  // Scaled to the sale card's width (the user): the drawing spans SALE_WIDTH_SHARE of the head's width, but never grows
  // past half again the letters' size (a short title, like the four Chinese characters, would turn huge).
  const head = svg.closest('.sale__head');
  const scale = Math.min((head.clientWidth * SALE_WIDTH_SHARE) / w, SALE_MAX_SCALE);
  svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
  svg.setAttribute('width', w * scale);
  svg.setAttribute('height', h * scale);
  // The card's top edge runs through the middle of the letters (the user; --title-mid, set below) and bends with the
  // title's arch (curveSale).
  const card = head.closest('.sale');
  card.dataset.bend = String(SALE_BEND / scale);
  curveSale(card);
  saleResize?.observe(card);
  // How far the arch's ends hang below its middle: the countdown pill tucks up by as much, so it sits close under the
  // middle of the title whatever the word's length (CSS --sag).
  // The lowest thing at the middle: the letters beside the bolt (their baseline, a little more for Chinese glyphs, plus
  // the outline and the shadow) or the bolt's tip.
  const fs = parseFloat(style.fontSize);
  const n = ink.textContent.length;
  const beside = [at - 1, at + 1].filter((i) => i >= 0 && i < n && ink.textContent[i].trim());
  const letters = Math.max(...beside.map((i) => ink.getStartPositionOfChar(i).y)) + fs * 0.12 + pad + drop;
  const tip = at >= 0 ? Number(bolt.dataset.tip) + drop : -Infinity;
  const sag = Math.max(0, y + h - Math.max(letters, tip)) * scale;
  head.style.setProperty('--sag', `${sag}px`);
  // The letters' middle at the middle of the arch: their baseline beside the bolt, less about a third of the font size
  // (half a capital's height), measured from the drawing's top.
  const baseline = beside.length ? Math.max(...beside.map((i) => ink.getStartPositionOfChar(i).y)) : y + h;
  const middle = beside.length ? (baseline - fs * 0.35 - y) * scale : (h * scale) / 2;
  card.style.setProperty('--title-mid', `${middle}px`);
}

function catalogHtml() {
  if (catalog === null) {
    return `
    <section class="card catalog-error" role="alert">
      <h3 class="t-card">${ui.t('catalog.error.title')}</h3>
      <p class="t-note c-2">${ui.t('error.body')}</p>
      <button class="btn btn--primary btn--sm catalog-error__retry" type="button" data-catalog-retry>${ui.t('common.retry')}</button>
    </section>`;
  }
  const deals = catalog.filter((item) => item.section === 'p1');
  const { more } = shownCatalog();
  const live = dealsLive();
  const dealsGrid = live
    ? `<div class="deal-grid">${deals.map((item, i) => dealCard(item, i + 1, deals.length % 2 === 1 && i === deals.length - 1)).join('')}</div>`
    : `<div class="reward-grid">${deals.map((item, i) => rewardCard(item, i + 1)).join('')}</div>`;
  // Redeem on a covered deal is the soft one of the reward cards; Trade X lots more stays the strong button, so the eye
  // goes to trading (the user, 1 Dec 2026).
  // Live deals sit on a big "sale" card in the HOT label's fire (the user, after a flash-sale reference): the title
  // drawn as a sticker, the countdown in a white pill under it, the deal cards inside. Ended: plain cards.
  const title = ui.t('catalog.deals.title');
  const dealsBlock = live ? `
    <section class="sale" aria-labelledby="sale-title">
      <div class="sale__head">
        <h2 class="sale__title" id="sale-title"><span class="sr-only">${ui.esc(title)}</span>${saleWord(title)}</h2>
        <span class="sale__live deals-timer num" role="timer"><i class="sale__dot" aria-hidden="true"></i><span>${ui.tHtml('catalog.deals.ends', { time: `<b class="deals-timer__time">${timeLeft()}</b>` })}</span></span>
      </div>
      ${dealsGrid}
    </section>` : `
    <div class="rewards-head">
      <h2 class="section-title">${ui.t('rewards.title')}</h2>
    </div>
    ${dealsGrid}`;
  return `
    ${deals.length ? dealsBlock : ''}
    ${more.length ? `
    <div class="rewards-head more-head">
      <h2 class="section-title">${ui.t('catalog.more.title')}</h2>
      <button class="text-btn more-head__all" type="button" ${redeemAttrs(common, 'redeem', 'explore')} data-track="loyalty_card_click" data-track-target="rewards">${ui.t('store.seeAll')}${ui.icon('right', 'icon--sm')}</button>
    </div>
    <div class="reward-grid">${more.map((cell) => (cell.earn ? earnCard() : rewardCard(cell.item, cell.position))).join('')}</div>` : ''}`;
}

let ticker = 0;
function renderCatalog() {
  const host = app.querySelector('.home-catalog');
  host.innerHTML = catalogHtml();
  fitPrices();
  fitSaleWord();
  watchDiscountItems(); // new items after the old ones ended (still sent once per page load)
  clearInterval(ticker);
  if (dealsLive()) ticker = setInterval(tick, 1000);
}
function tick() {
  if (dealsLive()) {
    const time = app.querySelector('.deals-timer__time');
    if (time) time.textContent = timeLeft();
    return;
  }
  renderCatalog(); // the deals ended: plain cards while the catalog is asked for again
  if (asked) return;
  asked = true;
  fetchHomeCatalog(catalog).then((next) => {
    if (!next) return; // keep the last good list
    catalog = next;
    setEnd();
    asked = !dealsLive(); // still in the past: stay plain, no loop
    renderCatalog();
  });
}
function mountCatalog() {
  fitSaleWord();
  document.fonts?.ready.then(fitSaleWord);
  if (dealsLive()) ticker = setInterval(tick, 1000);
  app.addEventListener('click', (event) => {
    const trade = event.target.closest('[data-deal-account]');
    if (trade) rememberAccount(trade.dataset.dealAccount); // then the link opens Earn on it
    const retry = event.target.closest('[data-catalog-retry]');
    if (!retry) return;
    retry.disabled = true;
    fetchHomeCatalog(catalog).then((next) => {
      catalog = next;
      setEnd();
      asked = false;
      renderCatalog();
    });
  });
}

// loyalty_rewards_view: the grid was seen (its first card at least half on screen; the whole grid can be taller than
// the screen), once per page load; the denominator of the reward clicks. With no rewards (empty catalog, or it failed)
// it is sent at once with reward_count 0.
function watchRewards() {
  const params = STRATEGIC_HOME
    ? { reward_count: shownCatalog().rewards, has_earn_card: shownCatalog().earn }
    : { reward_count: shownRewards.length, has_earn_card: withEarn && shownRewards.length > 0 };
  const grid = app.querySelector('.deal-grid, .reward-grid');
  if (!grid) { trackView('loyalty_rewards_view', params); return; }
  new IntersectionObserver((entries, observer) => {
    if (entries.some((entry) => entry.isIntersecting)) { observer.disconnect(); trackView('loyalty_rewards_view', params); }
  }, { threshold: 0.5 }).observe(grid.firstElementChild);
}

// loyalty_discount_items_view (spec §93): the sale card with the discount items was seen (its first item at least half
// on screen), once per page load; the denominator of the taps on them. Not sent while the items are plain (ended).
function watchDiscountItems() {
  const first = app.querySelector('.sale .deal');
  if (!first) return;
  const items = (catalog ?? []).filter((item) => item.section === 'p1');
  const balance = common.balance.available;
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    trackView('loyalty_discount_items_view', {
      reward_count: items.length,
      affordable_count: common.guest ? undefined : items.filter((item) => balance >= item.points).length,
      time_left: timeLeftRange(endAt - Date.now()),
    });
  }, { threshold: 0.5 }).observe(first);
}

// loyalty_tier_card_view (spec §93): Home's tier card was seen (at least half on screen), once per page load; the
// denominator of the taps on it (loyalty_card_click target=tier, loyalty_tier_bar_click).
function watchTierCard() {
  const card = app.querySelector('.tier-card');
  if (!card) return;
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    trackView('loyalty_tier_card_view', { tier: card.dataset.trackTier, next_tier: card.dataset.trackNext_tier });
  }, { threshold: 0.5 }).observe(card);
}

// A price too long to share its row with Redeem pushes Redeem onto its own line. When that happens on one card, every
// card gets the same layout (price, then Redeem under it), so the grid stays even (spec §49). Then the prices share one
// ratio down to their floor, and wrap (TOKENS §3.4). fit.js does both, watching the grid's width and the web font;
// this fits again at once after a render.
function fitPrices() {
  app.querySelectorAll('.reward-grid').forEach((grid) => refit(grid));
}

const app = document.getElementById('app');
const header = appHeader(ui, { title: ui.t('dash.title'), action: tourButton(ui) });

// Loading: the same shapes as the page, so nothing jumps when the data lands (TOKENS 9.4b).
const bar = (size) => `<span class="skeleton__bar skeleton__bar--${size}"></span>`;
const line = (style, size) => `<span class="${style} skeleton__line">${bar(size)}</span>`;
// The real words, unseen, give the bar its width in each language, so the block wraps where the page does.
const fit = (key, style = '') => `<span class="skeleton__bar skeleton__fit ${style}" aria-hidden="true">${ui.t(key)}</span>`;
const skeletonCard = `<div class="card card--solid reward-card"><span class="reward-card__art skeleton__bar"></span>${line('reward-card__name', 'l')}<span class="reward-card__foot">${line('reward-card__price', 'full')}${fit('balance.redeem', 'skeleton__redeem')}</span></div>`;
const homeSkeleton = `
  <div class="skeleton skeleton--home" role="status" aria-label="${ui.t('common.loading')}">
    <section class="card balance"><div class="balance-row"><span class="skeleton__dot coin--lg"></span><div class="grow"><p class="balance-label"><span class="skeleton__line">${fit('balance.title')}</span><span class="skeleton__bar skeleton__tier"></span></p>${line('balance-number', 'm')}</div><div class="balance-side">${fit('balance.redeem', 'skeleton__action')}</div></div></section>
    <div class="sunk activity"><div class="activity__row"><span class="skeleton__dot activity__icon"></span><div class="grow">${bar('l')}</div></div></div>
    <div class="rewards-head">${line('section-title', 'l')}</div>
    <div class="reward-grid">${skeletonCard.repeat(4)}</div>
  </div>`;

// Loading or failed to load: the header and a placeholder, nothing else (spec §44).
if (showStatus(ui, common, app, header, 'page', homeSkeleton)) {
  mountNav(ui, common, 'home');
} else {
  app.innerHTML = `
    ${header}
    ${balanceBlock(ui, common, { href: balanceHref })}
    ${tierCard(ui, common)}
    ${earnLinks()}
    ${checkInCard()}
    ${feed.html()}
    ${STRATEGIC_HOME ? `<div class="home-catalog">${catalogHtml()}</div>` : rewards.length ? `
    <div class="rewards-head">
      <h2 class="section-title">${ui.t('rewards.title')}</h2>
    </div>
    ${rewardsGrid()}` : ''}
    ${moreCard()}`;

  feed.start(app);
  watchRewards();
  watchTierCard();
  if (STRATEGIC_HOME) watchDiscountItems();
  fitPrices();
  if (STRATEGIC_HOME) mountCatalog();
  mountNav(ui, common, 'home');
  mountJoinSheet(ui, common, app);
  mountStoreLinks(ui, app);

  // Guided tour: opens on the first visit, and again from the help button in the header.
  const tour = mountTour(ui, common, 'dashboard');
  app.querySelector('[data-tour-start]').addEventListener('click', tour.start);
}
