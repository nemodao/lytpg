// Checks the event tracking against TRACKING.md by using the pages for real (Playwright) and reading window.dataLayer.
// Run it after any change to an event, a parameter or a page that sends events.
//
//   python3 -m http.server 8000                (in another terminal, from the project or package folder;
//                                               serve.py in the project does the same without caching)
//   npm install --no-save playwright@1.64.0     (once; node_modules/ is ignored by git)
//   node tools/check-tracking.mjs
//
// Options: BASE (default http://localhost:8000/pages/), PLAYWRIGHT_MODULE (path to an installed playwright module, when
// it is not in this folder's node_modules), CHROME_CHANNEL (default "chrome"; empty = Playwright's own Chromium).
//
// It fails when: an event is not in TRACKING.md; a value is not a string; an event parameter is not cleared on a push
// (GTM would carry it into later events); a view event repeats within one page load (except the sheet's
// loyalty_join_card_view, sent on every opening); personal data appears (8-digit account numbers); or one of the
// scenarios below does not send what it expects.
import { readFileSync } from 'node:fs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const BASE = process.env.BASE || 'http://localhost:8000/pages/';
const CHANNEL = process.env.CHROME_CHANNEL ?? 'chrome';

const tracking = readFileSync(new URL('../TRACKING.md', import.meta.url), 'utf8');
const eventsPart = tracking.slice(tracking.indexOf('## Events'), tracking.indexOf('## Questions'));
const EVENTS = new Set([...eventsPart.matchAll(/^\| `(loyalty_[a-z_]+)` \|/gm)].map((match) => match[1]));
const source = readFileSync(new URL('../shared/tracking.js', import.meta.url), 'utf8');
const PARAMS = [...source.match(/const PARAMS = \[([\s\S]*?)\];/)[1].matchAll(/'([a-z_]+)'/g)].map((match) => match[1]);
// Views sent again on purpose: the sheets' views on every opening; the store's category view on every chip / See all.
const REPEATABLE_VIEWS = new Set(['loyalty_join_card_view', 'loyalty_login_prompt_view', 'loyalty_category_view']);

const problems = [];
const fail = (where, text) => problems.push(`${where}: ${text}`);

// Rules every push must follow.
function checkPushes(where, pushes) {
  const views = new Map();
  for (const push of pushes) {
    const { event } = push;
    if (!EVENTS.has(event)) fail(where, `${event} is not in TRACKING.md`);
    for (const name of PARAMS) if (!(name in push)) fail(where, `${event}: parameter ${name} not cleared`);
    for (const [key, value] of Object.entries(push)) {
      if (value === undefined) continue;
      if (typeof value !== 'string') fail(where, `${event}.${key} is ${typeof value}, not a string`);
      else if (/^\d{8}$/.test(value)) fail(where, `${event}.${key} looks like an account number (${value})`);
    }
    if (event.endsWith('_view') && !REPEATABLE_VIEWS.has(event)) {
      const id = JSON.stringify(Object.entries(push).filter(([, value]) => value !== undefined));
      if (views.has(id)) fail(where, `${event} sent twice in one page load`);
      views.set(id, true);
    }
  }
}

// `expect`: events that must appear, in this order, each with at least these parameters (undefined = must be absent).
function expectEvents(where, pushes, expect) {
  let from = 0;
  for (const [event, params = {}] of expect) {
    const at = pushes.findIndex((push, index) => index >= from && push.event === event
      && Object.entries(params).every(([key, value]) => push[key] === value));
    if (at < 0) {
      const seen = pushes.filter((push) => push.event === event).map((push) => JSON.stringify(Object.fromEntries(Object.entries(push).filter(([key, value]) => value !== undefined && key !== 'event'))));
      fail(where, `expected ${event} ${JSON.stringify(params)}${seen.length ? `; got ${seen.join(' | ')}` : '; not sent'}`);
    } else from = at + 1;
  }
}

const browser = await chromium.launch(CHANNEL ? { channel: CHANNEL } : {});
async function run(name, path, steps = [], expect = [], { tour = false } = {}) {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  page.on('pageerror', (error) => fail(name, `page error: ${error.message}`));
  await page.goto(BASE + path + (tour ? '' : `${path.includes('?') ? '&' : '?'}tour=off`));
  await page.waitForTimeout(900);
  for (const step of steps) {
    if (step === 'scroll') await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    else if (step === 'scroll-slowly') { // screen by screen, so views of sections in the middle are seen
      for (let y = 0; y <= await page.evaluate(() => document.body.scrollHeight); y += 300) { await page.evaluate((top) => window.scrollTo(0, top), y); await page.waitForTimeout(150); }
    }
    else if (step === 'wait') await page.waitForTimeout(1500); // a request of the mock (check-in) and the moment after it
    else if (step === 'close') await page.evaluate(() => document.querySelector('[data-action^="close"]')?.click());
    else if (step === 'stay') await page.evaluate(() => document.addEventListener('click', (event) => event.preventDefault(), true)); // links do not navigate away
    else await page.evaluate((selector) => { const element = document.querySelector(selector); if (!element) throw new Error(`no ${selector}`); element.click(); }, step)
      .catch((error) => fail(name, error.message));
    await page.waitForTimeout(450);
  }
  const pushes = await page.evaluate(() => (window.dataLayer || []).filter((push) => typeof push.event === 'string' && push.event.startsWith('loyalty_')));
  checkPushes(name, pushes);
  expectEvents(name, pushes, expect);
  await page.close();
  return pushes;
}

// ---- Scenarios (mock data; see STATES.md)
const signedIn = { loyalty_tier: 'platinum' }; // the mock user's best eligible account is on Direct\MIVIP

await run('home', 'dashboard.html', ['scroll'], [
  ['loyalty_page_view', { page: 'home', has_task: 'true', ...signedIn }],
  ['loyalty_rewards_view', { reward_count: '9', has_earn_card: 'true' }],
]);
await run('home: positions count rewards only', 'dashboard.html', ['stay', '.reward-card:not(.reward-card--earn) ~ .reward-card:not(.reward-card--earn)'], [
  ['loyalty_reward_click', { position: '2', reward_id: '102', affordable: 'false' }], // costs more than the balance
]);
await run('home: no rewards', 'dashboard.html?state=rewards-empty', [], [['loyalty_rewards_view', { reward_count: '0', has_earn_card: 'false' }]]);
await run('home: gate sheet (needs KYC)', 'dashboard.html?state=needs-kyc', [
  '.reward-card[data-reward="101"]', '.sheet [data-intent="kyc"]', 'close', '[data-tour="redeem"]', '.sheet [data-intent="kyc"]',
], [
  ['loyalty_reward_click', { position: '1', reward_id: '101' }],
  ['loyalty_join_card_view', { source: 'redeem', from: 'reward', step: undefined }],
  ['loyalty_kyc_click', { source: 'redeem', from: 'reward' }],
  ['loyalty_redeem_click', { source: undefined, from: undefined }],
  ['loyalty_join_card_view', { source: 'redeem', from: 'redeem' }],
  ['loyalty_kyc_click', { source: 'redeem', from: 'redeem' }],
]);
await run('home: Plan B, Redeem and rewards open the store, needs KYC too (spec §61)', 'dashboard.html?state=needs-kyc,plan-b', [
  'stay', '.reward-card[data-reward="101"]', '[data-tour="redeem"]',
], [
  ['loyalty_reward_click', { position: '1', reward_id: '101' }],
  ['loyalty_redeem_click', { source: undefined, from: undefined }],
]);
await run('home: guest', 'dashboard.html?state=guest', ['.balance .card-link'], [
  ['loyalty_page_view', { join_step: 'signup', loyalty_tier: undefined }],
  ['loyalty_card_click', { target: 'coins' }],
  ['loyalty_login_prompt_view', { from: 'balance' }],
  ['loyalty_join_card_view', { source: 'redeem', from: 'balance' }],
]);
await run('home: tier card (highest tier by default)', 'dashboard.html', ['stay', '.tier-card'], [
  ['loyalty_card_click', { target: 'tier', tier: 'platinum' }],
]);
// Spec §93: Home's tier card (seen, its bar, the rest of it) and the discount items of the sale card.
await run('home: tier card seen, bar and card taps', 'dashboard.html', ['stay', '.tier-card .tierbar', '.tier-card .tier-card__head'], [
  ['loyalty_tier_card_view', { tier: 'platinum', next_tier: 'none' }],
  ['loyalty_tier_bar_click', { tier: 'platinum', next_tier: 'none', target: undefined }],
  ['loyalty_card_click', { target: 'tier', tier: 'platinum', next_tier: 'none' }],
]);
await run('home: tier card below Platinum', 'dashboard.html?state=tier-standard', ['stay', '.tier-card .tierbar'], [
  ['loyalty_tier_card_view', { tier: 'standard', next_tier: 'vip' }],
  ['loyalty_tier_bar_click', { tier: 'standard', next_tier: 'vip' }],
]);
await run('home: discount items', 'dashboard.html?state=catalog', ['scroll-slowly', 'stay', '.sale .deal__main', '.sale .deal__trade'], [
  ['loyalty_discount_items_view', { reward_count: '4', affordable_count: '0', time_left: '3d+' }],
  ['loyalty_reward_click', { part: 'p1', tap: 'card', position: '1', discount_pct: '15', short_range: '1-999' }],
  ['loyalty_card_click', { target: 'discount_item', tap: 'trade', position: '1', discount_pct: '15', short_range: '1-999', part: undefined }],
]);
await run('home: discount item covered', 'dashboard.html?state=catalog-afford', ['scroll-slowly', 'stay', '.sale .deal .btn--soft'], [
  ['loyalty_discount_items_view', { affordable_count: '3' }],
  ['loyalty_reward_click', { part: 'p1', tap: 'redeem', short_range: undefined }],
]);
await run('home: discount items, guest', 'dashboard.html?state=catalog-guest', ['scroll-slowly', 'stay', '.sale .deal__trade'], [
  ['loyalty_discount_items_view', { affordable_count: undefined }],
  ['loyalty_card_click', { target: 'discount_item', tap: 'start', tier: undefined, short_range: undefined }],
]);
await run('home: no discount items, the rewards view still sent', 'dashboard.html?state=catalog-no-p1', ['scroll-slowly'], [['loyalty_rewards_view']]);
// Spec §96, §97: Missions, behind its switch (?state=missions turns it on; the Missions page previews with it on).
await run('home: Missions shortcut', 'dashboard.html?state=missions', ['stay', '.earn-link[data-track-target="missions"]', '.earn-link[data-track-target="trade"]'], [
  ['loyalty_card_click', { target: 'missions', page: 'home' }],
  ['loyalty_card_click', { target: 'trade', page: 'home' }],
]);
await run('earn: Missions tab', 'trading-task.html?state=missions', ['stay', '.earn-tabs [data-track-tab="missions"]'], [['loyalty_tab_click', { tab: 'missions', page: 'earn' }]]);
await run('missions: page, deposit, terms, Trade to Earn tab', 'newbie.html', ['stay', '[data-intent="deposit"]', '[data-intent="terms"]', '.earn-tabs [data-track-tab="trade"]'], [
  ['loyalty_page_view', { page: 'missions' }],
  ['loyalty_deposit_click', { source: 'missions', task: 'ftd', page: 'missions' }],
  ['loyalty_terms_open', { page: 'missions' }],
  ['loyalty_tab_click', { tab: 'trade', page: 'missions' }],
]);
await run('missions: trade tasks (spec §98)', 'newbie.html?state=just-signed-up', ['stay', '[data-event="first_trade_demo"] [data-intent="trade"]', '[data-event="first_trade_real"] [data-intent="kyc"]'], [
  ['loyalty_trade_click', { source: 'missions', task: 'first_trade_demo', page: 'missions' }],
  ['loyalty_kyc_click', { source: 'missions', task: 'first_trade_real', page: 'missions' }],
]);
await run('missions: guest', 'newbie.html?state=guest', ['stay', '[data-intent="signup"]', '[data-intent="login"]'], [
  ['loyalty_signup_click', { source: 'missions', task: 'signup' }],
  ['loyalty_login_click', { source: 'missions', task: 'first_trade_demo' }],
]);
await run('check-in: press, skip, tabs, history, Trade to Earn (spec §101)', 'checkin.html', ['stay', '[data-intent="terms"]', '[data-action="checkin"]', 'wait', '.ck-cel__skip', 'wait', '[data-action="tab"][data-tab="history"]', '[data-track="loyalty_checkin_history_all"]', '.earn-tabs [data-track-tab="trade"]'], [
  ['loyalty_page_view', { page: 'checkin', checkin_tab: undefined }],
  ['loyalty_checkin_view', { checkin_state: 'can', checkin_day: '4', checkin_days: '7', checkin_done: '3', last_day: 'false' }],
  ['loyalty_terms_open', { page: 'checkin', checkin_day: undefined }],
  ['loyalty_checkin_click', { source: 'earn', page: 'checkin', checkin_day: '4', checkin_days: '7', checkin_done: '3', last_day: 'false', checkin_state: undefined }],
  ['loyalty_checkin_result', { result: 'success', error_code: undefined, checkin_day: '4', checkin_days: '7', checkin_done: '3', last_day: 'false', checkin_state: undefined, source: undefined }],
  ['loyalty_checkin_anim_skip', { page: 'checkin', result: undefined }], ['loyalty_tab_click', { tab: 'history', page: 'checkin' }], ['loyalty_checkin_history_all', { page: 'checkin' }],
  ['loyalty_tab_click', { tab: 'trade', page: 'checkin' }],
]);
await run('check-in: the last day, a failed press', 'checkin.html?state=ck-last-can,ck-fail', ['[data-action="checkin"]', 'wait'], [
  ['loyalty_checkin_view', { checkin_state: 'can', checkin_day: '7', checkin_days: '7', checkin_done: '6', last_day: 'true' }],
  ['loyalty_checkin_click', { checkin_day: '7', last_day: 'true' }],
  ['loyalty_checkin_result', { result: 'fail', error_code: 'CHECKIN_FAIL', checkin_day: '7', last_day: 'true' }],
]);
await run('check-in: opened after checking in today', 'checkin.html?state=ck-checked', [], [
  ['loyalty_checkin_view', { checkin_state: 'checked', checkin_day: '4', checkin_done: '4', last_day: 'false' }],
]);
await run('check-in: Earn and Missions say whether the tab is there', 'trading-task.html?state=check-in', [], [['loyalty_page_view', { page: 'earn', checkin_tab: 'true' }]]);
await run('check-in: no tab on Earn without the switch', 'trading-task.html', [], [['loyalty_page_view', { page: 'earn', checkin_tab: 'false' }]]);
await run('check-in: Missions with the tab', 'newbie.html?state=check-in', [], [['loyalty_page_view', { page: 'missions', checkin_tab: 'true' }]]);
await run('check-in: guest', 'checkin.html?state=guest', ['stay', '[data-intent="login"]'], [['loyalty_login_click', { source: 'checkin', page: 'checkin' }]]);
await run('home: page error', 'dashboard.html?state=error', [], [['loyalty_error_view', { error_scope: 'page' }]]);
await run('home: tour', 'dashboard.html', [], [
  ['loyalty_tour_start', { trigger: 'auto', step_count: '5' }],
  ['loyalty_tour_step_view', { tour_step: '1', step_count: '5', step: undefined }],
], { tour: true });

await run('earn: opens on the highest tier', 'trading-task.html', [], [['loyalty_upgrade_row_view', { tier: 'platinum', next_tier: 'none' }]]);
await run('earn: tier sheet, then trade on Earn', 'trading-task.html', [
  '[data-action="open-sheet"]', '[data-action="select-account"][data-id="50000234"]', '[data-track="loyalty_upgrade_open"]', '.sheet [data-intent="deposit"]', 'close', '[data-track="loyalty_trade_click"]',
], [
  ['loyalty_upgrade_row_view', { tier: 'vip', next_tier: 'platinum' }],
  ['loyalty_upgrade_open', { tier: 'vip', next_tier: 'platinum' }],
  ['loyalty_deposit_click', { source: 'upgrade', tier: 'vip', next_tier: 'platinum' }],
  ['loyalty_trade_click', { source: undefined, tier: undefined }], // nothing carried over from the sheet
]);
await run('earn: Platinum sheet', 'trading-task.html?state=tier-top', ['[data-track="loyalty_upgrade_open"]', '.sheet [data-track="loyalty_trade_click"]'], [
  ['loyalty_upgrade_row_view', { tier: 'platinum', next_tier: 'none' }],
  ['loyalty_trade_click', { source: 'upgrade', tier: 'platinum', next_tier: 'none' }],
]);
await run('earn: How to start card', 'trading-task.html?state=needs-kyc', ['[data-intent="kyc"]'], [
  ['loyalty_join_card_view', { source: 'card', from: undefined }],
  ['loyalty_kyc_click', { source: 'card', from: undefined }],
]);

await run('coins: guest', 'point-balance.html?state=guest', ['.balance-history'], [
  ['loyalty_join_card_view', { source: 'card' }],
  ['loyalty_orders_open'],
  ['loyalty_login_prompt_view', { from: 'history' }],
]);
await run('coins: load more failed', 'point-balance.html?state=more-error', [], [['loyalty_error_view', { error_scope: 'more' }]]);

await run('orders: list', 'redemptions.html', [], [['loyalty_page_view', { page: 'orders', view: 'list' }]]);
await run('orders: empty', 'redemptions.html?state=orders-empty', [], [['loyalty_page_view', { page: 'orders', view: 'empty' }]]);
await run('orders: detail', 'redemptions.html?order=ord_7f3a91', ['[data-action="reveal"]', '[data-action="copy"][data-track-kind="code"]', '[data-intent="voucher"]'], [
  ['loyalty_page_view', { page: 'orders', view: 'detail' }],
  ['loyalty_code_reveal', { kind: 'code', item_type: 'egift', status: 'completed' }],
  ['loyalty_code_copy', { kind: 'code', item_type: 'egift', status: 'completed' }],
  ['loyalty_voucher_open', { item_type: 'egift', status: 'completed' }],
]);
await run('orders: unknown order', 'redemptions.html?order=nope', [], [['loyalty_error_view', { error_scope: 'order', view: 'detail' }]]);

// Reward Store (Plan B, spec §62). Store and reward pages run with plan-b, as they only exist then.
await run('home: redeem_mode', 'dashboard.html', [], [['loyalty_page_view', { page: 'home', redeem_mode: 'tada' }]]);
await run('home: Plan B reward card', 'dashboard.html?state=plan-b', ['stay', '.reward-card[data-reward="101"]'], [
  ['loyalty_page_view', { redeem_mode: 'store' }],
  ['loyalty_reward_click', { section: 'home', position: '1', reward_id: '101', category: 'gadget_electronics', badge: 'none', price_range: '50000+', affordable: 'false' }],
]);
await run('home: guest reward card has no affordable', 'dashboard.html?state=guest,plan-b', ['stay', '.reward-card[data-reward="101"]'], [
  ['loyalty_reward_click', { reward_id: '101', affordable: undefined }],
]);
await run('store: entries', 'store.html?state=plan-b&back=dashboard.html&via=home_explore', [], [['loyalty_page_view', { page: 'store', view: 'home', entry: 'home_explore', redeem_mode: 'store' }]]);
await run('store: return', 'store.html?state=plan-b&back=dashboard.html', [], [['loyalty_page_view', { page: 'store', entry: 'return' }]]);
await run('store: direct', 'store.html?state=plan-b', [], [['loyalty_page_view', { page: 'store', entry: 'direct' }]]);
await run('store: Home Store', 'store.html?state=plan-b', ['scroll-slowly', 'stay', '.store-row .store-card:nth-child(2)', '.voucher', '.trip-card'], [
  ['loyalty_store_section_view', { section: 'popular', reward_count: '8' }],
  ['loyalty_store_section_view', { section: 'fnb', reward_count: '4' }],
  ['loyalty_store_section_view', { section: 'travel', reward_count: '4' }],
  ['loyalty_reward_click', { page: 'store', section: 'popular', position: '2', badge: 'hot', filter: undefined }],
  ['loyalty_reward_click', { section: 'fnb', position: '1', badge: 'none', category: 'fnb_voucher', affordable: 'true' }],
  ['loyalty_reward_click', { section: 'travel', position: '1', badge: 'none', category: 'tour_travel' }],
]);
await run('store: no travel', 'store.html?state=plan-b,no-travel', ['scroll-slowly'], [['loyalty_store_section_view', { section: 'fnb' }]]);
await run('store: Categories', 'store.html?state=plan-b', ['[data-action="see-all"][data-cat="fnb_voucher"]', '[data-action="category"][data-cat="home_living"]', '[data-action="category"][data-cat="more"]', 'stay', '[data-tab="home"]', '[data-tab="rewards"]'], [
  ['loyalty_category_view', { category: 'fnb_voucher', from: 'see_all', reward_count: '10', view: 'categories' }],
  ['loyalty_category_view', { category: 'home_living', from: 'chip' }],
  ['loyalty_category_view', { category: 'more', from: 'chip', reward_count: '0' }],
  ['loyalty_nav_click', { target: 'store_home', view: 'categories' }],
  ['loyalty_nav_click', { target: 'categories', view: 'home', reward_id: undefined, section: undefined }],
  ['loyalty_category_view', { category: 'more', from: 'tab' }],
]);
await run('store: list taps', 'store.html?state=plan-b&tab=rewards&cat=fnb_voucher', ['stay', '.store-grid .store-card:nth-child(3)'], [
  ['loyalty_category_view', { category: 'fnb_voucher', from: 'page_load' }],
  ['loyalty_reward_click', { section: 'list', filter: 'fnb_voucher', position: '3' }],
]);
await run('store: empty catalog', 'store.html?state=plan-b,catalog-empty', [], [['loyalty_page_view', { page: 'store', view: 'empty' }]]);
await run('reward: not enough coins', 'reward.html?state=plan-b&id=101&back=store.html&via=store', ['[data-action="checkout"]', 'stay', '[data-track="loyalty_earn_more_click"]'], [
  ['loyalty_page_view', { page: 'reward', view: 'detail', entry: 'store', reward_id: '101', category: 'gadget_electronics', badge: 'hot', price_range: '50000+', affordable: 'false' }],
  ['loyalty_checkout_click', { reward_id: '101', outcome: 'not_enough', short_range: '20000+' }],
  ['loyalty_earn_more_click', { reward_id: '101' }],
]);
await run('reward: enough coins', 'reward.html?state=plan-b&id=108&back=dashboard.html&via=home_reward', ['[data-action="checkout"]'], [
  ['loyalty_page_view', { entry: 'home_reward', affordable: 'true' }],
  ['loyalty_checkout_click', { outcome: 'coming_soon', short_range: undefined }],
]);
await run('reward: no category', 'reward.html?state=plan-b&id=109', [], [['loyalty_page_view', { category: 'none', entry: 'direct' }]]);
await run('reward: guest', 'reward.html?state=plan-b,guest&id=108', ['[data-action="checkout"]', 'stay', '[data-intent="signup"]', 'close', '[data-action="checkout"]'], [
  ['loyalty_checkout_click', { outcome: 'guest', join_step: 'signup', affordable: undefined }],
  ['loyalty_login_prompt_view', { from: 'checkout' }],
  ['loyalty_signup_click', { source: 'checkout', from: 'checkout', reward_id: '108' }],
  ['loyalty_login_prompt_view', { from: 'checkout' }],
]);
await run('reward: missing', 'reward.html?state=plan-b&id=nope', ['stay', '[data-back]'], [
  ['loyalty_page_view', { page: 'reward', view: 'missing', reward_id: 'nope', reward_name: undefined }],
  ['loyalty_error_view', { error_scope: 'reward', reward_count: '51' }],
  ['loyalty_nav_click', { target: 'back' }],
]);

await browser.close();
if (problems.length) {
  console.error(`Tracking check FAILED (${problems.length}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Tracking check passed: ${EVENTS.size} events in TRACKING.md, every scenario sent what it should.`);
