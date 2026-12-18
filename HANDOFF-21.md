# Handoff 21 — Daily check-in, Earn's third tab, behind a switch that is off

**Who this is for:** developers (and their AI assistants) who have applied handoff 20. Everything not named here is
unchanged. Spec §101.

Exact line changes are in `CHANGES-since-handoff-20.diff` in the package.

With the switch off (as shipped), the user sees no change. Turn it on only when HSB's check-in campaign runs.

## 1. The switch and the tab

- New switch `CHECKIN` in `shared/data-source.js`, `false`. Off: no Daily check-in tab, no getList call, and
  `pages/checkin.html` opened directly goes to Earn (`trading-task.html`) with the same address parameters. (In the
  design pages, opening `checkin.html` or any `ck-…` state turns a PREVIEW ONLY switch on, so it can be reviewed.)
- On: Earn's tabs (`earnTabs` in `shared/components.js`) read **Trade to Earn · Missions · Daily check-in**. Missions
  is still there only while `common.missions`; with check-in on and no missions, Earn has two tabs (Trade to Earn ·
  Daily check-in) instead of its title. With three tabs the bar gets `tabs--three` (each tab as wide as its words).
- Whether the tab shows: `checkInTabShown(guest)` in `shared/data-source.js`, put on `common.checkInTab` by
  `load()` in `shared/app.js`. Signed in: getList, and the tab hides when it answers `display` 0 (a failed call keeps
  the tab, which then shows its error view). Guests: no call, the switch alone.
- The page: `pages/checkin.{html,js,css}`, the drawing and the effect in `shared/checkin.{js,css}` (Home has no
  check-in card, so the shared part is used by this page only; keep it split as it is so later rounds map file to
  file).

## 2. API

Not wired in the design code (`fetchCheckIn()` throws with `?source=api`); wire both in your API layer:

- `POST /pointSys/app/point/checkinTask/getList { clientId, timestamp }` → its `result` **as it is**: the shape is
  `checkIn` in `DATA.md` (page "Daily check-in"). The page works nothing out on the device: not "today", not the
  streak, not a missed day.
- `POST /pointSys/app/point/checkinTask/checkin { clientId, taskId, timestamp }` → `{ ok: true }` on
  `CHECKIN_SUCCESS`, else `{ ok: false, message }` (`sendCheckIn` in `shared/data-source.js`).
- Same prefix and authentication as the other point calls. Anything other than `success === true` is a failure.
- After pressing, getList is always called again and the card redrawn from it (`mountCheckIn` in
  `shared/checkin.js`). The coins of the celebration come from the new history row (checkin does not say how many).
- The coins' expiry and the T&C document come from getList too, from the task's config in CRM (Nemo, 18 Dec 2026;
  the backend is adding them): `display.pointExpirationType` (`days_after_claim` | `no_limit`),
  `display.pointExpirationWindow` (days, null with no_limit) and `display.termsUrl` (one PDF for all languages, null
  when none). How it works shows "Coins can be used for **N days** from the day you receive them" (key `nb.rule.expiry`)
  or "Coins from check-in do not expire" (`checkin.rule.noExpiry`, new); missing or null hides the line; no termsUrl
  (or "") hides Terms & Conditions. States `ck-no-expiry`, `ck-no-terms`.
- Do not read `status.checkins[].claimExpirationTime` as the coins' expiry: it is the claim deadline (a 2046 date when
  the claim period has no limit).

What is read (all in `checkInView`, `shared/checkin.js`): N = `config.cycles[0].days.length` (not fixed; 5, 7, 10;
longer chains wrap); each day's coins by `dayInCycle`, never by position; done days = `status.checkins` rows of
`today.cycle`; today = `today.dayInCycle`; the button only with `participateStatus` allow and `checkInState`
can_checkin; tomorrow's coins = the day after today's `dayInCycle`, Day 1 after the last; History = every row,
newest first by `checkinDate`, 10 rows; the expiry line and T&C from the three `display` fields above.

## 3. What the tab shows

- **The streak card**, dark in both themes (`data-mode="dark"` on the card: every token inside takes its dark value):
  the flame with the days in a row, the chain of N days with their coins (today marked, the last day the gift), one
  line saying what to do next, the button.
- Button: "Check in +X" (today's coins; the tour's finger keeps tapping it while it can be pressed) → "Checking in…"
  while sending → after a check-in a switched-off "Checked in today", and the line above it says "Come back tomorrow
  for +Y" (Y = the next day's coins; after the last day "Streak complete! Tomorrow a new streak starts with +Y").
  `completed`: one line "You've completed the check-in program", no button. `not_allow`: the button off, no reason
  (`participateNotAllowReason` is for logs).
- A failed check-in shows "Couldn't check in. Please try again." only if the redrawn card still has the button;
  ALREADY_CHECKIN redraws without a word.
- Under it **How it works / History**, one tabbed card as on Trade to Earn (`?tab=history` opens History). History
  ends with "All coin history" (Coins); empty: "No check-ins yet. They will show here."
- **Signed out:** a short intro and "Log in to check in" only (intent `login`); no chain, no coins.
- **Light mode, under the top bar:** a band in the page's own background (`--surface-page`) from the middle of the bar
  up to the top edge, so the dark card does not show through the status bar. No blur, no fade (Android). Dark mode:
  as on the other pages. `pages/checkin.css`, `[data-mode="light"] .app-header::before`.

## 4. The success moment

Full screen, built in `celebrate()` (`shared/checkin.js`) and `.ck-cel*` (`shared/checkin.css`). Every timing is an
Earn hero motion token (`--hsb-loyalty-earn-hero-*`); about 0 ms → 4 s:

1. The screen fades to dark; the closed gift lands at once in a soft glow, and fireworks burst round it at the same
   moment (5 small bursts of sharp orange needles).
2. "Check-in successful!" (one small line), then "You earned X coins".
3. When the words are in: the gift shakes, its lid flies off, coins big and small jump out, wide shafts of light rise
   straight up out of the box.
4. The dark fades and the coins fly into today's day on the chain. **Only now** does the day get its tick and the
   flame its new count (before that the card still shows the old state); one last burst of coins round the day ends
   it.

- Once the coins are out, a tap anywhere sends them on early. **Skip** (bottom right, or Escape) ends at once: the tick, the
  new count and the last burst still happen. Sends `loyalty_checkin_anim_skip`.
- On the last day (state `ck-last-can`) the coins fly into the gift on the chain.
- Reduced motion: no fireworks; everything appears at once instead of one after another.
- The gift is two images, `assets/images/checkin/gift-body.webp` and `gift-lid.webp` (new), preloaded when the page
  mounts. Nothing uses `backdrop-filter`.

## 5. States, copy, tracking

- New states (`mock/checkin.json`, all shared, listed in `STATES.md` under "Daily check-in"): `check-in` (switch on),
  `ck-checked`, `ck-last-can` (last day, not yet checked in), `ck-last`, `ck-reset`, `ck-new`, `ck-not-allow`,
  `ck-completed`, `ck-n5`, `ck-n10`, `ck-off`, `ck-fail`, `ck-error`, `ck-loading`, and `guest`. PREVIEW ONLY: in the
  mock a check-in adds today's row and is kept for the browser tab's session.
- Copy: new `earn.tab.checkin` and `checkin.*` keys (en, id, zh). Removed `checkin.title`, `checkin.subtitle` (the
  old Home card's). Kept `checkin.day`, `checkin.button`, `checkin.done`.
- Removed from Home: the preview-only check-in card (`checkInCard`, its CSS and the `checkIn` fields of
  `mock/dashboard.json`). If your code carries it, remove it too.
- Tracking (`TRACKING.md` §I): `loyalty_checkin_click` (source `earn`), `loyalty_checkin_anim_skip`,
  `loyalty_checkin_history_all`; page `checkin`; `loyalty_tab_click` gains tab `checkin` and the rules tabs
  `rules` / `history` on page `checkin`; `loyalty_terms_open` and `loyalty_login_click` (source `checkin`) as on Earn.
  `tools/check-tracking.mjs` has two new scenarios.

## In your build

Applied in your code on branch `handoff-21` from `uat` (`70c3871`), package `hsb-loyalty-handoff-21`. The switch
`NEXT_PUBLIC_CHECKIN` is off unless `true` and is not set in any environment file (`.env.example` only):

- Sync: `f71f3f7` (package into `handoff/`, copy, mocks, `generated/checkin.*`, `public/images/checkin/`).
- §1 Home: `67b5e83` (Home's preview check-in card, `TDashboardPage.checkIn` and Coin's `tiny` size removed).
- §1–§2 switch and API: `c1fadce` (`config/env.ts#checkin`; `core/data-source/checkin.ts`, `checkin-mock.ts`
  (PREVIEW ONLY), `api.ts#apiCheckIn`, `#apiSendCheckIn`, `useCheckIn`; `common.checkInTab` worked out in
  `useLoyaltyData`; `core/checkin#checkInView`).
- §2 Earn's tabs: `fcd2084` (`EarnTabs` third tab, `tabs--three`).
- §3–§4 the page and the moment: `02ddfae` (`app/(loyalty)/checkin`, `features/CheckIn`: `StreakSection`, `InfoSection`,
  `Celebration`, `CheckIn.module.css`).
- §5 tests: `c80887a` (e2e, parity, tracking scenarios); docs `ab26968`.
- Balance after a check-in: `64b3040` (`useCheckIn().send` asks for `common` again whatever the answer, so Home shows
  the new balance at once when the user goes back; reviewed with the Check-in Task session).
- Rules from getList: `d1f1a0f` (sync) and `3e9b823`: `checkInView` gains `expiryDays`, `noExpiry` and `termsUrl`
  from `display`; `InfoSection` reads them; `CHECKIN_RULES` and `TCheckInRules` are gone and the page data `checkin`
  is empty (`{}`).

Checked: typecheck, eslint and stylelint clean; 1462 unit tests (new: `checkInView` cases N 5/10, match by
`dayInCycle`, current cycle only, tomorrow incl. the wrap to Day 1, history newest first 10 rows, display 0, not_allow,
completed, retry only with the button, ALREADY_CHECKIN silent; expiry and T&C from `display`, "" as null; the API calls; the switch and the mock; the page); e2e
mobile 123/123 (new `e2e/checkin.spec.ts`: switch off, press → moment → Skip → tick and count, the moment played
through, ck-fail then retry, ck-off, reduced motion; three tracking scenarios); parity 381/381 against the handoff
pages and 381/381 in the app, every `ck-…` state, History, id, zh, light and dark, plus Earn with the tab.
Found on the way: in `ck-loading` the design page showed no bottom bar (`mountNav` waited behind getList); fixed in
`pages/checkin.js` (the bar is mounted first). Your app already showed it, so nothing to change on your side.

## Checks

- Switch off: Earn as in handoff 20 (two tabs with missions, the title without); `/checkin` goes to Earn.
- Switch on, signed in: three tabs; `display` 0 → no tab. Press Check in: the moment plays, the tick and count change
  only when the coins land; Skip ends it with the tick. getList after a failed check-in: "Please try again" only when
  the button is still there.
- N = 5 and N = 10 (`ck-n5`, `ck-n10`): the chain fits 360 px, the last day still the gift. id copy at 360 px.
- Light and dark; the light band under the top bar while scrolling.
