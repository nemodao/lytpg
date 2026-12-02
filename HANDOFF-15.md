# Handoff 15 — Tier card on Home, tier badges, and Home's catalog in three parts

**Who this is for:** developers (and their AI assistants) who have applied handoff 14. Everything not named here is
unchanged. Spec §88 and §89.

Exact line changes are in `CHANGES-since-handoff-14.diff` in the package.

Two parts ship together:

- **Part A (spec §88), live on deploy:** a tier card on Home under the Coin Balance card, the four tiers as one
  segmented bar (also in Earn's tier sheet), and tier badges.
- **Part B (spec §89), behind a switch, off:** Home's rewards from the new endpoint `catalog_strategic`: a sale card of
  deals, then More rewards. It stays off until the endpoint is live and tested; then HSB turns it on.

## A1. Tier card on Home (spec §88)

Under the Coin Balance card (`shared/components.js` `tierCard`, rendered by `pages/dashboard.js`):

- One line: `Your tier` + the tier's name on the left; `Next tier` + its name (brand colour) on the right, or
  `Top tier` on Platinum (copy `tierCard.current`, `tierCard.next`, `tierCard.top`).
- Under it the four tiers as one segmented bar (`tierLadder`, `<ol class="tierbar">`): every segment has its tier's
  badge and name; tiers below the account's are filled with the brand; the account's tier is a taller raised block with
  a gradient and a darker lime edge (gold on Premium); later tiers stay on the grey track. The done tier next to the
  block runs on under it, so its rounded corner leaves no gap. Columns size to their content (no name is cut at 360px).
- Next tier: shared `targetTier` (`shared/tiers.js`), the rule Earn already uses (§76).
- Shown under the same conditions as the tier label on the balance (§55): not for guests, without a trading task, once
  the programme ended, before the first deposit, or when the account is on no tier.
- Tapping it opens Earn on the account field (`trading-task.html?focus=account`), event `loyalty_card_click`
  `target=tier` with `tier`.
- Home's Coin Balance card no longer shows the tier label (the card says it). The Coins page keeps its label.

Earn's tier sheet uses the same `tierLadder` in place of the old dot stepper.

## A2. Tier badges

New images `assets/images/tiers/{micro,standard,vip,platinum}.webp` (hexagons, 60px tall, width auto). Shown:

- in the tier bar on every tier, before the name: 16px on the account's tier, 14px on the others;
- in the tier labels (16px): Earn's account field and account sheet ("Choose account"), and the Coins card's label,
  which now has a solid base (its see-through tint let the card's border show through).

`shared/components.js` `tierIcon(key)`.

## B1. The endpoint (spec §89)

`POST {host}/pointSys/app/point/catalog_strategic`, same envelope and headers as `/catalog`:

| | Body |
|---|---|
| Signed in | `{ clientId, timestamp }` (the backend reads the user's group itself) |
| Guest | `{ clientId: 0, timestamp, clientGroup: "direct_client" }` (no token; HSB's public catalogue) |

Answer `{ success, result: { rewards: [...] } }`. Each reward has the `/catalog` fields (`id`, `name`, `points`,
`image` as a full URL, `category`, `badge`, `showOnHome`, …) plus:

- `section`: `"p1"` (deals, up to 4), `"p2"` (pricier, up to 6), `"p3"` (cheaper, up to 4); any other value is dropped;
- P1: `discountPct` (whole %), `originalPoints` (the struck price, above `points`), `discountExpiration` (UTC ISO,
  the same on every P1 item: one countdown). P2 and P3 carry the same three fields as `null` (not left out): test the
  value, not the key.

`image` and `badge` can be empty strings (no picture, no badge). `points` is the real price. The backend sends P1, P2,
P3 in that order and orders each part itself: keep the order.
It sends no lots, coins short or progress: the page computes them. An empty `rewards` is an answer, not an error.

**`timestamp` in whole seconds.** Checked live on UAT (2 Dec 2026): `catalog_strategic` answers HTTP 400 to a timestamp
with a fraction (`Date.now() / 1000`), which the older endpoints accept. Send `Math.floor(Date.now() / 1000)` on every
call. Sample answers:
`mock/api/loyalty-catalog-strategic.json`, `…-guest.json`. Adapter `shared/api-adapter.js` `toStrategicRewards`;
data contract `DATA.md` `catalog[]` (Home).

## B2. The switch

`shared/data-source.js` `CATALOG_STRATEGIC` (false). False: Home is exactly as today (`/catalog`, flat grid). True:
Home asks only `catalog_strategic` and shows the parts below. Make it a build setting (env) in your app, off by
default; it is turned on once the endpoint is live and tested. No second Home is kept: once on, `/catalog` stays only
for the Reward Store and partners.

## B3. Home with the switch on

**Sale card (P1, the deals)**, `pages/dashboard.js` `catalogHtml`, `dealCard`, `saleWord`, `fitSaleWord`,
`curveSale`; CSS `pages/dashboard.css` (`.sale*`, `.deal*`):

- A large card in the HOT label's colours. Its title `catalog.deals.title` ("Limited Sales") is drawn in SVG as a
  sticker: yellow gradient, thick deep-red outline with round joins, a hard shadow, set on an arch, with a lightning
  bolt in a gap of the words (two words: between them; three or more: after the first; no spaces, as in Chinese: in the
  middle of the characters). The drawing is scaled to the card's width (at most 1.5×), half of it stands above the
  card: the card's top edge runs through the middle of the letters and bends with the arch (the card's background is
  clipped to the same curve). Keep it as SVG: a CSS text-stroke spikes at the corners of M and A.
- Under the title, a white pill with one countdown for all deals: `catalog.deals.ends` ("Ends in {time}"), time
  `4d 09:24:56` (`catalog.countdown.days`) or `09:24:56` under a day. Ticks every second.
- Deal cards, two per row; an odd last one takes the whole row with its picture on the left. Each card is a torn
  ticket (shallow round bites along the top edge only). On the picture `−15%` (`catalog.off`, 16px); the name; the real
  price with the struck `originalPoints` beside it.
- Balance below the price: a progress bar (balance ÷ price, 0–100%, amber to red), `Earn N more` (`catalog.earnMore`,
  N = price − balance) and a strong button **Trade X lots more** (`catalog.trade`): X = N ÷ coins per lot of the first
  rate row of the user's eligible account on the highest tier, rounded **up** to 0.01 (shared `topAccount`). The button
  opens Earn on that same account (keep it for the session as a choice made on Earn, §55), never a lower one, so the
  rate matches the lots. Event `loyalty_card_click` `target=deal` with `tier`. Without lots (guests, users who need KYC
  or a first deposit, no eligible account on the four tiers): `Start earning`, to Earn as it opens, no `tier`. No button
  without a trading task or once the programme ended.
- Balance covers the price: the soft Redeem button of the reward cards in place of the bar and the text (the deal keeps
  its % off, struck price and countdown). Tapping the card or Redeem: as a reward card today.
- The countdown reaches zero: the deals turn into plain reward cards under `Redeem coins for rewards`, without the sale
  card, and Home asks `catalog_strategic` once more; the backend answers with new deals. If they still end in the past
  (the phone's clock is off), they stay plain: no further call.

**More rewards (P2, then P3)**: title `catalog.more.title`, `See all` (to the rewards, as `Explore all rewards`), the
usual reward cards in the order sent, the "earn coins" card in the 3rd cell (with a trading task), and the last row
always holds two cards: a reward left alone on it is not shown. The Explore card stays under it.

**Empty answer:** no rewards sections (the Explore card stays). **Failed call:** an error in the rewards section only
(`catalog.error.title`, `error.body`, Try again asks `catalog_strategic` again); balance, tier card and activity stay;
never the flat grid instead.

## B4. Copy, events, states

- New copy keys (en / id / zh): `tierCard.current`, `tierCard.next`, `tierCard.top`, `catalog.deals.title`,
  `catalog.deals.ends`, `catalog.countdown.days`, `catalog.off`, `catalog.earnMore`, `catalog.trade`,
  `catalog.more.title`, `catalog.error.title`.
- `TRACKING.md`: `loyalty_card_click` `target=tier` and `target=deal`; `loyalty_reward_click` gains `part`
  (`p1` | `p2` | `p3`, catalog on only); `loyalty_rewards_view` counts the rewards shown and `has_earn_card`.
- `STATES.md`: Home states `tier-micro`, `tier-standard`, `tier-reached`, `tier-unknown`; and, catalog on (any of them
  turns the switch on in the preview), `catalog`, `catalog-p1-1`, `catalog-p1-2`, `catalog-p1-3`, `catalog-afford`,
  `catalog-ending`, `catalog-more-even`, `catalog-no-p1`, `catalog-empty`, `catalog-error`, `catalog-guest`.
- `DATA.md`: `catalog[]` on Home.

## C. Small fixes (spec §90)

1. **Header at the top:** `shared/components.js` `watchHeader` clamps the scroll at 0 before working out `--p` and
   `--f`: pulled past the top (iOS bounce, `scrollY < 0`) the title keeps its resting size instead of growing.
2. **Earn's header pill:** it jittered while scrolling in your build. Cause, found in your code:
   `core/r3/scroll-pause.ts` read `--scroll-idle` with `parseFloat`, but the built CSS writes `150ms` as `.15s`, so the
   idle time was 0.15 ms and `html[data-scrolling]` came and went on every scroll event (182 times in one swipe). Each
   toggle restyled the page and paused and restarted every looping animation; on Earn (the hero's animations) the main
   thread fell behind and the pill shook. Read the token in ms or s (`cssMs`). Home had the same cost and gets the fix.
3. **Pull to refresh** on Home, Earn and Coins: the loader and its motion are replaced by the HSB app's (D1 below).
   What stays: not while a sheet is open; **in the app, revalidate every request of the page in place (SWR), do not
   reload the document** (the token lives in memory only, and a reload can land on Loyalty's first page); same page,
   tab, state and chosen account afterwards.
4. **Tada link asked once at a time:** wherever a tap leads to Tada (`redeem`, `reward` intents: Redeem, reward cards,
   deals, See all, Explore), the `redeem/session` call is locked while one is on its way and for 1.5 s after the Tada
   page opened; taps during the lock do nothing (no call, no second webview). A failed call frees the lock at once.
   Lock the call, not the buttons, so every way in shares it.

## D. After the UAT build (spec §91, 2 Dec 2026)

1. **Pull to refresh as in the HSB app.** The loader is the app's own file, copied as `shared/pull-loader.js`
   (`HsbPullLoader`: canvas drawing of the H logo, the pixel burst and the turns; the app's Flutter port follows the
   same file). Two changes from it: an ES module, and its colours come from the tokens (`--logo-stop-1..3`, new
   `--pull-dot` and `--pull-glow`, each for light, dark and Premium). Copy it as it is; do not redraw it.
   `shared/pull-refresh.js` is the gesture host, a port of the app's: at the top of the page, after 8px of finger
   travel (1.4 times more down than sideways), the whole page (`#app`) moves down by `150 · (1 − e^(−d/150))`, and the
   loader draws in a box (`.pull-refresh`) from the top safe area to the page. Each frame: `loader.step(dt)`,
   `loader.render()`, and once the finger is up the page's offset is `loader.offset()`. Let go at `armY` (72) or more:
   `loader.release(true)`, run the refresh, then `loader.done()` (the logo turns until then); less: `release(false)`.
   When the loader is idle again, remove it. The move that belongs to the pull is `preventDefault`ed (no native bounce
   on top of it). Gesture numbers from the tokens `--hsb-pull-gesture-band`, `-slop`, `-vertical-ratio`. The round
   chip, `.pull-refresh__chip` and the token `--pull-refresh-settle` are gone. **In the app:** `onRefresh` is the
   in-place revalidation of part C3 (a promise that resolves when the requests are back).
2. **Bottom bar without the lens.** `shared/nav-lens.js` is gone, with the lens markup (`.nav__lens`, `.nav__mag`,
   `.nav__lrow`, `.nav__hole`) and its CSS. A tap marks the tab at once (`aria-current`, colour, selected artwork) and
   the pill (`.nav__sel`) slides to it with the switch motion (`--hsb-motion-switch-move-dur` / `-ease`, as Earn's and
   Coins' tabs); here the page then changes once it has arrived. **In the app** the bar stays mounted: mark the tapped
   tab at once and route; the pill's CSS transition does the rest. Exit keeps its press (bubble).

## In your build

Applied in your code on branch `handoff-15` from `uat` (`hsb-loyalty-handoff-15`): sync commits `daad8da`, `5552af3`;
part A `3d9912e`, `25dbaca`; part B `14ae7c9`, `a5bd356`, `496774d`, `95f6db3`; part C `6a23b12` (header), `187d619`
(scroll pause, Earn jitter), `e2efbef` (pull to refresh, `components/organisms/PullRefresh`, SWR revalidate of the
mounted requests), `2c51258` (Tada lock, `core/webview/redeem-lock.ts`); docs `2b88e28`, `39b141a`; kit and test fixes
`e0d42da`, `c70db0b`; after the live API check (2 Dec) `025ef91` (whole-second timestamp), `973c0e8` (tests on the
live answer's shape), `d1d781a` (sync); part D (on top of what is on UAT) `fce43c7` (sync), `b84c7e7` (pull to
refresh: `core/pull/pull-loader.js` copied as it is, `components/organisms/PullRefresh` the gesture host), `8879cf2`
(bottom bar: `core/r3/lens.ts` removed, the pill slides), `6813d5b` (api test on Node 22), `212700f` (docs). The switch
is `NEXT_PUBLIC_CATALOG_STRATEGIC` (off unless exactly `true`). Checked after part D: lint, lint:css, typecheck,
tokens:check, 1273 unit tests, 104 e2e, parity 283/283 (twice).

## Checks

1. Part A, UAT: Home shows the tier card for a funded client on a tier, with the right next tier; Micro and Platinum
   ends rounded; tapping opens Earn on the account field. Earn's tier sheet shows the same bar. Badges on Earn's account
   field, account sheet, and the Coins label. Light and dark; en, id, zh; 360 and 402 wide.
2. Part B, once the endpoint is live, switch on: a client below a deal's price sees the sale card, the countdown,
   `Trade X lots more` with X matching the highest-tier account's best rate, and Earn opens on that account; a client
   above a price sees Redeem; a guest sees `Start earning`; More rewards keeps the order and an even last row; the
   countdown at zero brings new deals; with the endpoint failing, only the rewards section shows the error.
