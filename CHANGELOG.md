# Changelog

One entry per handoff to developers, newest first. Each entry says what changed for the user, which files changed,
and whether the data contract (`DATA.md`) or the states (`STATES.md`) changed.

## Handoff 22 — Daily check-in tracking; the check-in switch on in the UAT build (18 Dec 2026)

**Full description for developers: `HANDOFF-22.md`.** Spec §102.

- Tracking: new `loyalty_checkin_view` and `loyalty_checkin_result`; `loyalty_checkin_click` gains where the user is in
  the streak; `checkin_tab` on Earn and Missions. Nothing the user sees changes.
- The UAT build must set `NEXT_PUBLIC_CHECKIN=true` at build time (missing in the first UAT build of handoff 21).
- Files: `shared/{tracking,checkin}.js`, `pages/checkin.js`, `TRACKING.md`, `tools/check-tracking.mjs`, `spec.md`.
  `DATA.md` and `STATES.md` unchanged.

## Handoff 21 — Daily check-in, Earn's third tab, behind a switch that is off (17 Dec 2026)

**Full description for developers: `HANDOFF-21.md`.** Spec §101.

- With the switch `CHECKIN` on: Earn gets a Daily check-in tab (the streak: flame, chain of N days with the gift on the
  last, Check in, How it works / History) and a full-screen success moment (gift, fireworks, coins flying into today's
  day). Off (default): nothing changes for the user.
- Home's preview-only check-in card is removed: check-in lives in the tab only.
- How it works: the coins' expiry and Terms & Conditions come from getList (the task's config in CRM): "N days", "do
  not expire", or hidden. New copy key `checkin.rule.noExpiry`; states `ck-no-expiry`, `ck-no-terms`.
- Tracking: `loyalty_checkin_click`, `loyalty_checkin_anim_skip`, `loyalty_checkin_history_all`; page `checkin`.
- Files: `pages/checkin.*`, `shared/checkin.{js,css}` (new), `assets/images/checkin/*` (new), `mock/checkin.json`
  (new), `shared/{data-source,app,components,tracking}.js`, `shared/components.css`, `pages/dashboard.{js,css}`,
  `pages/trading-task.js`, `mock/dashboard.json`, copy, `TRACKING.md`, `tools/check-tracking.mjs`,
  `tools/build-{states,data-contract,offline}.py`, `spec.md`.
- `DATA.md` changed (new page "Daily check-in"; Home's `checkIn.*` removed); `STATES.md` changed (Daily check-in
  states, `check-in` now shared).

## Handoff 20 — Back on the page the app opened leaves Loyalty; first real trade without a programme (14 Dec 2026)

**Full description for developers: `HANDOFF-20.md`.** Spec §100.

- The app can open Loyalty straight on Missions (its Go Real card). Back on the page Loyalty was opened on now returns
  to the app, as on Home, until the user moves to another page. An open sheet still closes first. Opened on Home,
  nothing changes.
- Missions: the first real trade shows Verify or Deposit to a user who still needs them, also without a trading
  programme (new `common.accountStep`). Nothing else changes.
- Files: `HANDOFF-20.md`, `spec.md`, `shared/data-source.js`, `pages/newbie.{js,html}`, `mock/common.json`,
  `mock/newbie.json`, `tools/build-data-contract.py`; the back rule is in the developer's `app/webview-bridge.tsx`.
- `DATA.md` changed (`accountStep`); `STATES.md` changed (Missions `no-trading-deposit`).

## Handoff 19 — Missions (Newbie tasks), behind a switch that is off (3 Dec 2026)

**Full description for developers: `HANDOFF-19.md`.** Spec §95, §96, §97, §98, §99.

- With the switch on: the Missions page (Newbie tasks), Earn's tabs Trade to Earn | Missions, Home's shortcuts island,
  the trading terminal art on Earn, and "go to Earn" opening Missions before the first deposit. Off (default): nothing
  changes for the user.
- Missions shows up to five tasks: first demo trade and first real trade join sign-up, KYC and first deposit (Newbie
  Change 1, spec §98); the banner adds up the cards shown. New art `newbie/first_trade_demo.webp`,
  `newbie/first_trade_real.webp`.
- Tracking: Missions card clicks carry `task` (the card's event).
- Files: `pages/newbie.*` (new), `pages/dashboard.{js,css}`, `pages/trading-task.js`, `pages/reward.js`,
  `shared/{components,nav,app,data-source,api-adapter,tracking}.js`, `shared/components.css`, copy, mocks, tokens,
  assets (`earn/trade-kv*`, `newbie/*`), `TRACKING.md`, `tools/check-tracking.mjs`, `spec.md`.
- `DATA.md` changed (`common.missions`, page `newbie`); `STATES.md` changed (Missions page, `missions`, `no-missions`).

## Handoff 18 — Coin source "newbie" in Coins (3 Dec 2026)

**Full description for developers: `HANDOFF-18.md`.** Spec §94.

- Coins from the Newbie tasks read "New user bonus" (id "Bonus Pengguna Baru", zh "新手奖励") in Available, Expired and
  History instead of the raw word "newbie". Must be live before the Newbie tasks are turned on.
- Files: `pages/point-balance.js`, `copy/{en,id,zh}.json`, `mock/point-balance.json`, `spec.md`.
- `DATA.md` changed (source lists `"newbie"`); `STATES.md` changed (Coins state `newbie-coins`).

## Handoff 17 — Tracking of the discount items and the tier card on Home (3 Dec 2026)

**Full description for developers: `HANDOFF-17.md`.** Spec §93.

- Nothing changes on screen. New events `loyalty_discount_items_view`, `loyalty_tier_card_view`,
  `loyalty_tier_bar_click`; taps on a discount item carry `tap`, `discount_pct`, `short_range`; `loyalty_card_click`
  `target=deal` is renamed `target=discount_item`; the tier card's events carry `next_tier`. Four new GA4 dimensions.
- Files: `pages/dashboard.js`, `shared/components.js`, `shared/tracking.js`, `TRACKING.md`,
  `tools/check-tracking.mjs`, `spec.md`.
- `DATA.md` and `STATES.md` unchanged.

## Handoff 16 — Limited Sales in orange only, no Premium theme (3 Dec 2026)

**Full description for developers: `HANDOFF-16.md`.** Spec §92.

- The Limited Sales card blends orange tones only (no red): card, title outline, bolt, countdown, % off tag and the
  deals' progress fill; the title is a little smaller (85% of the card's width).
- No Premium theme: light and dark on the brand colours only; `isPremium` is not read, `data-premium` is never set,
  the gold bottom-bar art and the Premium token values are gone.
- Files: `pages/dashboard.{js,css}`, `pages/trading-task.css`, `shared/{theme,app,nav,pull-refresh,components}.js`,
  `shared/components.css`, `tokens/{tokens.json,tokens.css,build.py}`, `assets/images/nav/*-on-gold.png` (removed),
  `spec.md`.
- `DATA.md` and `STATES.md` unchanged.

## Handoff 15 — Tier card on Home, tier badges, Home's catalog in three parts (1 Dec 2026)

**Full description for developers: `HANDOFF-15.md`.** Spec §88, §89.

- Part A, live: a tier card on Home under the Coin Balance card (Your tier / Next tier, the four tiers as one
  segmented bar, also in Earn's tier sheet); hexagon tier badges in the bar and on the tier labels (Earn's account
  field and sheet, the Coins label, now on a solid base); Home's balance card drops its tier label.
- Part B, behind the switch `CATALOG_STRATEGIC` (off): Home's rewards from `catalog_strategic`: a "Limited Sales" card
  of deals (struck price, % off, one countdown, progress, Earn N more, Trade X lots more on the highest-tier account),
  then More rewards (P2, P3, the earn coins card 3rd, an even last row).
- Files: `pages/dashboard.{js,css,html}`, `pages/trading-task.{js,css}`, `shared/components.{js,css}`,
  `shared/tiers.js`, `shared/data-source.js`, `shared/api-adapter.js`, `shared/tracking.js`, `shared/icons.svg`,
  `copy/{en,id,zh}.json`, `mock/dashboard.json`, `mock/api/loyalty-catalog-strategic{,-guest}.json`,
  `assets/images/tiers/*`, `TRACKING.md`, `tools/check-tracking.mjs`, `tools/build-data-contract.py`, `spec.md`.
- Part C, small fixes (spec §90): the header no longer grows when the page is pulled past the top; Earn's header pill
  follows the scroll smoothly; pull to refresh on Home, Earn and Coins (data refreshed in place); the Tada link is asked
  once at a time (locked while on its way and 1.5 s after). New file `shared/pull-refresh.js`.
- Part D, after the UAT build (spec §91): pull to refresh is the HSB app's own loader and motion (new
  `shared/pull-loader.js`, a copy of the app's file with its colours from the tokens; new tokens `--pull-dot`,
  `--pull-glow`); the bottom bar loses its glass lens and only the pill slides (`shared/nav-lens.js` removed).
- `DATA.md` changed (`catalog[]` on Home); `STATES.md` changed (4 tier states, 11 catalog states). 11 new copy keys.

## Handoff 14 — A trading account that was never funded (26 Nov 2026)

**Full description for developers: `HANDOFF-14.md`.** Spec §87.

- Earn: an eligible account with `activateTime = 0` (never funded) is tagged `Not active` and shows one card with
  `Deposit to account …` in place of the upgrade row and the trade button; its rates stay. The default account skips
  never-funded accounts when a funded one is on a tier. New event source `loyalty_deposit_click` `source=inactive`.
- Files: `pages/trading-task.js`, `pages/trading-task.css`, `shared/tiers.js`, `shared/api-adapter.js`,
  `copy/en.json`, `copy/id.json`, `copy/zh.json`, `mock/common.json`, `mock/trading-task.json`,
  `mock/api/tradingTask-get.json`, `TRACKING.md`, `tools/build-data-contract.py`, `spec.md`.
- `DATA.md` changed (`accounts[].active`); `STATES.md` changed (new state `account-inactive`). 4 new copy keys.

## Handoff 13 — Android: no glass, a plain rim, animations pause on scroll (19 Nov 2026)

**Full description for developers: `HANDOFF-13.md`.** Spec §86.

- Android still stuttered after handoff 12. No glass anywhere: the bottom bar and Close lay their colour over the page
  colour instead of blurring, the lens no longer refracts the screen (no SVG filters), the sheet scrim has no blur.
  The rim is one colour (the sweep's mean) drawn as a border, without a conic gradient or a mask. Looping animations
  pause while the page scrolls (new logic-timing token `--scroll-idle`, 150 ms).
- Files: `shared/components.css`, `shared/components.js`, `shared/nav.js`, `shared/nav-lens.js`, `shared/rim.js`,
  `tokens/tokens.json`, `tokens/tokens.css`, `spec.md`.
- `DATA.md` unchanged; `STATES.md` unchanged. Copy, events and states unchanged.

## Handoff 12 — Brand 2026 colours; glass only on the bottom bar; smoother pages (19 Nov 2026)

**Full description for developers: `HANDOFF-12.md`.** Spec §84, §85.

- Part A, token files only: `tokens/hsb-tokens.css` (the app's R3 file, hsb_app 01408f66), `tokens/tokens.json` and
  `tokens/tokens.css` (version 5.1). `tokens/hsb-rim.g.json` is unchanged. What users see: the new brand gradient on
  primary buttons (flat Volt in dark), a quiet neutral soft brand tint (the Redeem chip, selected chips), brand text
  `#546300`, and the new selected rim, focus ring and logo gradient. Surfaces, text, lines, status colours and Premium
  are unchanged.
- Part B, from the review of the UAT build: Earn's and Coins' tabs drop the lens; their selected pill takes the capsule
  token and slides (in the developer's build HeroUI's list fill was greying the pill). Glass only on the bottom bar: no
  blur on the header fade, the Today panel or the store's chips and dark cards. The bottom bar's lens refracts only while
  it shows and reads no layout per frame; the tour carousel and the rim stop redoing work. The tax line under reward prices is off (`PRICE_TAX_NOTE`;
  the developer's build: `NEXT_PUBLIC_PRICE_TAX_NOTE=false`). Files:
  `shared/components.css`, `shared/components.js` (new `mountTabs`), `shared/nav-lens.js` (`mountBarLens` removed),
  `shared/rim.js`, `shared/tour.js`, `pages/dashboard.js`, `pages/point-balance.js`, `pages/trading-task.js`,
  `pages/store.css`.
- `DATA.md` unchanged; `STATES.md` unchanged. Copy, events and states unchanged.

## Handoff 11 — The redesign on the app's design system, R3, and fit (18 Nov 2026)

**Full description for developers: `HANDOFF-11.md`.** Spec §80–§83.

- Events, intents, tour targets, states and navigation are unchanged. Data: `order/detail`'s `orderTime` is read.
  Copy: new key `rewards.taxNote`; `orders.date` reads "Order time".
- Home, Earn and Coins follow their approved designs on the app's R3 tokens: the two surfaces (light page `#F8F8FA`,
  box `#ECECEF`), the sweep rim on every neutral surface, one pressed model, Stolzl, the glass tab bar and lens, the
  centred page header, Earn's sky with the cup, rays and rewards, Coins' capsule tabs and history row.
- Reward detail and Redemption history keep their layout with the R3 surfaces and rim.
- Files: `tokens/` (new `hsb-tokens.css`, `hsb-rim.g.json`; `tokens.json` is now an alias layer), new
  `shared/tokens.js`, `shared/rim.js`, `shared/bubble.js`, `shared/sheet.js`, `shared/nav-lens.js`;
  `shared/components.css`, `components.js`, `nav.js`, `theme.js`, `tour.js`, the Home, Earn and Coins page files,
  `pages/*.html` (load `hsb-tokens.css`), new images under `assets/images/`, `tools/check-tokens.sh`,
  `tools/build-offline.py`. `DATA.md` unchanged; `STATES.md` unchanged.
- Fit (spec §82): every page fits widths down to 160 and the phone's large text; money and ids are never cut. New
  `shared/fit.js`; `shared/components.css` / `.js`, page CSS, `tokens/tokens.json` (probe tokens).
- No zoom in the webview (spec §83): `pages/*.html` viewport meta, `shared/base.css`.
- Home (spec §83): temporary "Prices exclude taxes and fees." under each reward card's price, one switch
  (`PRICE_TAX_NOTE`, `pages/dashboard.js`); `pages/dashboard.css`, `shared/fit.js`, `copy/*.json`.
- Redemption history (spec §83): the order time comes from `order/detail`'s `orderTime`; the row reads "Order time".
  `shared/api-adapter.js`, `mock/api/loyalty-orders-detail.json`, `copy/*.json`.

## Handoff 10 — Lots as traded, fixes from the review of handoffs 8 and 9 (28 Oct 2026)

**Full description for developers: `HANDOFF-10.md`.** Spec §78–§79.

- Lots show up to 2 decimals without trailing zeros (11.02, 0.01, 10), on Earn's Today card and in its history.
- "You traded" shows the lots actually traded today (`today.lots`), still rising after the daily maximum.
- Tier sheet: the amount deposited rounds down.
- Fixes for the developer from the review of the handoff 8 and 9 conversion: separate UAT and production Plan B
  switches, store tab events on the loading / error views, `<html lang>` before the first paint, locale state on the
  server, minor items (`HANDOFF-10.md` §4).
- Files: `shared/app.js`, `shared/api-adapter.js`, `pages/trading-task.js`, `mock/trading-task.json`,
  `mock/api/tradingTask-getHistory.json`, `tools/build-data-contract.py`. `DATA.md` changed (`today.lots`);
  `STATES.md` changed (Today state descriptions).

## Handoff 9 — Guests see Earn again, the way up to the highest tier reached (26 Oct 2026)

**Full description for developers: `HANDOFF-9.md`.** Spec §76–§77.

- The backend's guest trading-task endpoint and the tier fields are on UAT and accepted: guests get the Earn tab,
  the "Earn more coins" card and the 4-step tour back (handoff 8 §2 withdrawn).
- When an account's deposit already passes several tier thresholds, the upgrade row and the tier sheet name the
  highest one reached ("$50,000 of $5,000 deposited · already reach Platinum"), not the next one.
- Files: `shared/data-source.js`, `pages/trading-task.js`, `mock/api/check.mjs`, mock guest states,
  `mock/trading-task.json` (state `tier-reached-far`), back: `mock/api/guest-tradingTask-get.json`; `TRACKING.md`,
  `HANDOFF.md` notes. `DATA.md` unchanged; `STATES.md` changed.

## Handoff 8 — Three languages, a safe Plan B switch, fixes from the review (24 Oct 2026)

**Full description for developers: `HANDOFF-8.md`.** Spec §71–§75.

- The pages come in English, Indonesian and Chinese (Simplified), following the app's language; Indonesian numbers
  and dates (12.450, 19 Okt 2026), Chinese dates (2026年10月19日); times 14:12 everywhere. Reward names,
  descriptions and Terms stay as the backend sends them (Indonesian).
- Plan B switch in Firebase Remote Config: separate UAT and production, waits 3 s, keeps the last value fetched, and
  reads as on when a device has never fetched it (the launch runs Plan B).
- Guests have no trading task for now (no Earn tab, no "Earn more coins" card, a 3-step tour), until the backend's
  guest endpoint is on UAT.
- Reward Store and reward page: loading and error views, with Back always reachable.
- The coin balance shrinks to fit its column instead of running under Redeem.
- Fixes for the developer from the review of the handoff 7 conversion and the UAT check (`HANDOFF-8.md` §5).
- Files: new `copy/id.json`, `copy/zh.json`, `tools/check-copy.py`; changed `shared/app.js`, `shared/data-source.js`,
  `shared/components.js` / `.css`, `shared/store.js`, `shared/date-filter.js`, `pages/store.js`, `pages/reward.js`,
  `pages/redemptions.js`, `copy/en.json` (3 new keys), mock guest states; removed
  `mock/api/guest-tradingTask-get.json`. `DATA.md` unchanged; `STATES.md` changed (`big-balance`, store `loading` /
  `error`, guest descriptions).

## Handoff 7 — Reward Store (Plan B) and the /app/point API (23 Oct 2026)

**Full description for developers: `HANDOFF-7.md`.** Spec §59–§70.

- A browse-only Reward Store in the webview (Home Store and Categories tabs, one page per reward, Checkout "coming
  soon"), behind a switch `common.rewardStore` that is off by default (Plan B, if Tada is not ready).
- With the switch on, Redeem and reward cards open the store, and the recent activity shows coin entries only.
- Fixes for the developer from the review of the handoff 6 conversion: no mock data for real users, history paging,
  expiry rule, page parameters and page views in the single-page app (`HANDOFF-7.md` §10).
- Reward page: the balance bar's filled part is green (new token `--ui-progress-done`, spec §64).
- Images: reward pictures load lazily (the Categories tab fetched all ~50 at once); reward pictures re-encoded
  smaller; store icon resized (`HANDOFF-7.md` §7).
- Categories tab: a sort button at the end of the chips row (coins low to high / high to low; tap the chosen one again to undo; spec §63).
- The catalog sends every reward with `category`, `description`, `badge`, `showOnHome`.
- HSB's endpoints moved to `/app/point`, all POST, in the loyalty API's request envelope (`timestamp` required,
  `x-auth-key` on every call); guests send `clientId` 0; orders take `pageNo`; one order is `POST /app/point/order/detail`
  (Tada's order passed through, joined with its list row; field names to be checked once Tada is live). Settled after
  the backend's QA on UAT (`HANDOFF-7.md` §4, spec §65–§70).
- Redemption history: no amount when an order has no coin transaction yet, "Reward" when it has no item name, an
  "E-wallet top-up" label (`item_type` `ewallet`).
- `client_id` kept on every event of a signed-in user (`TRACKING.md`, spec §67).
- Events for the store: 4 new (38 in all), new parameters, `affordable` no longer sent for guests (`HANDOFF-7.md` §9).
  `DATA.md` and `STATES.md` changed (see `HANDOFF-7.md` §5).
- Files: new `pages/store.*`, `pages/reward.*`, `shared/store.js`, `mock/store.json`, images in `assets/images/store/`,
  `nav/` and `rewards/`; changed `shared/components.js`, `components.css` (`.option` / `.radio` moved from
  `pages/trading-task.css`), `icons.svg` (`sort`), `data-source.js`, `api-adapter.js`, `activity-feed.js`,
  `app.js`, `pages/dashboard.js`, `point-balance.js`, `redemptions.js`, every `mock/*.json`,
  `mock/api/loyalty-catalog*.json`, `mock/api/check.mjs`, `copy/en.json`, `tokens/`, `tools/check-tracking.mjs`,
  `HANDOFF.md`, `TRACKING.md`.

## Handoff 6 — phase 3, replaces handoff 5 (20 Oct 2026)

**Full description for developers: `HANDOFF-6.md`** (everything since handoff 4; exact changes in
`CHANGES-since-handoff-4.diff`). Spec §49–§58. Handoff 5 was sent but not converted: apply this one instead.

- Everything in handoff 5 below: rewards grid on Home, Redeem asks for KYC / first deposit first, recent activity card,
  account tiers on Earn, Redemption history, guest mode, taller sheets, tour fixes.
- Tier label next to "Coin Balance" on Home and Coins; Earn opens on the highest-tier account, and a pick is kept for
  the session. Tier colours are now tokens, one style for the four tiers.
- Sticky header: plain title at the top, a small pill once the page scrolls.
- Dark mode: a faint red sheen behind the bottom bar's Close.
- Recent activity: one-line messages centred.
- Events: 34 (12 new since handoff 4), reviewed screen by screen; `tools/check-tracking.mjs` in the package.
- `DATA.md` and `STATES.md` changed (see `HANDOFF-6.md` §11).

## Handoff 5 — phase 3: rewards on Home, account tiers, Redemption history, guest mode (20 Oct 2026)

**Sent but not converted; replaced by handoff 6** (`HANDOFF-6.md`; `HANDOFF-5.md` is not in the package). Spec §49–§53.

- Home: a rewards grid (with an "Earn more coins" card) replaces the Daily Trading card; a "Looking for something else?" card under it.
- Every Redeem asks users who still need KYC or a first deposit to do that first, in a bottom sheet.
- Recent activity card ("Trader … just redeemed / earned") on Home and Earn, from a new API; hidden when it has no data.
- Earn: account tier label, an upgrade row and a tier sheet with the deposit still needed and the rates of every tier.
- New page: Redemption history (list and order details), from Coins.
- Guest mode: the pages work without a token and ask the user to sign up or log in.
- Bottom sheets grow up to 80% of the screen; the tour skips the Coins tabs step for guests.
- Events: 31 (9 new). New intents for the app: `voucher`, `signup`, `login`; `deposit` carries an account and amount.
- `DATA.md` and `STATES.md` changed.

## Handoff 4 — fixes from the owner's manual test (14 Oct 2026)

**Full description for developers: `HANDOFF-4.md`.** Spec §48.

- Trade buttons open the market; `Open a trading account` opens KYC.
- Terms & Conditions opens in the bottom sheet inside the page (PDF viewer on Android).
- No text selection, long-press menu or link preview.
- The tapping finger stays above the next card.
- Coin glow drawn as a gradient, not a filter.
- Dates always show the year (replaces the handoff 3 rule).
- `DATA.md` and `STATES.md` unchanged.

## Handoff 3 — fixes from the QA with real UAT accounts (14 Oct 2026)

**Full description for developers: `HANDOFF-3.md`.** Spec §47.

- Delayed programme: no "after your first trade" line while coins wait.
- Singular wording: "1 day", "1 minute".
- Dates show the year when it is not the current year.
- Programme ended: only "This program has ended", nothing to tap, on Home and Earn.
- `DATA.md` unchanged. `STATES.md`: new Home state `ended`.

## Handoff 2 — UI changes, API mapping and event tracking (12 Oct 2026)

**Full description for developers: `HANDOFF-2.md`** (what changed since handoff 1, file by file, and the values to map from the API).

Summary:

- "How to start" on the Today card (Home and Earn) for users who still need KYC or a first deposit, with a finger that taps the button. Spec §39.
- `Terms & Conditions` text button under the rules on Earn; opens a PDF in a bottom sheet. Spec §40.
- Button wording: `Verify my account` / `Deposit now` (were `KYC to join` / `Deposit to join`).
- Rates belong to the selected trading account; users without an account see only `70–100 coins per lot` (no rates table, no `See rates`); new no-account card with `Open a trading account` (`data-intent="open-account"`). Spec §42. New preview state `no-account`.
- **Event tracking** (GTM → GA4): 22 events through `shared/tracking.js`; clicks tracked from `data-track` attributes. List in `TRACKING.md`. Spec §46.
- Loading placeholder, failed-to-load card with `Try again`, and 15-row pages with load-on-scroll on the Coins lists. Spec §44. New preview states `loading`, `error`, `more-error`.
- Coins history: one row per credit with its time, not merged; source labels; custom date ranges limited to 30 days. Spec §43.
- No pending coins anywhere; same-day crediting is the default; `Updates within 15 mins`. Spec §41. Preview states `has-pending` and `in-day` removed, `credited` and `delayed` added.
- Sample data: rates 70–100 coins per lot, daily maximum 2,000, all sample amounts rescaled.
- `DATA.md` and `STATES.md` changed: see `HANDOFF-2.md` §3 for the full list of fields and states added and removed.
- The programme fields `rateRange`, `termsUrl`, `minHoldSeconds` are on UAT (12 Oct 2026). Empty values are handled: `termsUrl` null, missing or `""` hides the Terms & Conditions button; `minHoldSeconds` = 0 hides the holding-time rule; `rateRange` null hides the rate range.
- **API mapping done:** `shared/api-adapter.js` (converter), `shared/data-source.js` (two sources; replace `request()` to go live), sample answers and a self-check in `mock/api/`. `?source=api` runs the pages on the samples. See `HANDOFF.md` §5 and `HANDOFF-2.md` §4.

## Handoff 1 — 7 Oct 2026

First handoff: display only, mock data, no API.

- Pages: Home (Dashboard), Earn (Daily Trading), Coins (Coin Balance), bottom bar, guided tour (5 steps).
- Data contract: `DATA.md` (first version). States: `STATES.md`.
- All data access is in `shared/data-source.js`; API mapping points are marked `API:` in the code (list in `HANDOFF.md` §5).
- Not wired: every button with `data-intent` (deeplinks, `HANDOFF.md` §6).
- Not in this phase: daily check-in card (present but off: `checkIn.enabled`), lot detail sheet (spec §18).
