# Handoff 19 — Missions (Newbie tasks), behind a switch that is off

**Who this is for:** developers (and their AI assistants) who have applied handoff 18. Everything not named here is
unchanged. Spec §95, §96, §97, §98, §99.

Exact line changes are in `CHANGES-since-handoff-18.diff` in the package.

## 0. The switch (spec §97)

Everything below ships behind one build setting, **off by default** (`MISSIONS` in `shared/data-source.js`; in your
build an env, as `CATALOG_STRATEGIC`). Off, the app is exactly as in handoff 18:

- no `newbieTask/get` call, `common.missions` is `false`;
- no shortcuts island on Home, no tabs on Earn, Earn's hero keeps the cup and its HOT badge;
- the bottom bar's Earn, Home's `Earn more coins` and the reward page's `Earn more` open Trade to Earn;
- a direct link to the Missions page goes to Home (same address parameters).

PREVIEW ONLY: `?state=missions` turns it on (Home, Earn); the Missions page always previews with it on, and links keep
it on (`PREVIEW_MISSIONS`, `shared/app.js` `href`).

## 1. Missions page (spec §96)

New page `pages/newbie.{html,js,css}` (route of your choice, e.g. `/missions`).

- Data: `newbieTask/get` (signed in) or `guest/newbieTask/get` with `clientGroup: "direct_client"` (signed out), read
  by `toNewbie` in `shared/api-adapter.js`, `newbieFromApi` in `shared/data-source.js`. Shape: `DATA.md`, page
  `newbie`. Mocks: `mock/newbie.json`, `mock/api/newbieTask-get.json`, `mock/api/guest-newbieTask-get.json`.
- Statuses as sent, never worked out: todo, processing, done, not_eligible, expired (no `clawed_back`: Newbie never
  takes coins back). An event or status not in those lists is left out.
- Vault banner, one card per task (3D art `assets/images/newbie/<event>.webp`), a reward box with the coins and the
  button or status, a finger on the next task, the coin expiry rule and `Terms & Conditions` (intent `terms`).
- `newbieTask` false: a "not available" message with a way back to Home.

## 2. Entry points (spec §96)

- **Earn's tabs** `Trade to Earn | Missions` (`earnTabs` in `shared/components.js`) are the header of Earn and of
  Missions while `common.missions` is true; each tab is a link to its page. `appHeader` takes `tabs`.
- **Where "go to Earn" lands** (`earnFile`, `missionsFirst`): Missions while the user has missions and no first
  deposit yet (`program.joinRequirement` not `none`, guests too), else Trade to Earn. Used by the bottom bar
  (`shared/nav.js`), Home's `Earn more coins` card and the reward page's `Earn more`. The HOT label sits on that tab,
  only while it is not the one open. The bottom bar keeps Earn while there are missions, even without a trading task.
- **Home's shortcuts island** (`earnLinks` in `pages/dashboard.js`): Trade to Earn (with a trading task) and Missions
  (with missions), right under the Coin Balance and its tier card, above check-in and the activity feed (spec §97,
  option B chosen by the product side). With the island between them, the activity feed keeps a section's gap from
  what is above it (`.balance + .activity` no longer applies).
- **Earn's hero** (switch on): the trading terminal art `assets/images/earn/trade-kv.webp`, no HOT badge.

## 3. Terms & Conditions (spec §95)

Opens in the app's own webview (intent `terms` with `data-url`) on Earn and Missions; the sheet and its CSS are gone.
Your build already does this: nothing to change.

## 4. Tracking

`page=missions`; `loyalty_card_click` `target=trade|missions` (the island); `loyalty_tab_click` `tab=trade|missions`;
`source=missions` on the KYC, deposit, sign-up and log-in clicks of the Missions page; `loyalty_terms_open` on
Missions too. `TRACKING.md`; `tools/check-tracking.mjs` has scenarios for each.

## 5. Data, states, copy, tokens

- `DATA.md`: `common.missions`, page `newbie`.
- `STATES.md`: Home and Earn `missions`, `no-missions`; Missions page states (`kyc-not-eligible` replaces the idea's
  `clawed-back`).
- Copy: `earn.tab.*`, `nb.*` (en, id, zh).
- Tokens: `size-banner-art`, `size-banner-min`, `size-banner-text-inset`.

## 6. Two trade tasks (Newbie Change 1, spec §98, added 14 Dec 2026)

- `tasks[].event` gains `first_trade_demo` and `first_trade_real`. The API sends the cards in the order signup,
  first_trade_demo, kyc, ftd, first_trade_real; draw them as sent. An event the admin turned off is not sent.
  `NEWBIE_EVENTS` in `shared/api-adapter.js` lists the five.
- `totalPoints` and `earnedPoints` are now added up by `toNewbie` from the tasks it keeps (all, and the done ones),
  not read from `totalPoint` / `earnedPoint`: those also count an event this version does not know, which the page
  leaves out.
- Buttons (`ACTION` in `pages/newbie.js`, now one function per event): the first demo trade shows `Trade`
  (`data-intent="trade"`); the first real trade shows the step still missing by `common.program.joinRequirement`:
  `Verify` (`kyc`), `Deposit` (`deposit`), else `Trade`. Signed out: `Log in`, as on the other cards.
- Art: `assets/images/newbie/first_trade_demo.webp` (a trading screen on a stand with a graduation cap: practice) and
  `first_trade_real.webp` (a coin with $ and candles: real money), 132×132 like the other three.
- Copy: `nb.task.first_trade_demo`, `nb.task.first_trade_real`, `nb.cta.trade` (en, id, zh).
- Tracking: `loyalty_trade_click` `source=missions` (`TRACKING.md`, new scenario in `tools/check-tracking.mjs`).
- Mocks: five tasks in the default and most states; new states `just-signed-up` and `no-trade-tasks`;
  `mock/api/newbieTask-get.json` and `guest-newbieTask-get.json` with the five events.

## 7. Which card a Missions click came from (spec §99, added 14 Dec 2026)

Every Missions card button carries `data-track-task="<event>"` (`pages/newbie.js`), so its click event has `task`:
`signup`, `first_trade_demo`, `kyc`, `ftd` or `first_trade_real`. `PARAMS` in `shared/tracking.js` gains `task`.
`TRACKING.md` and the scenarios of `tools/check-tracking.mjs` updated. GTM is set up on the product side.

## In your build

Applied in your code on branch `handoff-19` from `handoff-18` (package `hsb-loyalty-handoff-19`, on top of
`hsb-loyalty-handoff-18`): `6b65ab7` (handoff sync: copy, mocks with `newbie`, tokens, images `earn/trade-kv*` and
`newbie/*`; `scripts/mocks-split.mjs` splits `newbie`), `7088e6b` (the switch `NEXT_PUBLIC_MISSIONS` in
`config/env.ts`, off, and `.env.example`; `core/data-source/missions.ts`; `apiNewbie` and `toNewbie`; `common.missions`;
`core/missions` `earnFile`; `EarnTabs` and `AppHeader` `tabs`; Home's `EarnLinks`; Earn's header and hero art;
`/missions` with `features/Missions`; the bottom bar; unit tests, parity cases for Missions, Home and Earn, and the
tracking scenarios), `76b36a7` (docs map), `6e2bfae` and `5482a3b` (option B: the island under the balance and its
tier card, `earnLinks` decides whether check-in and the activity feed still join the balance). Then §6 (Newbie Change 1): `f187769` and `5d16522` (handoff sync: copy, mocks, the two pictures), `9e81bce` (`TNewbieEvent`, `NEWBIE_EVENTS`, `toNewbie` adds up the banner, `taskAction` with `joinRequirement`; unit tests, tracking scenario). Then §7: `dde6215` (handoff sync), `3f0965d` (`task` in `core/tracking` and on the Missions buttons). And `c1c0874` turns Missions on in `.env.uat` only (`NEXT_PUBLIC_MISSIONS=true`); `.env.prod` stays off. Checked: typecheck, eslint, stylelint, 1364 unit tests, 114 e2e (tracking scenarios included), parity 330/330
against the handoff pages and 330/330 in the app. The switch is on in `.env.uat` (`c1c0874`, the product side asked for it on 14 Dec 2026) and off in production.

## Checks

- `python3 tools/check-copy.py`, `node mock/api/check.mjs`, `sh tools/check-tokens.sh`, `node tools/check-tracking.mjs`.
- Switch off: Home and Earn as in handoff 18.
