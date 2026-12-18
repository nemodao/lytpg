# Loyalty Program UI — Phase 1 Spec

> **How to read this spec.** Sections 1–8 are the original brief. Sections 9 onwards are decisions taken during design, in date order; when two sections disagree, **the later one wins**. Main overrides: number format (§2 → comma thousands, dot decimals); "points" are now **coins** in all on-screen text (§32); the `locked`/KYC state is gone (§24, replacing §9, §14, §23 locked parts); Point Balance tabs (§5.2 → §17); the lot detail sheet is out of this phase (§18); no back buttons (§29); the Daily Trading card is the pale theme card, not yellow (§37); fully used lots now show on Coin Balance (§17 → §36). Current states: [STATES.md](STATES.md).

Goal of this spec: build a good-looking, content-correct mobile UI where every state can be previewed. This is NOT a technical/dev handoff document.

## 1. Context

Users earn points by completing tasks (phase 1: trading only) and redeem points for rewards through a partner (Tada). Rewards are redeemed inside Tada's own webview — we only show the "Redeem" button.

Phase 1 has 3 pages:
1. **Dashboard** — overview
2. **Trading Task** — rules, today's progress, history
3. **Point Balance** — balance details and history

## 2. General rules

- Mobile only, 375px width, runs inside an in-app webview. Respect safe areas.
- Use only values from `tokens.css`. No hard-coded colors, fonts, spacing or radius.
- All sample data lives in `mock/*.json`, never hard-coded in HTML.
- Each page must allow switching between its states for preview (e.g. `?state=capped`).
- Times are shown in WIB (GMT+7). Days reset at 00:00 WIB.
- Numbers use a comma for thousands and a dot for decimals: `12,450`, `3.5` (changed 2 Oct 2026; previously Indonesian format).
- Copy below is a draft in English. Final UI language is TBD — keep all text in one place so it can be swapped later.
- If something is not covered here, ask. Do not invent features.

## 3. Dashboard

Blocks, top to bottom:

**3.1 Balance card**
- Available balance: `12,450 points`
- Pending line: `+850 pending`
- Expiry warning (only when points expire within 7 days): `1,200 points expire on 12 Oct`
- Button: `Redeem`
- Tapping the card opens Point Balance.

**3.2 Trading task card**
- Title: `Daily Trading`
- Today: `3.5 lots · 2,100 points`
- Small text: `Updated 14:35 · refreshes every 5 min`
- Button: `Trade now`
- Tapping the card opens Trading Task.
- Design it as one item of a task list (more task types will come later), but make it feel prominent since it is the only task now.

**3.3 Rewards banner**
- A carousel of reward images (vouchers, gadgets, e-wallet credit). No point prices shown.
- Should look premium and enticing.

**States**
- `default`
- `has-pending` / `no-pending`
- `expiring` (expiry warning visible)
- `locked` — user hasn't completed KYC: task card replaced by `Complete KYC to unlock rewards` + button
- `capped` — task card shows `You've earned today's max points. Come back tomorrow!`
- `empty` — new user, 0 points, no activity

## 4. Trading Task

Blocks, top to bottom:

**4.1 Header**
- Title: `Daily Trading`

**4.2 Today's progress**
- Lots traded today: `3.5 lots`
- Points today: `2,100 points`
- Status line, one of:
  - `Pending · will be credited on 15 Oct, 01:00 WIB`
  - `Credited to your balance`
- `Updated 14:35 · refreshes every 5 min`
- No progress bar. Do not show the daily max as a goal.

**4.3 Account selector + earning rates**
- Summary line: `2 of 3 accounts are eligible`
- Selector opens a bottom sheet listing accounts:
  - Eligible accounts first: `50000234` with `Eligible` badge
  - Ineligible accounts greyed out: `50000871` with `Not eligible` badge; selecting one shows `This account is not part of the program.`
  - If the user has only 1 account, show a static label, no selector.
- Rates table for the selected account:
  - `Forex — 5 pts / lot`
  - `Metal — 10 pts / lot`
  - `Indices — 3 pts / lot`
  - `Other symbols — 1 pt / lot` (hide row if 0)
- Above the rates: `Trade with this account and earn points on every lot you trade. Rates depend on the symbol group:`. Below them: `Small trades earn too, even 0.01 lot earns points at the same rate.`
- Rates are per symbol group only. Per-symbol rates are not set at this stage.
- Rate values show the coin icon instead of `pts` (`[coin] 5 / lot`). No chevron on the rows.

**4.4 Trade button** (sits inside the trading account card, below the rates; the rates list is framed in its own inner card)
- `Trade with account 50000234`
- If the selected account is not eligible: `Switch to an eligible account`

**4.5 How it works (rules)**
Short, scannable list:
- Hold each position at least **3 minutes** — shorter trades earn 0 points.
- Points are credited **3 days** after the trading day.
- Points expire **30 days** after being credited.
- A new earning day starts every day at 00:00 WIB. Your earned points are kept.
- Max **10,000 points per day**.

**4.6 History**
- One row per day: date with the year (`13 Oct 2026`), then `4.2 lots` and `[coin] 2,520` in fixed columns so they line up down the list, plus a status badge (`Pending` / `Credited`).
- On capped days, `Reached Max Points` is written next to the points in a light highlight colour (no separate badge).
- Rows do not expand: there is no per-deal report.
- Time filter above the list (chips): `Last 7 days` (default), `Last 30 days`, `Custom`. `Custom` opens a bottom sheet with a date-range calendar (review mockup G5); future days cannot be picked. After applying, the chip shows the chosen range (`1 Oct – 10 Oct`). If no day falls in the range: `No trading days in this period.`

**States**
- `default` (pending mode, points credited after 3 days)
- `in-day` (points credited during the day)
- `capped` — progress shows `You've earned today's max points. Come back tomorrow!`; button text changes to plain `Trade now` (no "earn points" wording anywhere)
- `ineligible-selected`
- `single-account`
- `no-trades-today` — friendly empty state + trade button
- `ended` — program ended: `This program has ended. Pending points will still be credited.` History still visible, no trade button
- `locked` — KYC not completed

## 5. Point Balance

Blocks, top to bottom:

**5.1 Header**
- Available balance: `12,450 points`
- `+850 pending`
- Expiry warning (within 7 days): `1,200 points expire on 12 Oct`
- Button: `Redeem`

**5.2 Tabs** (superseded by §17: `Available` | `Expired` | `History`)

**My points**
- Note at top: `Points expiring soonest are used first.`
- Pending items on top: `Trading · 13 Oct · 850 points · Pending, credited 16 Oct`
- Then active items sorted by expiry (soonest first):
  `Trading · 10 Oct · 1,200 / 2,000 left · Expires 9 Nov`
- Toggle: `Show used & expired` reveals items that are fully used or expired (greyed).

**History**
- Grouped by date, newest first. Row types:
  - Earned: `Trading 12 Oct · +2,520`
  - Earning in progress: `Trading today · +2,100 · Earning`
  - Redeemed: `Redeemed reward · −5,000` (reward name: TODO, show generic for now)
  - Refunded: `Refund · +5,000`
  - Expired: `Expired · −300`
  - Adjusted: `Adjustment · +100` (reason: TODO)

**States**
- `default`
- `expiring`
- `no-pending`
- `empty` — 0 points: friendly empty state pointing to the Trading Task
- `all-expired` — balance 0 but has history

## 6. Navigation

- Dashboard → Trading Task (tap task card)
- Dashboard → Point Balance (tap balance card)
- `Redeem` → opens Tada (out of scope; just a button)
- `Trade` buttons → open the app's trading screen (out of scope; just a button)
- Sub-pages are reached through the bottom navigation (§19); they have no back button.

## 7. Never show

- Points the user lost due to the daily max (only show the points actually earned)
- Cash value of points
- Internal account group names (use display names like `Standard`, `Mini`)
- Blacklist status

## 8. TODO (leave placeholders, don't invent)

- Reward name/image in redeem history
- Reason text for manual adjustments
- Expiry warning threshold (7 days is temporary)
- Final UI language

## 9. Clarifications (decided 1 Oct 2026)

- **States combine.** `?state=` accepts a comma-separated list, e.g. `?state=expiring,no-pending`. Every page also has a small floating state switcher panel (preview only, easy to remove).
- **Theme.** Follow the device setting by default; `?theme=dark|light` overrides it.
- **Locked (KYC not done).**
  - Dashboard balance card: show 0 points; hide the pending line, the expiry line and the Redeem button.
  - KYC button text: `Complete verification`.
  - Point Balance is still reachable; it shows its `empty` state.
  - Trading Task: show the rules and rates; replace the trade button with `Complete verification`.
- **Reward images.** Neutral placeholders with one consistent aspect ratio until real images are generated.
- **Fonts.** Bundled locally (woff2, Latin subset). No Google Fonts.
- **In-day mode.**
  - Today's history row shows `Earning` and becomes `Credited` after the day closes. Past days show `Credited`.
  - The credit rule line becomes: `Points are credited to your balance throughout the day (every 5 min).`

## 10. Dashboard layout (wireframe, 2 Oct 2026)

The Dashboard follows the wireframe `Frame 1 (1).pdf`, which replaces the block layout in §3 where they differ:

- Header with a back button and the title `HSB Loyalty`.
- Balance block: icon, `Point Balance` label, balance, pending line; on the right a `Details` link and the `Redeem` button; expiry banner underneath.
- Daily Trading card: icon overlapping the top-left corner, title, `Details` link, a one-line description; an inner panel with `Today`, `You traded`, `Points earned` and the update note; a countdown to the daily reset; a centred `Trade Now` button.
- Rewards: title and subtitle, then a mosaic of three tiles (one tall tile on the left, two stacked on the right) instead of a carousel.

Data rules in §2 and §3 (number format, refresh interval, expiry wording, states) still apply until decided otherwise.

## 11. Refresh interval (decided 2 Oct 2026)

Data refreshes every **30 minutes** everywhere. This replaces every "5 min" in §3.2, §4.2 and §9 (including the in-day rule line, now "every 30 min"). On the Dashboard the note reads `Update every 30 mins` and sits on the `Today` row.

## 12. Expiry warning (decided 2 Oct 2026)

The warning reads `1,200 points expire within 10 days`: the window is **10 days** (replaces the temporary 7 days in §3.1, §5.1 and §8).

## 13. Dashboard design decisions (final, 2 Oct 2026)

- Daily Trading card: vivid **yellow** blend; trophy icon: **purple** cup.
- Redeem button (balance): **mono** (black in light, white in dark), small, with gift icon.
- Point coin: **round** coin.
- Reward tiles: vivid **pink** blend, with a small glass Redeem button on each tile.
- A dashed divider sits between the balance block and the Daily Trading card.

## 14. Locked state on the Dashboard (decided 2 Oct 2026)

Replaces the Dashboard lines of §9 "Locked":

- The Redeem buttons stay visible when locked: the one beside the balance and the small one on each reward tile.
- The balance still shows 0 points, with the pending and expiry lines hidden.
- The task card is the Daily Trading card style (yellow blend) with the cup centred inside, the text `Complete KYC to unlock rewards` and the button `Complete verification`. No title.

## 15. Trading Task changes (decided 2 Oct 2026)

- No program period in the header: the `Ends in … days` line and the program end date setting are removed.
- Accounts are shown by account number only, with no account type name.
- The `Trade with account …` / `Switch to an eligible account` button sits inside the trading account card.
- Earning rates are shown per symbol group only; per-symbol rates come later if needed.
- `How it works` and `History` share one card, switched by segmented tabs (review mockup D4, option 1). `How it works` is shown first.
- Header matches the Dashboard: round back button and centred title.
- Today's progress uses the Dashboard's Today panel on the vivid yellow blend: `Today` + `Update every 30 mins`, `You traded` / `Points earned` (with the coin), the purple cup centred above the card (outside it) as the programme's icon, and a footer line carrying the credit status, the capped message, or the no-trades hint.
- Behind the top of the page: a dark sky that ends in a clean edge halfway down the Today card (no fade). The sky is identical in light and dark mode.
- A "HOT" badge floats at the cup's top-right in the hero: at the top of its drift it is clear of the cup, at the bottom it covers the corner of the rim (no motion when the device prefers reduced motion).
- Sky (final): diagonal light streaks in the theme blue; the cup has one wide dark shadow.
- The reset rule reads: `A new earning day starts every day at 00:00 WIB. Your earned points are kept.`

## 16. Point Balance changes (decided 2 Oct 2026)

- Header matches the other two pages: round back button and centred title.
- The balance card uses the pale theme card and carries the same content as the Dashboard's balance block: coin, `Point Balance`, the number, pending, the mono `Redeem` button with the gift icon, and the expiry warning.
- Active items show two right-aligned lines, `Earned 2,000` over `Remain 1,200` (replaces `1,200 / 2,000 left`); the words and the earned number are lighter; only the remaining number is in the main text colour. The remaining number is followed by the coin icon.
- Pending items show the coin icon followed by the number (`[coin] 850`) instead of `850 points`.
- Used and expired items (under `Show used & expired`) show the same `Earned` / `Remain` lines as active items. Their coin icon is muted like the text. An expired item can have `Remain` above 0: the points that were still unspent when it expired.

## 17. Point Balance tabs (decided 2 Oct 2026, replaces §5.2 and the item rules in §16)

Three tabs side by side, no nested tabs: `Available` | `Expired` | `History`. Default: `Available`.

**Available**
- Everything is shown: no filter, no paging.
- Order: earning and pending items first, then active lots, soonest expiry first.
- Each row: source · date earned, expiry underneath, and on the right `Earned 2,000` over `Remain [coin] 1,200`. Earning and pending rows show the amount with the coin and a badge.
- Lots expiring within the warning window (`expiryWarningDays`, 10 days) are highlighted: the expiry line turns red with a clock icon.
- Note at the top: `Points expiring soonest are used first.`
- The `Show used & expired` toggle is removed.
- No active, pending or earning items: an empty state inviting the user to the Trading Task.

**Expired**
- Only lots that expired with points still unspent.
- Time filter by expiry date, the same as the Trading Task history: `Last 7 days` (default), `Last 30 days`, `Custom` (date-range calendar).
- Each row: source · date earned, `Expired 4 Oct` underneath, and on the right `Earned 2,000` over `Expired [coin] 300`.
- Empty: `No expired points in this period.`

**History**
- Every movement in or out, newest first, grouped by date, with the same time filter (`Last 7 days` by default). Empty: `No activity in this period.`

**Rules**
- A fully used lot (nothing expired) appears in neither `Available` nor `Expired`; it is only visible through its redemption rows in `History`. *(Replaced by §36.)*
- State `all-expired`: `Available` is empty with the invitation; `Expired` has data.

## 18. Lot detail bottom sheet (not in this stage)

A bottom sheet with the details of one lot was built and then removed on 2 Oct 2026: it is out of scope for this stage. Rows in `Available` and `Expired` are not tappable.

## 19. Bottom navigation (decided 2 Oct 2026)

A floating bar shared by all three pages: `[ Exit ]   [ Home | Earn | Points ]`.

- `Exit` is a separate block with the X icon only (no label), drawn in red with a slightly heavier stroke, with a clear gap before the tab block. It runs flush to the left screen edge (square on that side, rounded on the right); the tab block keeps its margin from the right edge. It leaves the webview (placeholder handler for now).
- Tabs: `Home` (Dashboard), `Earn` (Trading Task), `Points` (Point Balance), each with an icon and a label. The current tab is highlighted.
- The bar floats: it keeps a gap from the left and right edges and from the bottom (`safe-area-inset-bottom` + gap). Page content has enough bottom padding that the last item is never covered.
- No back button in the header of `Earn` and `Points`. Cards on `Home` still link to their page.
- The trade button on `Earn` stays in the content (not sticky). Bottom sheets open above the bar.
- The bar follows the theme (light in light mode, dark in dark mode) but in a deeper tone than the page's cards and tabs, so it does not blend into them. Colours come from the tokens `--ui-nav-surface`, `--ui-nav-stroke` and `--ui-nav-tab-active`.
- Each tab uses glass artwork (house, money bag, wallet) from `Design Elements/General/Bottom Main Menu`: silver glass when not selected in light mode, dark glass when not selected in dark mode, blue glass when selected in both.
- The `Earn` tab carries a small "HOT" badge on the top-right of its icon to highlight it, only while `Earn` is not selected. The badge floats gently up and down in code (no motion when the device prefers reduced motion).
- When `Earn` is not selected, its icon turns orange and grows by a quarter every 6.5 seconds (0.5 s in, about 1 s hold, 0.6 s out), to back up the "HOT" badge. No change when the device prefers reduced motion.
- The bar is one shared component (`shared/nav.js`); tabs are declared in a config array (id, icon, label, page).

## 20. Daily check-in (mock only, not in this phase)

A check-in card for a future phase, mocked so it can be reviewed. Hidden by default; the `check-in` state shows it.

- Place: on the Dashboard, under the balance block and its dashed divider, above the Daily Trading card.
- Style: the "Keep it up" streak card from the review mockup (white to light blue blend, faint calendar in the corner).
- Content: `Checked in 3 days`, `Check in every day for points, up to [coin] 100 a day.`, seven day tiles (`[coin] 10 · Day 1` … `[coin] 100 · Day 7`) where checked days are filled deep blue (so the coin stands out), today is outlined, later days are plain, and a `Check in` button (`Checked in today`, disabled, once done).
- Hidden for locked users (KYC not done).
- Rewards per day, days checked and whether today is done come from `mock/dashboard.json` (`checkIn`).

## 21. Coin icon position (decided 3 Oct 2026)

Wherever the coin icon stands for points, it comes before the number: `[coin] 2,100`, `[coin] 5 / lot`, `Remain [coin] 1,200`.

## 22. Preview states, grouped (decided 4 Oct 2026)

States are listed in the switcher by the part of the page they change (`stateGroups` in each mock file). States with the same name mean the same thing on every page and carry over when you move between pages.

**The full, current list of states lives in [STATES.md](STATES.md)**, generated from the mock files by `tools/build-states.py`. Do not keep a second copy here.

## 23. Trading Task: ended and locked (decided 4 Oct 2026)

The hero (sky with streaks and the cup) stays in every state; only the yellow card under the cup changes.

- `ended`: the card carries `This program has ended` / `Pending points will still be credited.` in place of today's progress. No HOT badge. The rest of the page (account and rates without a trade button, how it works, history) stays.

## 24. No locked state; `no-task` (decided 4 Oct 2026)

- The `locked` state (KYC not done) is removed from every page, together with the KYC card, its copy and the `kycCompleted` flag. Earlier rules about locked users (§9, §14, §23) no longer apply.
- New state `no-task`: the programme runs no trading task (`program.tradingTask: false`). The Dashboard shows only the balance block and the rewards banner (the Daily Trading card is hidden), and the `Earn` tab is left out of the bottom bar. The state is shared, so it stays on when moving to Point Balance.

## 25. Participation requirement (decided 4 Oct 2026)

Some users must pass KYC or make a first deposit (FTD) before they can take part in the trading task (`program.joinRequirement`: `kyc` | `deposit` | null).

- Everything shows as usual, including the yellow Daily Trading card. Only the trade button text changes: `KYC to join` or `Deposit to join`.
- Where: the `Trade now` button on the Dashboard's Daily Trading card, and the trade button in the Trading Task's account card.
- States `needs-kyc` and `needs-deposit` (group "Participation"), shared between pages.

## 26. State clean-up (decided 4 Oct 2026)

- `no-task` is renamed `no-task-trading` and shown in the switcher as "No Task: Trading". It covers three cases: the Trading Task is turned off; it is blocked for this user (reason set in config, e.g. blacklist, A-Book); or it is hidden from all users.
- `empty` now only means the balance is 0 (no available, pending or expiring points). It sits in the Point Balance group on the Dashboard and on Point Balance. It no longer hides anything: the Daily Trading card and the Point Balance tabs show as usual. The full-page "No points yet" empty state is removed.
- Trading Task with `needs-kyc` / `needs-deposit`: the user has no trading account yet, so the card shows only the earning rates (intro `Earn points on every lot you trade. Rates depend on the symbol group:`, the rates, the small-trades note) and the join button. No account selector.
- Point Balance tab states `available-empty`, `expired-empty`, `history-empty` empty one tab each. Without them, every tab has data under both `Last 7 days` and `Last 30 days`.

## 27. Point Balance follow-up (decided 4 Oct 2026)

- `available-empty` (and any time the Available tab has nothing): the tab shows only `No available points.` No call to action.
- `no-task-trading` is removed from Point Balance and is no longer carried between pages; it stays on the Dashboard only.

## 28. Pending points off by default (decided 4 Oct 2026)

- By default there are no pending points. The `has-pending` state (replacing `no-pending`) adds them: `+850 pending` under the balance, and the pending lot in the Point Balance `Available` tab.
- `all-expired` is removed: a zero balance is covered by `empty`.
- Point Balance groups are now `empty`, `has-pending`, `expiring` on both the Dashboard and Point Balance.

## 29. No back button (decided 5 Oct 2026)

The Dashboard header has no back button any more; no page has one. Leaving the webview is the X on the bottom bar.

## 30. Where buttons lead (decided 5 Oct 2026)

Buttons that leave these pages are not wired to the app yet. Tapping one shows a message in the middle of the screen: a blue `Internal Explanation` label, a short title, and `Clicking this button will …` saying where it goes and what happens. No icon, no button; it hides itself after 3 seconds (or earlier on a tap outside or Escape).

| Button | Message |
|---|---|
| `Redeem` (balance) | Opens Tada, the rewards store |
| `Redeem` on a reward tile | Opens that reward's page in Tada |
| `Trade now` (Dashboard) | Opens the market screen with the current trading account |
| `Trade with account 50000234` / `Trade now` (Trading Task) | Opens the market screen and switches to that account |
| `KYC to join` | Opens the KYC screen in the app |
| `Deposit to join` | Opens the Deposit screen in the app |
| `Check in` (future) | Marks today as checked in and adds the day's points |
| X on the bottom bar | Closes the loyalty pages and returns to the app |

`ineligible-selected`: the selected account belongs to an MT5 group that cannot take part (for example an A-Book group, or any group not listed in the programme config).

**Demo only.** The message is a review aid and is never handed to front-end developers. It lives in `demo/` and is loaded only from the DEMO ONLY block of each page; `tools/build-handoff.py` strips it. In the product each button opens its deeplink; the button's `data-intent` names which one:

| `data-intent` | Destination |
|---|---|
| `redeem` | Tada (rewards store) |
| `reward` | That reward in Tada (until Tada gives a link per reward: the Tada catalog, like `redeem`; §49) |
| `trade` | Market screen, current trading account |
| `trade-account` (+ `data-account`) | Market screen, switched to that account |
| `kyc` | KYC screen in the app |
| `deposit` | Deposit screen in the app |
| `checkin` | Check in (future) |
| `exit` | Close the webview |

## 31. Live activity line on the Dashboard (decided 5 Oct 2026)

Above `Trade now` on the Dashboard's Daily Trading card, and on the Trading Task under the credit status line (`Pending · will be credited …`) of the yellow Today card: `Trader 95***356 just earned 12 points`, with a green "live" dot.

- Points: random whole numbers from 1 to 700 (step 1), weighted by range: 1–29 → 70% of entries, 30–99 → 23%, 100–200 → 4%, 201–700 → 3% (config `points.bands`).
- The line sits in a small pill: a dark, translucent fill over the yellow card, so it reads as a slightly deeper yellow.
- Client ID: first digits fixed (`95`, config `clientIdPrefix`), then `***`, then 3 random digits.
- A new entry every 1, 2, 3, 4, 5 or 6 seconds, chosen at random each time.
- Home and Earn show the same feed: at any moment both pages (and every device) show the same entry and change at the same instant, so switching tabs does not change it. In the demo this comes from a generator seeded by the clock; in production the feed comes from one shared server stream.
- Only while markets are open, Monday to Friday GMT+7. **In UTC: from Sunday 17:00 to Friday 17:00 UTC.** Outside that window the line is hidden (markets closed); it also hides itself when the window ends while the page is open.
- Config lives in `mock/common.json` → `liveFeed` (`openUtc`, `closeUtc`, `clientIdPrefix`, `points`, `intervalSeconds`). The shared preview state `market-closed` (both pages) sets the clock to a Saturday. Hidden in the Trading Task `ended` state.
- The entries are made up in the demo; in production they would come from real trades.

## 32. "Point" becomes "Coin" (decided 5 Oct 2026)

The programme's unit is now called **coin**. Every on-screen text says coin / coins instead of point / points: `Coin Balance`, `Coins earned`, `Redeem coins for rewards`, the `Coins` tab, `Reached Max Coins`, `1,200 coins expire within 10 days`, `Trader 95***356 just earned 12 coins` (`1 coin` when it is one), and so on. Examples elsewhere in this spec that still say points read as coins.

Code names (file `point-balance.html`, ids, data fields such as `points`) are unchanged, so links and data stay the same.

## 33. Full width on phones (decided 5 Oct 2026)

The layout is designed at 375px but fills the whole screen on any phone (up to 600px wide): no side margins on 390px or 430px phones. On a computer the page stays a centred 375px column.

## 34. No drop shadows (decided 5 Oct 2026)

Buttons (primary, stroke) and the bottom bar have no drop shadow, matching the flat cards. Effects that stay on purpose: the light rim on blend cards, the glow behind the balance coin, the soft shadow under reward images and the cup, the glow on bright sky streaks, the ring around the live dot.

## 35. No countdown; calmer gold card (decided 5 Oct 2026)

- The countdown to the daily reset on the Dashboard's Today panel is removed. The panel has a footer only when today's max is reached (capped message).
- The Daily Trading cards (Dashboard task card, Trading Task Today / ended card) keep the **vivid yellow** blend by default (the muted gold tried on 5 Oct was dropped). Under review, switchable with the states in "Trading card colour (review)":
  - `card-pale-theme`: the pale theme card from the review mockup ("Theme · pale").
  - `card-pale-yellow`: the same pale card in yellow, no blue (new tokens `--surface-yellow-soft`, `--stroke-yellow-soft`).
  - `card-indigo`: the vivid indigo blend.
  Only one colour at a time: in the switcher this group is a single choice, with "Trading card: Yellow (default)" first.
  Pale cards follow the page theme (light / dark). Config `program.taskCardColour`: yellow | pale-theme | pale-yellow | indigo.

## 36. Fully used lots on Coin Balance (decided 5 Oct 2026, replaces the fully used rule in §17)

§17 said "A fully used lot appears in neither Available nor Expired". That rule is replaced:

- **Available:** a fully used lot (status `used`, remaining 0, not yet expired) still shows, at the end of the tab, in its own section titled `Fully used`. Order of the whole tab: pending → earning → active (soonest expiry first) → `Fully used` (soonest expiry first).
- A `Fully used` row has the same layout as an active row (source · date earned, expiry underneath, `Earned 5,000` over `Remain [coin] 0` on the right), but all text and the coin are muted. It is never highlighted as expiring soon.
- No fully used lots: no `Fully used` section.
- **Expired:** a lot used up before its expiry date shows there as usual once it expires, with `Expired [coin] 0`. No special style.
- **History:** unchanged; there is no "Expired 0" row.
- Preview state `has-used` (group "Tabs"): adds two fully used lots to Available and one used-then-expired lot to Expired (within Last 7 days). Without it there are no fully used lots.

## 37. Daily Trading card colour: final (decided 7 Oct 2026)

The Daily Trading cards (Dashboard task card, Trading Task Today / ended card) use the **pale theme card** from the review mockup ("Theme · pale": soft blue fill `--surface-brand-soft`, soft blue stroke `--stroke-brand-soft`, page text colours, mono `Trade now` button). The card follows the page theme (light / dark). This replaces the vivid yellow and closes the colour review in §35: the other options (vivid yellow, pale yellow, indigo) and their preview states are removed. Wherever earlier sections say "yellow card", read "Daily Trading card".

## 38. Guided tour (decided 7 Oct 2026)

A five-step tour that explains how to earn coins and redeem gifts. Steps 1–2 run on Home and steps 3–5 on Coins (the Earn page is not visited: step 2 only shows the rules). Earning rates live in `mock/common.json` (`rates`) so Home can read the highest rate. It is a product feature (not demo): code in `shared/tour.js`, copy under `tour.*`.

| Step | Page | Highlight | Text | Button |
|---|---|---|---|---|
| 1 | Home | none (pop-up in the middle) | `Welcome to HSB Loyalty` / `Take a quick tour to learn how to earn coins and redeem them for gifts.` | `Start tour` |
| 2 | Home | none (pop-up in the middle) | `Earn coins when you trade` / `Earn up to 10 coins per lot. Here’s how it works:` (10 = the highest rate in the rates list), then the **same rules list as the How it works tab** (one shared component: change the rules once and both change), inside a quiet borderless inner card | `See my coins` |
| 3 | Coins | the Coin Balance card | `Coins added to your balance` / `Coins you earn from trading are added to your balance.` / `This balance animation is only a simulation.` | `Next` |
| 4 | Coins | the `Redeem` button | `Redeem gifts with coins` / `Use Redeem to exchange your coins for gifts. You can explore the rewards after the tour.` | `Continue` |
| 5 | Coins | the three tabs | `Manage your coins` / Available: coins you can spend · Expired: coins that have expired · History: coins added to or taken from your balance | `Finish tour` |

Copy revised on 7 Oct 2026 (final wording from the content review). The "How it works" rules now read: `Hold each position for at least 3 minutes. Shorter trades earn 0 coins.` · `Coins are credited 3 days after the trading day.` (in-day: `Coins are credited throughout the day, every 30 minutes.`) · `Coins expire 30 days after they are credited.` · `A new earning day starts at 00:00 WIB. Coins you’ve already earned are kept.` · `Earn up to 10,000 coins per day.` This replaces the rule wording in §4.5 and §15.

- **Step 1 animation:** above the title, a looping carousel: coin → crown → gift box → cup travel right to left on an ellipse. Only the front item is visible: it shrinks and fades out as it moves off to the left edge, while the next one fades in from the right edge. The coin opens the loop and rests 2 s, every other item rests 4 s; each change takes 1.2 s. Shown 230px wide. It is animated in code from still images (`assets/tour/step-1-<n>.webp`, 400px each), so it stays sharp on every screen and is light (about 150 KB for the four); an animated-file version was dropped because it looked pixelated on phones. `tools/build-tour-animation.py` exports the stills from `Design Elements/Tutorial/Animation/Step 1` and can render the same motion as a transparent WebM (`--video`) for use elsewhere. With reduced motion the first item stays still.
- **Step 2 artwork:** above the title, `[candles] → [coin] +`. It plays once and then stays still, so it does not distract from the rules: the candles appear, then the arrow, then the coin pops in and a green `+` pops onto it (two small plus signs float up and vanish). About 2.5 s in total. Built in code from two still images (`assets/tour/step-2-candles.webp`, `step-2-coin.webp`), not a video file. With reduced motion everything is simply shown.
- **Step 4 animation:** above the title, the same carousel with five rewards (`assets/tour/step-4-<n>.webp`, artwork from `Design Elements/Tutorial/Animation/Step 4`): phone → earbuds → laptop → suitcase and plane → foldable phone. Each rests 2.5 s, each change takes 1.2 s. The rewards are shown larger than the step 1 items (about 130px against 96px). The animation area spans the pop-up's full width, so items are not clipped at the sides while they move.
- **Step 4 effect:** when the step opens, eight small gift boxes (the gift from the step 1 artwork, `assets/tour/gift.webp`) pop up one after another around the `Redeem` button, drift up and fade. It plays once, about 2 s. None with reduced motion.
- **Step 1 sparkles:** before the finger arrives, fourteen gold sparkles (`assets/tour/sparkle.webp`), large and small (6–17px), pop at random spots around the `Start tour` button (four of them always above it) in random order, from 2 s to about 4.1 s; the finger sits above them; the finger comes in together with the first sparkles, at 2 s. Step 1 only; none with reduced motion.
- **Finger hint:** on every step a finger appears just under the main (blue) button, pointing up at it, then taps gently: after 2 s on step 1 (together with the sparkles) after 7 s on step 2 (it has the rules to read), and after 4 s on the other steps. It grows in softly from its fingertip over 0.8 s, the way the sparkles pop in. It never blocks taps. Artwork (final, 7 Oct 2026): the skin-tone 3D hand, `assets/tour/finger.webp`; the blue glass and peach glass options were dropped.
- **Step 5 icons:** each of the three lines sits in its own small borderless card and starts with a small coin icon from `Design Elements/Tutorial/Animation/Step 5` (16px): a blue coin for Available, a silver coin for Expired, a blue coin with plus and minus marks for History.
- **Loading:** a step opens only after all of its images are loaded (2.5 s limit on a slow connection), so the pop-up and its artwork appear together and timed effects always play in order. While a step is on screen, the next step's images are loaded in the background. Tour images are exported at 3x their display size; all of them together weigh about 250 KB.
- **When it opens:** by itself the first time Home is opened on a device (remembered on the device), and whenever the user taps the help button (round `?`) at the right of the Home header.
- **Blocking:** while the tour runs nothing but the pop-up can be tapped; the page does not scroll; the bottom bar is covered. The highlighted part is visible but not tappable (so `Redeem` cannot be pressed in step 4).
- The step counter (`2 of 5`) shows from step 2 on; the welcome step has none.
- **Buttons** in the pop-up are the small size (36px), as wide as their text, aligned to the right; no focus ring is shown when a step opens. Every step after the first has `Back` (it goes back across pages too). Every step except the last has `Skip tour`, which closes the tour on the current page. `Finish tour` returns to Home. Skipping or finishing both count as "seen".
- **Step 3 effect (temporary, simulated):** the balance counts up from the user's real balance to 12,890; if the user already has 12,890 coins or more, nothing moves and the simulation note is hidden. Otherwise the balance counts up to 12,890 (`tour.simulatedBalance`) in about 1.5 s, with green plus signs and small coins popping around it. The simulated number stays through steps 4 and 5 and is gone when the tour ends. With reduced motion the number just changes.
- **No trading task:** step 2 is skipped and the tour has four steps.
- **Progress** travels between pages in the URL (`?tour=<step>`); `?tour=off` never opens the tour. Preview state `first-visit` (Dashboard, group Page) acts as a first visit.


## 39. "How to start" for users who cannot earn yet (decided 8 Oct 2026, phase 2)

Replaces the rule in §25 that only the button text changes, and moves the Earn button described in §26.

While the user still needs KYC or a first deposit (`program.joinRequirement` = `kyc` or `deposit`), the Today card shows how to start instead of today's figures. This applies to the Daily Trading card on Home and the Today card on Earn; both use one shared component.

- **Panel `HOW TO START`** with three steps:
  1. `Verify your account`
  2. `Make your first deposit`
  3. `Trade — coins are credited automatically`
- **Not yet KYC:** step 1 is the step to do now (solid number, bold text); steps 2 and 3 are muted.
- **KYC done, no first deposit:** step 1 shows a green check and reads `Account verified`; step 2 is the step to do now; step 3 is muted.
- **Rates line** under the panel: `70–100 coins per lot · up to 2,000 a day`. The range is the lowest and highest rate of the symbol groups that earn; the cap is the daily maximum. If all groups share one rate it reads `100 coins per lot`.
- **`See rates`** at the right of that line: on Home it opens the Earn page; on Earn it scrolls to the Earning rates card.
- **Button** (full width, blue): `Verify my account` opens KYC; `Deposit now` opens Deposit. These replace `KYC to join` and `Deposit to join` everywhere.
- Today's figures, the "Update every 30 mins" note and the live activity line are not shown in these two cases.
- On Earn, the button now sits on the Today card; the Earning rates card below keeps the rates and has no button.

Decided 8 Oct 2026 that these users see the full Earning rates table; **reversed on 12 Oct 2026, see §42:** they see only the rate range.

**Sample rates and daily maximum changed (8 Oct 2026):** the sample data now uses Forex 80, Metal 100, Indices 90 and Other symbols 70 coins per lot, with a daily maximum of 2,000 coins (was 5 / 10 / 3 / 1 and 10,000). Every text that reads these values follows: the rates table, the rule `Earn up to 2,000 coins per day.`, and tour step 2 `Earn up to 100 coins per lot.` Earlier sections that quote 10 coins per lot or 10,000 a day are superseded.

**Sample figures brought in line with the 2,000 daily maximum (8 Oct 2026).** Sample amounts quoted in earlier sections are superseded by these:

| Figure | Now | Was |
|---|---|---|
| Available balance | 3,100 | 12,450 |
| Today | 3.5 lots · 310 coins | 3.5 lots · 2,100 |
| Pending (state `has-pending`) | +120 pending | +850 |
| Capped day | 2,000 coins (about 24 lots) | 10,000 |
| Tour step 3 simulated balance | 3,410 (balance + today's 310) | 12,890 |

Every daily amount is between 70 and 100 coins per lot and never above 2,000. On Coins, the lots and the history use the same amounts as the Earn history; redemptions and the refund are 1,000 coins each. The expiring warning stays at 1,200 coins.

**Nudge on the button (8 Oct 2026, revised the same day).** In both cases (`Verify my account`, `Deposit now`), on Home and on Earn:

- 3 seconds after the page shows, the finger from the guided tour (the 3D hand) grows in just under the button, pointing up at it;
- it then double-taps the button, waits 4 seconds, and double-taps again, for as long as the card is on screen (4 s gap set on 8 Oct 2026; the first version repeated every 1.8 s, which felt too busy);
- on each tap the button answers as if it were pressed: it sinks slightly (to 97%) and takes its pressed colour, then springs back. Finger and button move in step.

- during the 4-second wait only the finger floats gently: it drifts 4px away from the button and back, twice. The button stands still while waiting.

This replaces the single pop of the first version. The finger never blocks taps. It reaches a little below the card and overlaps the top of what follows. On Earn, switching the `How it works` / `History` tab does not replay the entrance: the finger stays and goes on tapping. With reduced motion the finger just appears; nothing taps or flashes.

## 40. Terms & Conditions (decided 8 Oct 2026, phase 2)

- **Where:** on Earn, in the `How it works` tab, after the last rule: a text button `Terms & Conditions ›` (brand colour, no background). It is not shown in the guided tour, which reuses the same rules list.
- **Tap:** opens a bottom sheet titled `Terms & Conditions` with a round close button. The sheet closes with that button, a tap outside it, or Escape.
- **Content:** the sheet shows the document found at the address the backend sends (`program.termsUrl`), inside a frame that scrolls by itself. `Loading…` shows until the document appears. The document keeps its own look (white page) in both light and dark mode.
- **No address:** if the backend sends none, the button is not shown.
- **Sample:** the mock points at a placeholder PDF (`assets/docs/terms-sample.pdf`); its wording is not the real terms.

Decided 8 Oct 2026: the document is a **PDF**; the backend sends its address. Known risk, accepted for speed: an in-app webview may not display a PDF inside a page (Android shows nothing, iOS may show only the first page). The developer must check this in the real app; if the PDF does not display, the fallback is to draw it with a PDF viewer library or to have the app open the PDF in its own viewer when `Terms & Conditions` is tapped.

## 41. Coins that are not credited yet are never shown; same-day crediting is the default (decided 12 Oct 2026, phase 2)

Decided with the backend review of the real API. Replaces every earlier mention of pending coins (§3, §5, §9, §16–17, §27).

- **No pending coins anywhere.** Removed: the `+120 pending` line under the balance (Home, Coins), pending lots at the top of the Available tab, the `Trading today · Earning` row in the Coins History tab, the `Pending` badge, and the preview state `has-pending`.
- **The launch programme credits coins the same day (T+0).** The sample data now uses this mode by default. A programme that credits days later (`delayed`) still works but is not tuned; it is a preview state on Earn and will be improved when such a programme exists.
- **Today card, line under the figures** (Earn):
  - coins still arriving: `Coins are being credited to your balance`
  - all coins in the balance: `Credited to your balance`
  - daily maximum reached, or no trade yet: unchanged
  - delayed programme, coins not arrived: no line at all (not even the date they will arrive); `Coins earned` shows 0 until they arrive.
- **Earn history:** a day is listed only once coins have arrived for it. Days still waiting are left out. Badges are `Earning` and `Credited`; today's row is labelled `Today`.
- **Update interval:** coins arrive within 15 minutes after a position is closed (often sooner). The Today card reads `Updates within 15 mins` and the rule reads `Coins are credited within 15 minutes after you close a position.` (was 30 minutes; a first version said 3–15 minutes, dropped because 3 is not a real lower limit). The number is fixed in the UI, not sent by the API.
- **First trade of the day:** for up to 15 minutes the card reads 0 lots and 0 coins together with `Coins are being credited to your balance` (preview state `first-trade`). On a day that reached the maximum, the lots stop rising even if the user keeps trading.
- **Today's lots and coins move together:** both rise only when the coins of a closed position have arrived, so a trade shows up on the card up to 15 minutes after it is closed.
- **Known gap for delayed programmes:** the Today card shows 0 lots and 0 coins all day, with no explanation, even after the user has traded. Accepted for now because launch is same-day; to be fixed when a delayed programme is planned.
- **Coins, Available tab:** today's lot of a same-day programme keeps its `Earning today` line and `Earning` badge.

Preview states on Earn, group "Today trading task": `credited` and `delayed` replace `in-day`.

## 42. Rates belong to a trading account; users without an account see only the rate range (decided 12 Oct 2026, phase 2)

In the real system a rate is attached to a trading account, not to the programme. Replaces the rates rules in §15, §26 and §39.

- **Earning rates table (Earn)** shows the rates of the selected trading account; choosing another account changes the table. Rows come in the order the system gives them (highest first, the catch-all row last). Row names: `Forex`, `Metal`, `Energy`, `Indices`, `Stocks`, `Others`, or a symbol such as `XAUUSD` when a rate is set for one symbol.
- **A user without a trading account sees no rates table.** Instead: `70–100 coins per lot · up to 2,000 a day` (the programme's lowest and highest rate, and the daily maximum; one figure if lowest = highest; each half disappears when the programme has no value for it).
  - Not yet KYC, or no first deposit: that line is on the "How to start" card. The `See rates` link is removed. On Earn there is no Trading account card: the page is the "How to start" card and the rules.
  - KYC and first deposit done but no live trading account (only demo accounts, or the live account was removed): Earn shows the Today card as usual, then a card `Trading account` with `You don’t have a live trading account yet. Open one to start earning coins.`, the line above, and the button `Open a trading account`, which goes back to the app to open one.
- **All accounts not eligible:** nothing special. The selected account shows `Not eligible` and the usual notice.
- **Tour step 2** takes `Earn up to 100 coins per lot` from the programme's highest rate; without one the sentence is `Here’s how it works:`.
- **Daily maximum:** if the programme has none, the rule `Earn up to … coins per day` is not shown.
- **Who is "not yet KYC" / "no first deposit":** taken from the app's sign-in data, not from the loyalty system: KYC approval time = 0 → not yet KYC; KYC approved and first deposit time = 0 → no first deposit.

New preview state on Earn: `no-account`.

## 43. Coins history shows every credit; date ranges are limited to 30 days (decided 12 Oct 2026, phase 2)

Replaces the History rules in §17 and the filter rules in §15.

- **Coins, History tab:** every movement of the balance is its own row, with its time after the label: `Trading 14:12 … +80`. Coins from trading arrive several times a day and are **not merged** into one row per day. Rows are grouped under their day (`Today`, `13 Oct`, …), newest first; the rows are tighter than before because there are more of them.
- **Row labels:** coins received show where they came from (`Trading`, `Daily check-in`, `Adjustment`); `Redeemed reward`; `Refund`; `Expired`; `Adjustment` (added or removed by hand).
- **Date on a lot** (Available and Expired tabs, `Trading · 6 Oct`): the day the coins reached the balance, not the trading day. At launch both are the same day.
- **Custom date range** (Earn history, Coins Expired and History): at most 30 days. After the first day is picked, days more than 29 days later cannot be chosen; the calendar says `You can select up to 30 days.`

## 44. Loading, failed to load, and long lists (decided 12 Oct 2026, phase 2; design to be confirmed)

These appear only with real data; the sample data is instant, so each has a preview state.

- **Loading** (all three pages; state `loading`): the page header stays (on Earn, on its dark sky), and under it three grey placeholder cards that pulse gently: one short card with a circle and two bars, two cards with bars. The bottom bar stays. No tour, no live activity line. With reduced motion the placeholders do not pulse.
- **Failed to load** (all three pages; state `error`): the header, then one card: an info icon, `Couldn’t load this page`, `Check your connection and try again.`, and the button `Try again`, which asks for the data again. The bottom bar stays, so the user can still leave or change page.
- **Long lists** (Coins: Available, Expired, History): 15 rows at a time. When the user scrolls to the end of the list, a small spinner with `Loading more…` shows while the next 15 rows load, then they are added below. Changing the date range starts again from the first 15.
- **Next rows failed to load** (state `more-error` on Coins): `Couldn’t load more. Try again` at the end of the list; tapping `Try again` loads them.
- The Earn history has no paging: it is at most 30 days, one row a day.

## 45. Where the data comes from (recorded 12 Oct 2026, phase 2)

For reference; the full mapping is in `HANDOFF-2.md` §4.

- Balance and the expiry warning, today's lots and coins, programme rules, trading accounts and their rates, the Earn history, coin lots and the coin history come from six loyalty endpoints.
- Whether the user still needs KYC or a first deposit comes from the app's sign-in data.
- Fixed in the pages, not sent by any endpoint: "within 15 minutes", the 10-day expiry warning, the 00:00 start of the earning day, the live activity line (simulated), the tour's simulated balance, the reward tiles on Home.
- Still to arrive from backend: the programme's rate range, the Terms & Conditions address, and the holding time in seconds. Until then users without a trading account see no rate figure, the Terms & Conditions button is hidden, and the holding time is shown in whole minutes.
- Today's lots are the lots already counted for coins, so they match the history; on a day that reached the maximum they are lower than the lots actually traded.

## 46. Event tracking (decided 12 Oct 2026, phase 2)

The pages send analytics events to Google Tag Manager, which forwards them to GA4. The full list, with when each event is sent and its parameters, is in `TRACKING.md` (22 events, all named `loyalty_<thing>_<action>`).

- They answer five questions: how users move from "How to start" to KYC, deposit and trading; how much interest there is in rewards; which pages and tabs are used; whether the tour is finished; how often a page fails to load.
- Every event carries the page, the colour mode, whether the user has a trading task, the step still to take (KYC / deposit / none), the crediting mode, and the balance as a range.
- Never sent: account numbers, the exact balance, names or other personal data. The client id is attached by GTM at sign-in, not by the pages.
- In the demo, a floating `Events` button (bottom left) lists the events as they are sent, so tracking can be checked without GTM. It is not part of the product.

## 47. Fixes from the QA with real UAT accounts (decided 14 Oct 2026)

- **Delayed programme, coins waiting:** the Today card shows no line under the figures, as §41 says. It used to show "Your lots and coins will show up here after your first trade." because the lots read 0 while coins wait; the `pending` status is now checked first.
- **Singular wording:** "1 day" and "1 minute" instead of "1 days" and "1 minutes", in the rules for crediting, expiry and holding time.
- **Dates carry the year when it is not the current year:** "Expires 21 Mar 2027", "Expired 4 Oct 2025". Dates of the current year stay "21 Mar". Applies to every short date (lots, history group titles, date filter chips).
- **Programme ended:** the pages only say that the programme has ended, and nothing can be tapped.
  - Home: the Daily Trading card keeps its cup and title and shows "This program has ended". No figures, no `Details`, no button, and the card is not a link.
  - Earn: under the cup, only "This program has ended". No Today figures, no trading account, no rates, no rules or history.
  - The line "Pending coins will still be credited." is removed.

New preview state on Home: `ended`.

## 48. Fixes from the owner's manual test on the UAT app (decided 14 Oct 2026)

- **Trade buttons** (`Trade now`, `Trade with account …`) open the app's market screen, like `Verify my account` and `Deposit now` open KYC and Deposit. `Trade with account …` also switches the app to that account.
- **`Open a trading account` opens the KYC screen.** Business rule: a user who has completed KYC always has a live trading account (it may be not eligible or blocked, but it exists). A user without one has not completed KYC.
- **Terms & Conditions opens inside the page,** in the bottom sheet of §40, never in an external browser. On Android, where the webview cannot show a PDF in a frame, the PDF is drawn inside the sheet by a PDF viewer library.
- **The pages feel like the app:** text cannot be selected, a long press shows no menu and no link preview, images cannot be dragged.
- **The tapping finger** under the "How to start" button stays above the cards that follow it; it is never hidden behind them.
- **The glow around the large balance coin** is drawn as a soft gradient behind the coin, not as a CSS shadow filter, which some phones painted as a square box.
- **Dates always carry the year** (decided 14 Oct 2026, replaces the §47 rule "year only when not the current year"): "19 Oct 2026", "Expires 21 Mar 2027", day titles of the coin history "13 Oct 2026", lot lines "Trading · 22 Sep 2026", date filter chip "1 Oct 2026 – 14 Oct 2026".

## 49. Home with a rewards grid, Redeem asks for KYC and first deposit (decided 16 Oct 2026, phase 3)

Asked for by business users. First part of a larger update; the Earn tiers (account label from the MT5 group and an upgrade sheet) and the guided tour come later.

- **The Daily Trading card is removed from Home,** with everything in it: today's figures, the live "Trader … just earned" line, `Trade now`, `Details`, the capped message, "How to start" and "This program has ended". Earn keeps all of these.
- **Rewards grid** in place of the three image tiles: up to 10 cells, 2 per row, under the existing title "Redeem coins for rewards".
  - A reward card shows the reward's image, name, price in coins and a `Redeem` button. The whole card can be tapped and opens that reward in Tada (intent `reward`, with the reward's id).
  - Behind each reward image: a soft, even purple backdrop, low in contrast (decided 19 Oct 2026).
  - A card looks the same whether or not the balance covers the price; Tada handles a balance that is too low.
  - The price and a small `Redeem` share the bottom row of the card. When a price is too long for that (about 6 digits and up on a 375px screen), `Redeem` moves under the price, at the right, on **every** card of the grid, so all cards keep the same layout. The number is never cut or shortened (decided 19 Oct 2026).
  - The 3rd cell is an "earn coins" card that opens Earn. It is hidden when the user has no trading task or the programme has ended; the grid then shows rewards only.
  - API: the rewards come from an HSB API (a fixed list). The fields and the mapping come later; the mock data and images are placeholders until the owner supplies them.
- **"Looking for something else?" card** under the grid, full width (decided 19 Oct 2026): a blue gift box image, the title, one line ("You have 3,100 coins to spend. Browse every voucher, gadget and trip in the rewards store."; without coins, only the second sentence) and an `Explore all rewards` button to Tada (intent `redeem`, the store). Gated like every Redeem.
- **Rewards API** (settled with HSB / the Tada integration 20 Oct 2026): `GET /loyalty/catalog?clientId=…` (app token) when signed in, `GET /loyalty/catalog-guest` (app key) for guests; `{ success, result: { rewards: [{ id, name, points, image }] } }`. The list follows the user's client group (guests: the default group), holds only rewards on show, in display order; the page shows the first 9. `id` is HSB's own key, not a Tada link: until Tada gives a link per reward, a reward card opens the Tada catalog like `Redeem`. Images are hosted by HSB to the spec above. Names are sent as they are and may include a denomination ("Rp50.000"): the page shows the name as sent and never trims it; HSB owns the wording (decided 20 Oct 2026, not covered by the "no IDR" rule of §52, which is about money values).
- **Opening Tada** (settled with the backend 20 Oct 2026): the webview only sends the `redeem` / `reward` intent. The app calls `POST /loyalty/redeem/session` (app token, no body), gets `result.url` (Tada SSO link, valid about 300 s; the Tada session then lasts about 24 h) and opens it in its in-app webview. A link per reward is still pending on Tada's side.
- **No rewards** (empty answer, or the catalog fails: it is a different backend): no "Redeem coins for rewards" title and no grid (so no "earn coins" card); the rest of Home stays, and the last card reads "Find rewards for your coins" instead of "Looking for something else?".
- **Redeem asks for KYC and a first deposit first.** On every Redeem button (the balance block on Home and Coins, every reward card): a user who still needs KYC or a first deposit gets a bottom sheet with "How to start" (the same steps, rate line and button as on Earn, §39) instead of going to Tada. A user who has made a first deposit goes to Tada as before.
- **Events** (existing names kept): reward cards send `loyalty_reward_click` with `position` (1–10, the cell in the grid) and `reward_id`; the "earn coins" card sends `loyalty_card_click` with `target` = `earn`, and `Explore all rewards` sends it with `target` = `rewards`; the sheet sends `loyalty_join_card_view` with `source` = `redeem` (the card on Earn sends `source` = `card`), then `loyalty_kyc_click` / `loyalty_deposit_click` as before. `loyalty_trade_click` and `loyalty_daily_cap_view` are no longer sent from Home.

Home preview states removed: `capped`, `no-trades-today`, `market-closed`. Coins gets `needs-kyc` and `needs-deposit`.

## 50. Recent activity card on Home (decided 19 Oct 2026, phase 3)

- A small card between the balance and "Redeem coins for rewards" on Home, and the same card on Earn under the Today card (not when the programme has ended). One entry at a time: an icon, the message, the time since it happened.
- Home and Earn are linked: one list and one place in the loop for the session, so switching tabs goes on with the next entry. It replaces the live "Trader … just earned" line of §31 on Earn (that line and its demo generator are removed; preview state `market-closed` is gone).
  - Reward redeemed: gold gift box, "Trader 95***442 just redeemed iPhone 16 Pro", "3d ago". While a reward entry is on screen, the card takes a light purple tint so it stands out (option under review, 19 Oct 2026).
  - Coins earned: coin, "Trader 95***356 just earned 12 coins", "3m ago".
  - Time, short: "Now", "3m ago", "2h ago", "3d ago".
- Data: a list from the backend (new API, to be defined). The page asks for it once per session, keeps it for the session and loops over it. Each entry: kind (gift or coin), the client (masked by the backend), the reward name or the coins, the time.
- **API** (settled 20 Oct 2026 with the Trading Task backend, who wrote up the coin source in `API/ACTIVITY-COIN-SOURCE.md`, and the Tada Integration backend, who builds the one combined API): `GET /loyalty/activity`, no Authorization and no `clientId`, only the `x-auth-key` header, the same for guests and signed-in users; `{ success, result: { activity: [...] } }`, gift entries `{ type, client, reward, at }`, coin entries `{ type, client, points, at }`, nothing else; `at` ISO 8601 UTC with `Z`. Shared cache of 1–2 minutes on the backend.
  - Coin entries: trading coins only (no check-in, manual adjustments or refunds), one per credit (the engine credits every 10 minutes), `at` = when the coins reached the balance.
  - Gift entries: one per redemption that still holds its coins (a failed order is refunded and drops out), from the moment it is placed (not only when completed); `reward` = the first item's name, as sent (may include "Rp…"); `at` = when it was redeemed.
  - Both: the same masking of the client id (2 first characters, `***`, 3 last); only HSB direct clients, not deleted (no test-account filter: HSB does not use the `fake_account` flag, decided 20 Oct 2026); no limit per client; no time window.
  - Size: the latest N of each kind, set in the backend's config: 700 coin and 300 gift entries for now, about an hour of the card without repeating (one entry every 4 s is 900 an hour, about 9 coin to 5 gift). Fewer on record: what there is.
  - **No data, no card** (20 Oct 2026): the card is hidden when the call fails, sends an empty list, or has not answered within 3 seconds; the rest of the page is unaffected and never waits longer than that for it. The call starts together with the page's other calls. A late answer is kept for the session, so the card shows from the next page on (or on the other tab); a failure is not kept, so the next page asks again.
- Order: newest first within each kind. The two kinds take turns in rounds of 1 coin entry : 1 reward, 2 : 1, 3 : 1 and 3 : 2 (the rewards of a round come first), played in a shuffled order, one round of each, then shuffled again, so rewards come thicker in some stretches and thinner in others (decided 19 Oct 2026). Each kind loops on its own when it runs out; if one kind is missing, the other loops alone.
- Draft choices to confirm: a new entry every 4 seconds; a message takes two lines at most and the card always keeps room for two lines, so its height never changes; with an empty list the card is hidden.

New preview state on Home and Earn (shared): `activity-empty`.

## 51. Account tiers and the way up on Earn (decided 16 Oct 2026, built 19 Oct 2026 as a first draft, phase 3)

Asked for by business users: give users a reason to deposit more into an account. Draft built from the owner's brief; the owner reviews and corrects.

- **Tier label.** Each trading account belongs to an MT5 group, which the page shows as a tier right after the account number (eligible accounts only), in the account field and in the account sheet (changed 19 Oct 2026). The API sends the full group name; it is a tier only when it is exactly (any case) `Direct\Mini400` → Micro, `Direct\Mini10` → Standard, `Direct\VIP1` → VIP, `Direct\MIVIP` → Platinum. Any other group (e.g. `1F\Direct\Mini10`, which earns no coins) shows no tier and no upgrade row (settled with the backend 20 Oct 2026).
- **Tiers by lifetime deposit** (approved deposits into that account, USD): Micro under 200, Standard 200 to under 1,000, VIP 1,000 to under 5,000, Platinum 5,000 and over. These thresholds are fixed in the front end (confirmed by product 20 Oct 2026; a change means a code change). A higher tier earns more coins per lot.
- **Upgrade row** right under the account field, above the rates (eligible accounts with a known tier; moved 19 Oct 2026): "Want more coins per lot?" with "Upgrade to {next tier}: up to {n} coins per lot". Icon: a money bag. On Platinum it reads "{Platinum}: our highest rates" / "See your account tier" instead, with a crown, and is deliberately quiet (no border, grey surface, softer title): there is nothing left to upgrade. Either way, tapping it opens the tier sheet. The row is its own block under the account field (an option joining it to the field was tried and dropped, 19 Oct 2026).
- **Tier sheet** (bottom sheet), for the selected account:
  - The account number; the four tiers as steps, only the account's tier ticked (the tiers below it filled, no tick).
  - Below Platinum: the lifetime deposit against the next tier's threshold ("$2,350 of $5,000 deposited", with a bar) and "Deposit $2,650 more to reach Platinum."; a `Deposit now` button: it opens the app's Deposit screen for that account with the missing amount already filled in (the "$2,650" of the line above, decided 19 Oct 2026; the parameter names are to be agreed with the app team). If the deposit already reaches the next tier (the group has not changed yet), a line says the upgrade is on its way instead of an amount.
  - On Platinum: "You're on the top tier", "This account already earns our highest rates: up to {n} coins per lot." and a `Trade with account …` button.
  - In both cases, a table of coins per lot on **every** tier (one column per tier, one row per rate row), the account's tier highlighted, with "Now" in a light pill above its name. When it is too wide for the screen, the first column (the symbol group) stays in place and the tier columns scroll sideways; the sheet opens scrolled to the account's column (changed 19 Oct 2026).
  - The sheet's button stays visible at its bottom edge while the rest scrolls. In the table, a symbol row (e.g. XAUUSD) on a tier that does not list it shows "—" for now: the page cannot tell which group a symbol falls in.
  - A note: tiers depend on the total deposited into that account.
- **API** (settled with the backend 20 Oct 2026; on UAT when the backend says so): `tradingTask/get` adds, per account, `group` (full MT5 group name) and `lifetimeDeposit` (USD, 0 when none, on every account), and `tiers[]` = `{ group, rates }` for each group the programme has rates for, unsorted, made by the same function as the accounts' rates. No separate tiers endpoint. The front end holds the four tier names, their order and their thresholds; the rates always come from the API. Guests get no tiers. The dealing team changes groups by hand, so a deposit can pass the next threshold before the group changes: the sheet then says the upgrade is on its way.
- **Events:** tapping the upgrade row sends `loyalty_upgrade_open` with `tier` (current) and `next_tier` (none on Platinum); `Deposit now` in the sheet sends `loyalty_deposit_click` with `source` = `upgrade`. On Platinum, the sheet's `Trade with account …` sends `loyalty_trade_click` with `source` = `upgrade` too (added 20 Oct 2026, handoff 6); the one on Earn sends no `source`.

New preview states on Earn: `tier-micro`, `tier-standard`, `tier-top`, `tier-reached`, `tier-unknown`.

## 52. Redemption history (decided 19 Oct 2026, phase 3; first draft from the backend's brief)

A new page listing the user's reward orders (redeemed in Tada) and the details of each, so users can follow an order and find their voucher codes without leaving the app.

- **Way in:** on Coins, a small `Redemption history` text button under `Redeem` in the balance card. It opens the page.
- **The page** (`pages/redemptions.html`) has no bottom bar; its header has a back button. The list's back goes to Coins; an order's back goes to the list (and the app's Back does the same).
- **List** (newest first): one row per order: the first reward's name, the order number, the order date, the coins spent and a status badge. The whole row opens the order. Empty: "No redemptions yet" and a button to the rewards store. Loading and error as §44.
- **Statuses** (normalised by the backend): `new` → "Order placed" (blue), `on process` → "Processing" (yellow), `completed` → "Completed" (green), `canceled` → "Cancelled" (grey), `failed` → "Failed" (red). Phase 1 has only the current status and the time of the last change: a badge and "Updated {date, time}". No step-by-step timeline (no data for it yet).
- **Order details:** the status badge and last update; order number (copyable), order date, coins spent; when `refunded`, a note that the coins went back to the balance. Then each item: name, kind, quantity, and one block by kind:
  - e-voucher: code and PIN hidden until the user taps `Show`, then copyable; a button to open the voucher link; "Valid until {date}".
  - PLN token / mobile credit: the serial number hidden until `Show`, then copyable; the message.
  - physical goods: courier, AWB number (copyable), tracking number; and the recipient (name, address, postal code).
- **Never shown:** any IDR amount (reward price, fees, order value). The page shows coins only (`coinSpent`). The backend strips every IDR value from its answers (decided 19 Oct 2026).
- **API** (HSB backend, not Tada; the app token is sent): `GET /loyalty/orders?clientId=…&page=…&pageSize=…` for the list, answering `{ orders: [...], page, pageSize, total }` with `firstItemName` in each summary, newest first (settled with the backend 20 Oct 2026: `page` from 1, `pageSize` 20 by default, at most 100; the backend takes the client from the app token and answers 403 when the query's `clientId` differs; both answers wrapped in `{ success, result }`); the list loads 20 at a time and the next page on scroll, until it holds `total`; `GET /loyalty/orders/{orderReference}` for one order (403 when it is not the user's). Codes, PINs and serial numbers arrive in clear; the page hides them until asked.
- **Events:** `loyalty_orders_open` (the button on Coins), `loyalty_order_open` (`status`), `loyalty_code_reveal` and `loyalty_code_copy` (`kind`: `code` | `pin` | `serial` | `awb` | `order`), `loyalty_voucher_open`. `page` = `orders` on this page.

Still open with the backend: an item count and an image per order in the list (the list shows the first reward's name only for now).

Preview states on the new page: `orders-empty`, `orders-more`, `loading`, `error`; an order opens with `?order=<orderReference>`.

## 53. Guest mode: the pages before the user signs in (decided 20 Oct 2026, phase 3)

Users who have not signed in can open the loyalty pages to see the rewards and how to earn coins. Anything that needs an account asks them to sign up or log in.

- **Guest = no token.** When the app opens the webview without a token (`initWebview` with no `token`), the pages run in guest mode. No separate page: Home, Earn and Coins (and the bottom bar) are the same, in their guest version.
- **Sign-up prompt:** the "How to start" sheet (§49), with a first step "Create your free account" before Verify, Deposit and Trade, the programme's rate line, a `Sign up` button (app screen `/sign-up`) and "Already have an account? Log in" (`/login`). After signing up or logging in, the app does not bring the user back to these pages; they find their way back themselves.
- **What opens it:** Redeem on the balance, the balance itself, every reward card, `Explore all rewards`, `Redemption history` on Coins.
- **Home:** balance 0; the rewards grid from the guest rewards API (same data shape as the signed-in one); the recent activity card (its API needs no token); the "Earn more coins" card goes to Earn.
- **Earn:** general information only: "How to start" (four steps, the rate line "70–100 coins per lot · up to 2,000 a day", "Coins per lot depend on your trading account type.", `Sign up`, `Log in`) in place of today's figures, then the rules (hold time, crediting, expiry, new day, daily maximum; each left out when its value is missing) and Terms. No trading account, no History tab, no trade button, and no table of tiers (decided with the backend 20 Oct 2026: the detailed rates show only to a signed-in user with an eligible account). The same sentence is added to the "no live account" card of signed-in users.
- **Guest trading-task API:** `POST /pointSys/app/point/guest/tradingTask/get` (name may change), no Authorization, no `clientId`, still `x-auth-key`; the same answer as `tradingTask/get` for a user with no live account (`today` not_started, all 0, `accounts` []), read by the same adapter.
- **Coins:** balance 0 and a card inviting the user to sign up or log in, in place of the Available / Expired / History tabs.
- **Tour:** runs for guests as for everyone, except step 5 (the Coins tabs, which guests do not have): their tour has 4 steps and step 4 ends it with `Finish tour` (reviewed 20 Oct 2026).
- **Tour step 4** (everyone, 20 Oct 2026): the pop-up opens under the whole balance card rather than right under `Redeem`, so it does not cut through the "Redemption history" link. The tour's steps are otherwise unchanged by phase 3 (reviewed signed in and as a guest; no new steps for now).
- **APIs:** in guest mode the pages call only the guest APIs (rewards, trading task, recent activity) and never the ones that need a token (balance, coin lots, history, orders, tiers per account).
- **Events:** `join_step` = `signup` for guests (so every event can be split); new `loyalty_login_prompt_view` (`from`: `redeem` | `balance` | `reward` | `explore` | `history`), `loyalty_signup_click` and `loyalty_login_click` (`source`: `card` | `redeem`, like `loyalty_join_card_view`).
- **Open item:** the recent activity API (§50) does not exist yet; the guest version needs no token.

Preview state, on every page (shared): `guest`.

## 54. Event tracking review (decided 20 Oct 2026, handoff 6)

Every screen was reviewed by three reviewers (funnels, a run of every state, the GA4 data model) and cross-checked. Decided by the owner; `TRACKING.md` is the full list (33 events).

- **Fixes:**
  - `loyalty_kyc_click`, `loyalty_deposit_click` (and `signup` / `login`) always carry `source` = `card` | `redeem`, plus `from` (the button that opened the sheet) inside the "How to start" sheet. The sheet's `loyalty_join_card_view` is sent on every opening, with `source` and `from`; its `step` parameter is dropped (`join_step` says the same).
  - Each push clears every event parameter first, so GTM never carries one into a later event; every value is sent as text.
  - The tour's `step` becomes `tour_step`; tour events add `step_count` (5; 4 for guests or without a trading task; 3 when both).
  - Not changed (owner's decision): a failed real API load still shows no error card and sends nothing.
- **New events:** `loyalty_rewards_view` (`reward_count`, `has_earn_card`; the grid's first card half on screen, or at once with 0 rewards) and `loyalty_upgrade_row_view` (`tier`, `next_tier`).
- **New parameters:**
  - `loyalty_reward_click`: `position` is the rank among the rewards (the "earn coins" card is not counted); `reward_name`; `affordable`.
  - The tier sheet's `Deposit now` and `Trade with account …`: `tier`, `next_tier`.
  - Redemption history: `view` (`list` | `empty` | `detail`) on every event of the page; `item_type` and `status` on Show, Copy and Open voucher.
  - `loyalty_error_view`: `error_scope` (`page` | `order` | `more`); a failed "load more" now sends it, once per page load on Coins and on Redemption history alike (decided 20 Oct 2026).
  - Every event: `loyalty_tier`, the highest tier among the user's eligible accounts (`none` if none; not sent for guests), set by GTM as a GA4 user property. The tier table moves to `shared/tiers.js`.
- **Guests:** tapping the balance sends `loyalty_card_click` (`coins`) and `Redemption history` sends `loyalty_orders_open`, as for signed-in users; the Coins sign-up card sends `loyalty_join_card_view` (`source` = `card`).
- **Not added:** a programme-state parameter, a theme fix, a user-state user property, a load-reason parameter, and the optional ones (closing sheets, the account picker, tab and chip repeats, paging depth, the nudge, the host entry point).
- **Check:** `node tools/check-tracking.mjs` (Playwright) uses the pages and fails on any break of `TRACKING.md`.
- **GA4 settings** (owner, in GA4): retention 14 months; register the custom dimensions before launch; turn off history-based page views; key events `kyc_click`, `deposit_click`, `signup_click`, `trade_click`, `redeem_click`.

## 55. Tier label next to "Coin Balance" on Home and Coins (decided 20 Oct 2026, handoff 6)

Asked for by business users.

- **One account for the session:** the trading account Earn shows is also the one whose tier Home and Coins show. Picking an account on Earn changes it for the three pages, until the programme is closed (sessionStorage); a new session starts again from the default.
- **Default (Earn too, from the first visit):** the eligible account on the highest tier (Platinum > VIP > Standard > Micro). Several on that tier: the account the app trades with (API `selectedAccountId`) if it is one of them, else the first in the API's order. No eligible account on a tier: Earn opens on the app's account, as before, and Home and Coins show no label.
- **The label:** the same tier badge as on Earn, next to "Coin Balance", on the same line ("Coin Balance" never breaks). When the room left on that line is narrower than the badge, the whole badge (text, padding, pill) shrinks by the same ratio, down to 75% of its size; narrower still, it moves under "Coin Balance" (user, 20 Oct 2026). On Coins, where the balance sits in a card and the line is far too short on a 375px screen, the badge always hangs on the card's top edge instead: its middle on the border, on the left, above the coin (user, 20 Oct 2026). Shown only when Earn shows a tier for that account: the user has a trading task, the programme runs, nothing is left to do before earning (no KYC or first deposit pending: Earn then shows no account), the account is eligible and on one of the four tiers. Not for guests.
- **Badge colours (all pages, Earn too):** one style for the four tiers: a tinted pill with the text in the tier's hue. Grey Micro, blue Standard, purple VIP, gold Platinum. Platinum is no longer black/white: it looked like the main buttons. Each tier has one pair of colours per mode (tokens `--ui-tier-<tier>-surface` and `-text`), the same in the three places the badge sits: the account sheet on Earn, the Home page background, the Coins card edge. They are picked to stand a little off all three backgrounds (about 1.2:1 in light, 1.45:1 in dark against the nearest one), not to be the loudest thing on the page, with the text at 5:1. Opaque, so the Coins card border does not show through (user, 20 Oct 2026).
- **The app is not told** when the user picks an account on Earn: the pick only changes what the three pages show for the session. The app switches account when the user taps the trade button (`trade-account` with the account), as before (user, 20 Oct 2026).
- **Tap:** opens Earn scrolled to the account field (`trading-task.html?focus=account`).
- **Event:** `loyalty_tier_badge_click` with `tier`.
- Preview: Earn's tier and `ineligible-selected` states pin their account (`previewAccountId`, PREVIEW ONLY), as if the user had picked it.

## 56. Close button in the bottom bar: faint red blend in dark mode (decided 20 Oct 2026, handoff 6)

- In dark mode the Close (X) button of the bottom bar stays black with a faint red sheen just around the X, part of its own background, fading into the bar colour within the button. Not a shadow and no glow outside the button. It makes Close stand a little off the near-black bar so users find it more easily (first version too strong and too wide, toned down by the user the same day).
- Light mode is unchanged.

## 57. Page title in a sticky pill (decided 20 Oct 2026, handoff 6)

- At the top of the page the title ("HSB Loyalty", "Daily Trading", "Coin Balance", "Redemption history") is plain text, as before (white on Earn's night sky).
- The header stays stuck at the top of the screen. Once the page scrolls, the title turns into a small pill styled like the round header buttons (Home's help button, the back button): same surface, stroke and height, the text in the same colour as their icon; the pill and the buttons shrink together to the same size (86%). All eased.
- Earn's pill is the common one in both themes, with no special case for the sky (user, 20 Oct 2026, after two earlier versions the same day).
- Anything the pages scroll to (the account field from the tier label, the tour's highlights) stops below the header.

## 58. Recent activity card: one-line messages centred (decided 20 Oct 2026, handoff 6)

- The card keeps the height of a two-line message. A message that fits on one line sits in the middle of the card, not at the top (user, 20 Oct 2026).

## 59. Reward Store: a browse-only redemption store (Plan B, decided 22 Oct 2026, early handoff)

The Tada integration may not be ready for launch, so the pages get their own redemption store to browse rewards. Checkout is not live: it says "coming soon".

- **Only in Plan B** (switch `common.rewardStore`, §61).
- **Ways in:** every general Redeem button (balance block, `Explore all rewards`, the empty Redemption history) opens the store's Home Store tab; a reward card on Home opens that reward's page. Everyone can browse, guests and users who still need KYC or a first deposit included (replaces the "How to start" sheet on Redeem of §49 for these buttons).
- **Pages:** `store.html` with two tabs, and `reward.html?id=…` for one reward.
- **Top of the store (both tabs):** the store's icon (a 3D deep-blue gift box in a round white badge in both themes; once the header is stuck the badge melts away and the gift and title make one pill), "Reward Redemption", and the user's balance, small, in one pill with a thin line between the coin and the number. The Home Store tab has a deep blue background (after a reference picture; the deep version chosen over a lighter wash, 22 Oct 2026; since 22 Oct 2026 the Categories tab and the reward page share the look, their background staying put while the page scrolls): solid brand blue behind the top bar, the banner and Popular Rewards' heading, with white text there, fading to a light tint behind Popular's cards. It sticks to the top like Loyalty's header (§57): once the page scrolls, the icon and the title become one pill and shrink together with the balance (user, 22 Oct 2026).
- **Bottom bar of the store:** a Back button on the left (where Loyalty has its Close), then the tabs Home Store and Categories (named Rewards until 22 Oct 2026), with 3D artwork like Loyalty's tabs (a store and a gift box; light, dark and selected versions). Back returns to the Loyalty page the user came from.
- **Home Store tab:**
  - A decorative banner of rewards (an image, no function), deep navy, darker than the page's blue, with white text, for a neutral look (chosen 22 Oct 2026 over orange-to-pink, white-lilac and yellow).
  - **Popular Rewards:** 8 rewards in one row that scrolls sideways. **F&B e-Vouchers:** 4 rewards of that category, in a layout made for vouchers (tickets). **Tour & Travel:** 4 rewards of that category in a promo panel of its own, after a reference picture (user, 22 Oct 2026; first draft, details to come): the purple blend of the design tokens (`--blend-pink-bg`) with soft champagne-gold rays from above the title, fading out before the cards, a big white outlined title, a frosted ribbon, cards in a sideways row (about 1.7 on screen), and `See all` on the panel's bottom edge. Each card is white, drawn slightly tilted (its top-left corner raised) over a purple layer showing at its bottom right; a diagonal "Special" sash crosses its picture's top-left corner, in the Hot label's fire colours (fixed in the front end, not from the API); the price (coin and number) is under the name (user, 22 Oct 2026). Each has `See all`, which opens the Categories tab on that category.
  - The front end fills the three sections from the one catalog list, with no reward twice: first F&B (its first 4 in the catalog's order), then Travel (its first 4), then Popular from the rest (rewards marked `hot` first, then one from each category in turn). A section with no reward is hidden.
- **Hot / New label** (on the square reward cards, Popular and Categories; F&B tickets and Tour & Travel cards have none (F&B: none wanted, user 22 Oct 2026; Travel has its Special sash); on the reward page it sits before the name instead of on the picture, rounded all round, user 22 Oct 2026): inside the picture's frame, in its top-left corner: the corners that touch the frame are square (the picture's rounding clips the outer one), only the free bottom-right corner is rounded (user, 22 Oct 2026, after trying a band rising above the picture). Hot follows the HOT badge of Loyalty's bottom bar: glossy deep-red core, blazing orange ends, an amber-to-yellow glow blending in from the bottom (no sharp rim), "HOT" in capitals (tokens `--ui-hot-*`); New stays brand blue (user, 22 Oct 2026).
- **Cards in dark mode, every page of the store:** the reward and voucher cards are frosted glass over the blue background (chosen 22 Oct 2026 over the light-mode look, a blue-black and the plain dark card). On glass the price is white and the coin has a soft white glow behind it, so it does not sink into the blue.
- **Categories tab** (`tab=rewards`; called Rewards until 22 Oct 2026): the top bar scrolls away and the chips row sticks to the top instead, same size, on a blurred band of the top blue once stuck (user, 22 Oct 2026). Category chips in one scrolling row (the standard chips): `All` (selected first, every reward), the five categories, and `More categories` at the end. A category shows its rewards from the list, then a small card saying more rewards are coming soon. `More categories` shows a card, centred: the pile of rewards from the banner on top, then 2,000+ rewards and more categories coming soon.
- **Categories** (keys from the API, names in the copy file): Gadget & Electronics `gadget_electronics`, Tour & Travel `tour_travel`, Shopping e-Voucher `shopping_voucher`, F&B e-Voucher `fnb_voucher`, Home & Living `home_living`. A reward with no or another category shows only under `All`. (Tada may export its real categories; the list may change then.)
- **Reward page:** back button (to where the user came from); one card holding the picture at the top (inside the card, like the store's reward cards), then parts split by thin lines: category, `Hot` / `New` and name, price in coins; the user's balance against the price; the one-line description (user, 22 Oct 2026); a `Checkout` button at the bottom. Checkout opens a bottom sheet. A signed-in user without enough coins: "Not enough coins yet", how many more, trade more to collect them, and `Learn how to earn coins`, which opens Earn (left out when there is no trading task) (user, 22 Oct 2026). Otherwise: checkout is coming soon, keep trading and collecting coins to redeem when it launches; guests also get `Sign up` and, next to it and lighter, `Log in` (user, 22 Oct 2026).
- **Data:** the same catalog API as Home (§49), extended by the backend: every reward on show for the user's group (about 50), each with `category`, `description`, `badge` (`hot` | `new` | null) and `showOnHome`; Home's grid takes the rewards with `showOnHome`. No terms or details field (the store is not live), no money values.
- **Events:** none new for now (a later round).
- Delivered to the front-end developer as an early handoff, before the backend's API changes.

## 60. HSB's own endpoints moved to /app/point, all POST (confirmed by the Tada integration backend 22 Oct 2026)

Replaces the paths of §49, §50, §52 and §59 (the answers are unchanged). Same host and `/pointSys` context path as the loyalty API: `{host}/pointSys/app/point/…`. Bodies: only the fields below, no `timestamp`. Headers: signed in, the app's token; guests, the app's static key only (no Authorization); the key's final name and the signed-in auth are to be confirmed with the backend developer when the endpoints are handed over.

- Rewards: `POST /app/point/catalog`, body `{ clientId }`, app token (guests: the app's static key only, as for the activity). **One endpoint for everyone:** guests send `clientId` null and get the default group's rewards (`/loyalty/catalog-guest` is gone). It answers every reward on show (about 50) with `id`, `name`, `points`, `image`, `category`, `description`, `badge`, `showOnHome`, by `sort_order`; Home keeps those with `showOnHome`.
- Recent activity: `POST /app/point/activity`, `x-auth-key` header only (no token, no clientId).
- Redemption history: `POST /app/point/orders`, body `{ clientId, page, pageSize }`; one order: `POST /app/point/orders/detail`, body `{ orderReference }` (was `GET …/orders/{orderReference}`).
- Tada SSO for the app (when checkout goes live): `POST /app/point/redeem/session`, body `{ clientId }`.

## 61. Plan B is a switch (decided 22 Oct 2026)

The Reward Store of §59 is not always on: it is Plan B, used only if the Tada integration is not ready.

- **Switch:** `common.rewardStore` (false by default). A setting on HSB's side, not from the loyalty API. Preview: shared state `plan-b` ("Plan B: Reward Store").
- **Off (default):** Redeem buttons behave as in §49: users who still need KYC or a first deposit get the "How to start" sheet; everyone else the Tada intent (`redeem`, `reward`). The recent activity shows coin and reward entries.
- **On (Plan B):** Redeem and `Explore all rewards` open the Reward Store, a reward card opens that reward's page, for everyone (§59); the recent activity shows coin entries only, since nothing can be redeemed yet. (With the real API there are no redemptions to show anyway; the filter makes the mock match.)

## 62. Events for the Reward Store (decided 23 Oct 2026, handoff 7)

Planned by 3 reviews (business, engineering, UI coverage) with a cross-review; approved by the owner. The full list is in `TRACKING.md` (section H).

- **Purpose:** measure demand while checkout is not live: who enters the store and from where, what they browse, which rewards and price levels they want, how many try to Checkout with or without enough coins, and whether the store sends users to Earn and guests to sign up.
- **New events (4):** `loyalty_store_section_view`, `loyalty_category_view`, `loyalty_checkout_click`, `loyalty_earn_more_click` (38 in all). Reused: `loyalty_page_view` (`page` = `store` / `reward`), `loyalty_reward_click`, `loyalty_nav_click`, `loyalty_login_prompt_view`, `loyalty_signup_click`, `loyalty_login_click`, `loyalty_error_view`.
- **New parameters:** `redeem_mode` (every event: `tada` / `store`), `entry` (store and reward page: how they were reached; Back and reloads read `return`), `section`, `filter`, `category`, `badge` (the label the user saw), `outcome`, `price_range`, `short_range`. `view` gains store and reward values.
- **Not tracked:** closing a sheet, the banner, the balance pill, scrolling a row, reaching the end of a list.
- `affordable` is no longer sent for guests (their balance is always 0), on Home too.
- **Before Plan B is turned on:** register the 9 new GA4 dimensions; mark `loyalty_checkout_click` and `loyalty_earn_more_click` as key events; confirm the price and shortfall cut-offs against the real catalog.

## 63. Sort on the Categories tab (decided 23 Oct 2026, handoff 7)

- A round sort button (icon) at the right end of the category chips row. It stays put while the chips scroll, and sticks to the top with them.
- Tapping it opens a bottom sheet "Sort by" with two choices: **Coins: low to high**, **Coins: high to low**; none is chosen at first (the catalog's order). Tapping a choice applies it at once and closes the sheet; there is no Apply button. Tapping the choice already chosen takes it off and the list goes back to the catalog's order.
- The order applies to every category and stays when the category changes. Rewards with the same price keep the catalog's order. Kept in the address (`sort=price_asc|price_desc`), like the tab and the category, so a reward's Back returns to the same order.
- Once the list is sorted by price, the button turns solid white (like the selected chip). It is off on "More categories" (no list there).
- If the row is stuck at the top when a new order is chosen, the page scrolls back so the first reward shows under the row.
- Not tracked: no event for sorting (owner's decision).

## 64. Reward page: the balance bar's filled part is green (decided 23 Oct 2026, handoff 7)

- The part of the bar already collected is green instead of brand blue, so it stands out. New token `--ui-progress-done`: `#29896e` (Green/500) in light mode, `#37b793` (Green/400) in dark mode.
- Measured on the page: light 3.7:1 against the bar's track and 4.3:1 against the card; dark 4.8:1 against the track and 3.8:1 against the glass card (at least 3:1 for a graphic). The brighter green in light mode would be only 2.1:1 against the track.

## 65. /app/point requests use the loyalty API's envelope (correction, 23 Oct 2026, handoff 7)

Corrects §60 ("no `timestamp`", header name to confirm), after the Tada integration backend read the code the backend developer delivered:

- The `/app/point` endpoints go through the app's standard request filter: **the same request envelope as the loyalty API** (signed body, `timestamp` in seconds **required**, refused outside a 24-hour window) and the same headers: signed in `authorization` = the app's JWT; guests only `x-auth-key` with the same static value as the loyalty API's no-login calls.
- Only the path and the business fields differ: catalog `{ clientId }` (null for guests); orders `{ clientId, pageNo, pageSize }` (**`pageNo`**, not `page`); order detail at **`POST /app/point/order/detail`** (`order` singular; §60 said `orders/detail`), `{ clientId, orderReference }`; redeem session `{ clientId }`; activity no business field.
- Base unchanged: `{host}/pointSys/app/point/…`.

## 66. Order detail: Tada's order passed through, joined with the list (decided 23 Oct 2026, handoff 7)

From the backend code, settled with the owner through the Tada integration session:

- `POST /app/point/order/detail` `{ clientId, orderReference }` is read live from Tada and passes Tada's JSON through: `{ status, orderReference, orderNumber, recipient, orderItems, payment, fees }`. Items: `itemName`, `itemType`, `status`, `quantity`, `price`; e-vouchers `egiftDetail { evoucherCode, pin, evoucherLink, expiredDate }`; PLN / mobile credit / e-wallet `vendorDetail { serialNumber, vendorMessage, vendorStatus }`; goods `tracking { awbNumber, shippingCompany, trackingNumber }`. Recipient `{ name, email, address, postalCode, cityId, areaId }`: name, address and postal code are shown. Field names follow Tada's documentation: to be checked against a real order.
- The detail's coins, order date and status come from that order's row of `/app/point/orders` (the front end joins them); the backend does not enrich the detail for now.
- Not sent by any endpoint for now: when the status last changed (the "Updated …" line is hidden) and whether the coins were refunded (no green note). To be added later if needed.
- Never shown (IDR): items' `price`, `fees[].amount`, any amount in `payment`. Statuses as §52 (`onprocess` is read as `on process`), for the order and each item.

## 67. `client_id` on every event (decided 23 Oct 2026)

The developer's version sends `client_id` (read from the app's token) with every event of a signed-in user; guests have none. Kept by the owner's decision; `TRACKING.md` now lists it among the parameters sent with every event. The reference demo has no token and does not send it.

## 68. E-wallet top-ups get their own label (decided 23 Oct 2026)

Tada's `itemType` `ewallet` (an e-wallet top-up, e.g. OVO or GoPay) shows as "E-wallet top-up" (`orders.type.ewallet`) in Redemption history instead of the generic "Reward", and is sent as `item_type` = `ewallet` (it was `other`). Its `vendorDetail` shows like a PLN or mobile-credit item. Other unknown kinds still read "Reward" / `other`.

## 69. /app/point settled after QA on UAT (23 Oct 2026, handoff 7)

The Tada integration backend QA'd the endpoints on UAT (34 of 34 calls passed, database checked). On top of §65–§66:

- `x-auth-key` (the app's static key) on every call; without it, `ERROR_EMPTY_AUTH`. Signed in, also `authorization`. Guests send `clientId` 0 (null is read the same).
- Catalog: exactly 8 fields per reward, no money value; every enabled reward (Home picks with `showOnHome`). A client group with no programme gets an empty list.
- Orders: exactly 6 fields per order; `pageSize` 20 by default, at most 100. `coinSpent` null until the order has a coin transaction: no amount is shown. `firstItemName` null when the order has no items: the row reads "Reward".
- Activity: body `{}`, a public feed for guests too (guests' access granted by the backend, 23 Oct 2026). Coin entries `{ type, client, points, at }`, gift entries `{ type, client, reward, at }`. Masked client ids: 2 first + `***` + 3 last; ids of 5 characters or fewer: `***`. An entry without `client` is kept and reads `***`.
- Order dates are ISO 8601 UTC (`2026-10-23T03:00:00Z`), not the zone-less form first reported (§65); the zone-less form is still read, as WIB.
- Order detail: voucher codes, PINs and serial numbers come only to the order's owner and stay hidden until Show (§52).

## 70. Order detail finished later (decided 23 Oct 2026)

The order detail (§66) is wired from Tada's documentation only: a real answer exists only once the Tada integration is live with real orders. Its field names are checked against a real answer then, and the adapter corrected in a later handoff. Not urgent: launch can go ahead with it unfinished.

## 71. The coin balance shrinks to fit (decided 23 Oct 2026, handoff 8)

The balance number (Home, and the balance card on Coins) stays on one line. When it is wider than the room left next to Redeem, the whole number shrinks by the ratio that makes it fit, with no lower limit; it never wraps, is never cut and never runs under Redeem. Measured again on rotation, once the web font has loaded and whenever the number changes (the tour's count-up). Preview: state `big-balance`.

## 72. Guests have no trading task, for now (decided 24 Oct 2026, handoff 8)

The backend has no guest trading-task endpoint and told the developer guests do not need one, so for now a guest has no trading task. This replaces the Earn and API parts of §53: no `guest/tradingTask/get` call (the endpoint was only ever our proposal); the programme reads as "no trading task" for guests, as for a signed-in user without one: no Earn tab in the bottom bar, no "Earn more coins" card on Home, a 3-step tour (steps 1, 3, 4; `Finish tour` on step 4), no rate line in the sign-up sheet, the time from the device, and events with `has_task` = `false` and `credit_mode` = `none`. Everything else in §53 stands (balance 0, the sign-up sheet, rewards and activity, the Coins card). Earn opened directly shows "How to start" and the rules the front end holds, nothing to tap but Sign up / Log in; nothing links there. If product wants Earn back for guests, the backend adds the endpoint and §53 applies again. Status 24 Oct 2026: the owner has sent the endpoint (G-1) to the backend together with the tier fields of §51 (G-2); the pages stay as described here until both are on UAT, then both are tested together and guest Earn is brought back in a later handoff.

## 73. The Reward Store and a reward's page: loading and failed to load (decided 24 Oct 2026, handoff 8)

Like the other pages (§44): while the data is on the way, the top bar and grey placeholder cards; when it could not be loaded, the error card with `Try again`. The balance pill is left out of the top bar (nothing to show yet). Back always stays: in the store, the bottom bar keeps Back and the two tabs (the tabs do nothing until the data is there); a reward's page has no bottom bar, so its Back is in the top bar, as on an order's details. Rule for any page: Back goes in the bottom bar only when the page has one, otherwise at the top left. Preview states `loading` and `error` on both.

## 74. The Plan B switch lives in Firebase Remote Config (decided 24 Oct 2026, handoff 8)

The developer reads Plan B (`common.rewardStore`, §61) from Firebase Remote Config, so it can be turned on and off from the Firebase console without a new build; accepted. Rules:

- **UAT and production use separate switches** (a separate key or project), so testing Plan B on UAT never turns it on for real users.
- **Waits at most 3 seconds** for Firebase. When it is slow or fails, the last value the device fetched is used. So a slow network never flips a user between the store and Tada from one visit to the next.
- **When the device has never fetched a value** (its first visit, Firebase slow or failing), the switch reads as the mode of the launch: **on (Plan B)**, since the launch runs Plan B (owner, 24 Oct 2026). The default is set per environment, so it can go back to off when Tada is ready, together with the switch on the console. Seen on UAT: on a first visit Firebase needs two calls and missed the 1.5-second wait, so the first page read off.
- A change on the console reaches a user the next time the loyalty pages are opened, once the device's fetch interval has passed (30 seconds on UAT, 5 minutes in production); an open page keeps its value.

## 75. Interface language: English, Indonesian or Chinese, from the app (decided 24 Oct 2026, handoff 8)

The pages follow the app's language: Indonesian → Indonesian, Chinese → Chinese (Simplified), anything else → English. Replaces "Final UI language TBD" (§1, §8). Built in handoff 8.

- **Copy:** one file per language, the same keys: `copy/en.json`, `copy/id.json`, `copy/zh.json`. Indonesian and Chinese are translated by Claude; Chinese is final as it is (no human review, the owner's call). Indonesian will be reviewed later by a native speaker, through a review page listing every text by key, with the screen where it appears (to build later).
- **Kept as they are in every language:** `HSB Loyalty`, the tier names (Micro, Standard, VIP, Platinum), `WIB`, `PIN`, the "HOT" artwork on the Earn tab and Earn's cup, and what the backend sends (reward names and descriptions, the activity's reward names, order item names).
- **Numbers:** English and Chinese 12,450 and 3.5; Indonesian 12.450 and 3,5 (`copy.locale` `en-GB`, `id-ID`, `zh-CN`). Amounts in dollars likewise ($1.000 in Indonesian).
- **Dates:** English `19 Oct 2026`, Indonesian `19 Okt 2026`, Chinese `2026年10月19日` (the copy's `date.format` and `months`); the calendar's month header `Oct 2026` / `Okt 2026` / `2026年10月` (`cal.month`). **Times** read `14:12` in every language (24-hour, with a colon, as in the rules' `00:00 WIB`).
- **Chinese text** uses the phone's own Chinese font (the bundled Inter has no Chinese letters); the page's `lang` is set so the phone picks it.
- **How the app tells the pages:** the app adds its language to the page's address (answer from the app team via the developer, 26 Oct 2026), as `?lang=` like the preview, kept on every link between pages. The pages accept `id` (also Android's old `in`), `zh` (any `zh-…`, `zh_CN`) and treat anything else, or nothing, as English. Preview: `?lang=id|zh`, or Language in the States panel.
- **Events** are unchanged: their values never carry on-screen text.
- **Backend content stays Indonesian** (owner, 24 Oct 2026): reward names and descriptions, and the Terms & Conditions document, exist in Indonesian only and show as sent in every language; the pages never translate them.

## 76. The way up points to the highest tier the deposit already reaches (decided 26 Oct 2026, handoff 9)

Refines §51. When an account's lifetime deposit already passes the threshold of more than one tier above its own (its group has not been changed yet), the upgrade row and the tier sheet point to the **highest** of them, not to the next one: a Micro account with $50,000 deposited reads "Upgrade to Platinum and earn up to …", "$50,000 of $5,000 deposited" and "Your deposits already reach Platinum. Your account moves up soon." When the deposit reaches no tier above, nothing changes: the next tier and "Deposit $… more" as before. Events keep `next_tier` = the next tier. Front end only (thresholds are in the front end; `group` and `lifetimeDeposit` come from the API). Preview: state `tier-reached-far` on Earn.

## 77. Guests see Earn again (decided 26 Oct 2026, handoff 9)

The backend has put `guest/tradingTask/get` (G-1) and the tier fields of §51 (G-2) on UAT, accepted on 26 Oct 2026 (`POST /pointSys/app/point/guest/tradingTask/get`, no token, `x-auth-key`; the same `program` as a signed-in client without a live account, `today` all 0, `accounts` [], no `tiers`). §72 is withdrawn and §53 applies again: guests have the Earn tab, the "Earn more coins" card, a 4-step tour, the rate line in the sign-up sheet, the server's time, and events with the programme's `has_task` and `credit_mode`. If the guest call fails, the page shows its error view, as for any other failed call (§44).

## 78. Answers from the app team (via the developer, 26 Oct 2026)

- **Language:** the app puts it in the page's address (§75).
- **Guests:** the app calls `initWebview` also without a token; the pages then run as a guest (§53). Settled.
- **Deposit from the tier sheet:** the developer passes the account and the amount (§51) and handles them on the client portal side himself. Settled.


## 79. Lots show up to 2 decimals (decided 26 Oct 2026, handoff 10)

Bug found on UAT: a day of 11.02 lots read "11.0 lots" (the page rounded every lot figure to one decimal, so a 0.01-lot trade read "0.0 lots"). The smallest MT5 order is 0.01 lot, so lots now show **up to 2 decimals, without trailing zeros**: `11.02 lots`, `1.5 lots`, `10 lots`, `0.01 lot`, `0 lots` (Indonesian `11,02 lot`). Applies to "You traded" on Earn's Today card and to every day of the Earn history. Replaces the one-decimal examples of earlier sections ("2.0 lots" now reads "2 lots").

Also: in the tier sheet, the amount deposited rounds **down** to whole dollars and the amount still to deposit rounds up (as the Deposit button's amount does), so "$999 of $1,000 deposited" never reads as "$1,000 of $1,000" next to "Deposit $1 more".

**"You traded" shows the lots actually traded** (owner, 26 Oct 2026): `today.lots`, every valid position closed today, whether its coins have arrived or not, and still rising after the daily maximum (31.02 lots on a capped day, not the 20.2 that earned coins). Was `today.lotsValid` (lots already turned into coins, §41 "lots and coins move together"), which stopped at the cap. So right after a trade the card reads its lots and 0 coins while the coins arrive (up to 15 minutes); a delayed programme now shows the day's lots (0 coins) instead of 0 and 0 (eases the known gap of §41). Positions held under the minimum time are still not counted (the backend leaves them out of `lots`).

**Open, for the backend:** the Earn history's `days[].lots` is the converted figure (like `lotsValid`). Until the backend also sends the lots traded per day, today's history row can read fewer lots than the Today card (while coins are on the way, and on a capped day).

## 80. Redesign on the HSB design system (decided 2 Nov 2026, handoff 11)

Loyalty moves from tokens v3.13 (Figma base, blue) to the app's design system, `hsb_app/docs/redesign/TOKENS.md`. Visual only: data, events, intents, tour targets, states and copy stay. This section replaces the visual parts of earlier sections; their behaviour stands.

- **§13, §34:** cards have no shadow and sit on the system's two surfaces, light tone R3 (page `#F8F8FA`, box `#ECECEF` (the owner, 5 Nov; was `#E8E8EB`); dark `#0E0E10` / `#222225`): each surface takes the opposite colour of what is under it, at any depth. Every neutral surface carries the TOKENS §4.0b rim (Modern; UI Designer 1's ruling, TOKENS §7.32, 4 Nov); the earn card keeps its own §4.4 rim instead. Was "flat, no rim" on the 2 Nov set.
- **§49 heading:** the description under "Redeem coins for rewards" is not shown; a section heading stands alone. The copy key stays.
- **§19, §56:** Close is a 58 circle beside the bar, in the bar's fill. Its X stays red and heavy, and dark mode keeps a faint red sheen inside the button (the user, 2 Nov). The Earn tab keeps its HOT image, its red flash every 6.5 s and the badge's float (the user, 2 Nov). Bottom bar: tab bar material with the app's glass lens (the user, 2 Nov). A tab's art stays an image, so the app's icon select animation does not apply.
- **§48:** no glow behind the balance coin.
- **§49:** the backdrop behind reward images is neutral sunk, the earn card is charcoal so the lime coins stand out, with the brand rim and the twinkling plus signs (a Loyalty-only exception to the brand card, not for other surfaces), the card's Redeem is the 28 soft pill. Redeem still asks for KYC and a first deposit.
- **§51, §55:** tiers keep their order of hues, grey, blue, violet, gold, on the new colours. Platinum does not swap on Premium.
- **§57:** the title is centred on the page between the back button and the page's button (the user, 3 Nov; Loyalty's own, not the app's header). At the top it is plain text; on scroll it goes into a pill like the round header buttons, the system's one-line header. On Earn the dark sky pill and white title turn when the Today card reaches them.
- **Fonts:** Stolzl, Book, Regular, and Medium for section headings. The files are not in this repository (`assets/fonts/stolzl/` is ignored).
- **New:** Premium swaps the brand to gold through `data-premium` on `<html>`.
- **§52, §55, Home:** Redeem on the balance has no gift icon; the tier label shrinks to 90%, not 75%, then wraps; the expiry notice is the system's warning card.
- **§15, Earn:** the account field keeps one line as handoff 10: number and tier on the left, eligible on the right. Long labels shrink the gaps to 4, then both tags together to 86%; past that the eligible tag wraps, still on the right. A sheet's rows share one size. The How it works / History tabs sit on a capsule (TOKENS 8.3). Waiting for the app to switch the account is the logo loader in its chip. The ineligible notice is a warning card with the alert icon, and the date filter stays on one row, scrolling sideways.

- **§15, §23, §34, Earn hero:** in place of the diagonal streaks, a soft halo and rays of light spread out from the cup (the user, 3 Nov), bright during the burst, then dimmed with the rewards so the content below leads; dimmer still on Ended and absent while loading or on a load error. The cup is lime with no candlesticks. On the first draw eight rewards burst out from behind it and frame it, the cup pops with a one-off flash and the HOT badge, then the rewards dim. A tap on the cup bounces it with its badge, and a tap on the cup or a reward shows the hold's look at 30% for a moment, a taste of it; holding the hero brings the rewards back in full, lights the halo and zooms the cup until the finger lifts (the user, 3 Nov; decorative, no event). The top-tier upgrade row has a gold crown; the tour keeps its own.
- **§16, §36, §52, Coins:** the tabs are the capsule with the glass lens, as on Earn. "Redemption history" is the balance card's last row, across the card under a line, in place of the small link under Redeem, so the balance keeps its room on narrow screens; the tier tag still hangs on the card's top edge. "Coins expiring soonest are used first." is a quiet line over the list, not a box. Empty tabs show the same empty line as Earn's history. The tab's blocks sit closer together than the page's sections.
- **§53, Coins paging:** Retry on a failed page turns to the spinner at once: the next page is asked for before the list redraws (`loadMore()` before `render()`); one request, as before (UI Designer 1, 5 Nov).
- **Tab and nav taps:** a pointer's own click on the bottom bar or a capsule tab bar is dropped once per gesture, however long the press or drag, so `loyalty_nav_click` / `loyalty_tab_click` fire exactly once (UI Designer 1, 5 Nov).

## 81. Numbers read the same in every language (decided 9 Nov 2026)

The user: Indonesian shows numbers like English, a comma for thousands and a point for decimals: `3,100` coins,
`11.02` lots, `$1,000`. This replaces §75's Indonesian number format (`3.100`, `11,02`). Dates and words stay
Indonesian ("19 Okt 2026"). `copy/id.json` `locale` is `en-GB`, the same as English; Chinese already read this way.


## 82. Small screens and large text (UI Designer 1's fit review, 11 Nov 2026, handoff 11)

Every page keeps its content inside its boxes at any width down to 160 CSS px (320 at 200% page zoom) and at any phone
text size, by the app's rules (TOKENS §3.4, §12). Layout only: copy, values and number formats stay.

- A text block shrinks as one (one ratio per element) to 80% of its size at most; past that it takes its alternate
  layout (the figure on its own line, the rate under its label, the tags under the number, the side column under the
  name). The rows of one list change together.
- Large text (the phone's text size above 1) never shrinks text: it wraps or moves. Buttons, tags and tabs grow at most
  1.3 times. Page zoom is not large text.
- Money, account numbers and order numbers are never cut. Money wraps only between digit groups; a figure that would
  take 3+ lines beside something takes its own line ("a small miss wraps, a big miss moves").
- Pinned bars together take at most half the screen; past that, information (the store's balance) scrolls with the
  content and the primary action (Checkout) stays pinned.
- The store and reward top bar: the balance shrinks to its floor first, then the title ends in "…" by whole words; when
  not even a word fits, the balance takes its own line and the title is centred. A title row never shows an empty pill.
- The store banner grows to hold its text. The reward page leaves room under its content equal to the Checkout bar's
  real height.
- Content lying under a pinned bar before the user scrolls is accepted, as long as it is reachable by scrolling.

## 83. No zoom, the tax line, the order time (the user, 18 Nov 2026, handoff 11)

- **No zoom:** the pages do not zoom (no pinch, no double tap), so they feel like the app, not a browser. The phone's
  text size still applies (§82).
- **Tax line (temporary):** under the price of every reward card on Home, a small line in a quiet colour: EN "Prices
  exclude taxes and fees.", ID "Harga belum termasuk pajak dan biaya.", ZH "价格不含税费。". One line, shrunk to the
  card's width with no lower limit (very small text is accepted); in large text it wraps instead. It must be easy to
  turn off: one switch in code.
- **Order time:** the backend's `order/detail` sends `orderTime` (17 Nov). The order detail's row shows the date and time
  from it (the list's date when it is missing) and is labelled "Order time" / "Waktu pesanan" / "下单时间" (was "Order
  date"). One row, not a second one: the time was already shown.

## 84. Brand 2026 colours, brand only (the owner, 18 Nov 2026, handoff 12)

- The brand colours follow the Brand 2026 palette, the same as the HSB app and the payments web: brand text and marks
  `#546300` in light, the selected rim `#A7C601` / `#DAF934`, the soft brand tint `#E0E2D6` / `#29292B`, the
  primary-button gradient `#A7C601 → #C2E600 → #A7C601` in light and flat Volt `#D1F801` in dark, and the logo gradient
  `#A7C601 → #7D9501 → #A7C601` in light and flat Volt in dark.
- Everything else stays as it was: page and box surfaces, text, lines, status colours, badges, tiers and the Premium
  gold. The designers' warm neutrals and new status colours were tried and turned down.
- Source: the app's R3 token file (hsb_app commit 01408f66). Loyalty changes token files only.


## 85. Glass only on the bottom bar; smoother pages (the user, 19 Nov 2026, handoff 12)

- **Earn's and Coins' tabs** ("How it works / History", "Available / Expired / History") have no lens and no glass. They
  are the plain capsule of the app's category bar (TOKENS 8.3): the track, and under the selected tab a pill in the
  page colour (light) or `#2E2E32` (dark) that slides to the tab the user picks, with the app's switch motion. The tab
  changes at once.
- **Glass (a blur of what is behind) only on the bottom bar**, with its lens. The header's fade, the Today panel and the
  store's chips, stuck chip band and dark cards keep their tint without the blur. The scrim behind a sheet keeps its
  blur.
- **The pages must not stutter** on scroll, on the bottom bar or in the tour. The bottom bar's lens refracts only while
  it shows, and no animation reads the page's layout in every frame.
- **The tax line goes** (§83): "Prices exclude taxes and fees." no longer shows under the reward cards' prices. The
  switch is off; the copy key stays in case it comes back.

## 86. Android: no glass at all, a plain rim (the user, 19 Nov 2026, handoff 13)

- On Android the pages still stuttered after handoff 12 (desktop was smooth). Tested with a software GPU standing in for
  a phone's: the bottom bar's blur was most of the GPU work while scrolling, the masked sweep rims came next.
- **No glass anywhere,** the bottom bar included: its translucent colour is laid over the page colour, so it looks the
  same over a plain page and nothing shows through. The lens keeps its lift, magnified row, rim and fringe, without
  refracting the screen behind it. The scrim behind a sheet has no blur.
- **The rim is one colour,** the mean of its sweep, drawn as a plain border: no conic gradient, no mask.
- **Looping animations pause while the page scrolls** (the HOT badges, Home's earn card, the nav icons' pop, Earn's
  floating HOT) and resume 150 ms after the last scroll. At rest they look and move as before.

## 87. A trading account that was never funded (the user, 26 Nov 2026, handoff 14)

- Backend: `tradingTask/get` sends `accounts[].activateTime` (ms; `0` = the account was never funded, e.g. a live
  account just opened), and a not-yet-activated account now gets its MT5 group, so it can be eligible. Checked on UAT
  with a client who deposited into one account and opened a second one.
- Before: such an account looked like any other (tier, "Eligible", upgrade row, rates) and the card ended with
  `Trade with account …`, an account with nothing to trade with.
- **Now (option B of the review, the user's choice):** an eligible account with `activateTime = 0`
  - its tag reads `Not active` (yellow) instead of `Eligible`, in the account field and in the account sheet; the tier
    tag stays;
  - under the account field one card in the upgrade row's tint: the money-bag art, `This account is not active yet`,
    `Deposit into this account to start trading and earning coins.` and the button `Deposit to account {account}`. It
    takes the place of the upgrade row and of the trade button. The rates table stays, so the user sees what the
    account will earn;
  - the button opens the app's Deposit screen for that account (intent `deposit` with the account, as the tier sheet's
    button), event `loyalty_deposit_click` with `source` = `inactive`.
- Only reachable after a first deposit into another account: before that Earn shows "How to start" and no account card.
- **The default account** (spec §55) leaves never-funded accounts out when a funded account is on a tier, so the pages
  do not open on a new, empty account. The user can still pick it.
- An ineligible account is unchanged (warning and `Switch to an eligible account`), funded or not. A backend that does
  not send `activateTime` reads every account as funded.
- Released on its own: on PRD on Saturday 28 Nov 2026; later fixes wait for the following weekend (the user).


## 88. Tier card on Home (the user, 27 Nov 2026, new package)

- Under the Coin Balance card, a card with the account's tier: one line with `Your tier` and its name (no mark), and
  on the right `Next tier` and its name in the brand colour (`Top tier` on Platinum), then the four tiers as one compact
  segmented bar (28px, the current tier 36px),
  the same as in Earn's tier sheet (shared `tierLadder`; it replaces the dot stepper there too): each segment holds
  its tier's name; the tiers below are filled with the brand with a tick before the name; the account's tier is a
  larger raised block, rounded on every corner (first and last tier too), with a gradient (a soft light over the
  top, and the colour deepening to a darker, richer lime
  (gold on Premium) towards its edge all round; no 3D rims or shadow) and a soft brand glow, so its edge
  never melts into the flat tiers before it; later tiers stay on the grey track. The next tier follows the same rule as Earn (§76, shared
  `targetTier`: the highest tier the lifetime deposit already reaches, else the next).
- Same account and the same conditions as the tier label on the balance (§55): not for guests, without a trading
  task, once ended, before the first deposit, or when the account is on no tier.
- Tapping it opens Earn on the account field (`?focus=account`), event `loyalty_card_click` `target=tier` with `tier`.
- Tier badges (Animation session, approved 27 Nov; bright hexagons since 27 Nov afternoon, option B; `assets/images/tiers/<key>.webp`, 60px tall): in the bar on every
  tier, before the name (16px on the account's tier, 14px on the others). The done tier next to the raised block runs
  on under it, so no gap opens at the block's rounded corner. The bar's
  columns size to their content so no name is cut on a 360px screen. The tier labels show the badge (16px) too:
  Earn's account field and account sheet ("Choose account"), and the Coins card's label, and now sits on a solid base (the see-through tint let the card's border show through it).
- Home's Coin Balance card no longer carries the tier label (the tier card says it); the Coins page keeps its label on
  the card's top edge.

## 89. Home catalog in three parts: deals, More rewards (the user, 1 Dec 2026, new package)

Brief from the Home Catalog session (API owner; doc-site nemodao.github.io/lytpg_home_catalog), decisions by the user.

- A new endpoint, POST /app/point/catalog_strategic, sends Home's rewards in three parts, personalised on the coin
  balance: `section` p1 (deals: gifts just out of reach, up to 4), p2 (pricier, up to 6), p3 (cheaper, up to 4). Same
  item fields as /catalog (`image` is a URL) plus, on P1, `discountPct`, `originalPoints` (struck) and
  `discountExpiration` (UTC, one for all deals). `points` is the real price. Guests send `clientId: 0` and
  `clientGroup: "direct_client"`; signed-in users send no group.
- A switch (data-source CATALOG_STRATEGIC) picks it; off = the flat grid as before. Off until the endpoint is live.
  No second Home kept alongside: once on, the flat /catalog stays only for partners.
- Deals: on a big sale card in the HOT label's fire (after a flash-sale reference, the user, 1 Dec 2026): the title
  "Limited Sales" (was "Flash sale"; the user, 1 Dec 2026) drawn as a sticker (lightning bolt, yellow fill, thick deep-red outline, a little tilted), one countdown
  in a white pill under it ("● Ends in 4d 09:24:56"), the deal cards inside. Once the deals end, the plain cards show
  under "Redeem coins for rewards", without the sale card.
  Cards two per row; an odd last one takes the row, picture on the left. Each: % off on the picture, the name, the
  price with the struck price beside it, a progress bar (balance / price), "Earn N more" and a button "Trade X lots
  more" (the user, 1 Dec 2026). N = price − balance. X is computed by the page (the backend sends no lots): N ÷ coins
  per lot of the best rate (first row) of the user's eligible account on the highest tier, rounded up to 2 decimals
  (the user, as spec §79). The button opens Earn on that same account (kept for the session, spec §55), never a lower
  one, so the rate matches the lots. Guests, users who need KYC or a first deposit, or with no eligible account on the
  four tiers: "Start earning", to Earn as it opens. No button without a trading task or once the programme ended. Balance ≥ price: Redeem in place of the bar and Earn N more, the deal keeps
  its % off, struck price and countdown.
- More rewards: P2 then P3 as sent (no re-sorting, the user), the usual reward cards, "See all" to the rewards.
  The Explore card stays under it. The "earn coins" card of the flat grid sits in the 3rd cell (when there is a trading
  task), and the last row always holds two cards: whatever the backend sends, a reward left alone on the last row is
  not shown (the user, 1 Dec 2026).
- The countdown reaches zero: the deals turn into plain cards and Home asks once more; the backend sends new deals.
  If they still end in the past (the phone's clock), they stay plain: no second call.
- Empty answer: no rewards sections. Failed call: an error with Try again in the rewards section only; the rest of
  Home stays; never the flat grid instead.
- Tracking: loyalty_reward_click gains `part` (p1 | p2 | p3); loyalty_rewards_view counts every reward shown.
- Deal cards (the user, 1 Dec 2026): the % off label about a third larger (16 on 12); the progress bar in the sale's
  fire (amber to red), not green; Redeem on a covered deal is the soft button of the reward cards, while Trade X lots
  more stays the strong one, so the eye goes to trading.
- Deal cards are torn tickets (the user, 1 Dec 2026): only the top edge is torn, in shallow round bites with short blunt points between them (softened from sharp teeth); the bottom stays smooth with the card's rounded corners.
- The sale title (the user, 1 Dec 2026): set on an arch like the reference, no tilt, and the lightning bolt in a gap of the words: between the first word and the rest (two words: the middle, "LIMITED ⚡ SALES"; three or more: after the first), or in the middle of a title without spaces (Chinese: 限时⚡特卖).
- The sale title (the user, 1 Dec 2026): scaled to the card's width (at most 1.5 times its size, so a short title such as the four Chinese characters does not turn huge), and set half out of the card: the card's top edge runs through the middle of the letters (measured from their baseline).
- The sale card's top edge bends with the title's arch (the user, 1 Dec 2026): the card's background is clipped to the same curve, its top in the middle; no card shadow (the clip would cut it).

## 90. Small fixes: header at the top, pull to refresh, Earn header, Tada link once (the user, 1 Dec 2026, new package)

- Header: pulled past the top of the page (iOS bounce), the title keeps its resting size; it no longer grows with the
  pull. It still turns into the pill as the page scrolls down.
- Earn's header: the pill must follow the scroll smoothly, without jitter (seen in the developer's build).
- Pull to refresh on Home, Earn and Coins: at the top, pulling down brings a round loader down under the header; let go
  past 64px of travel and the page refreshes while it turns. The page stays where it is: same page, tab, state and
  chosen account. In the app this is a refresh of the page's data in place, not a reload of the document (the token is
  kept in memory only, and a reload in the webview can land back on Loyalty's first page).
- The Tada link (redeem/session, every way to Tada: Redeem, a reward card, a deal, See all, Explore): asked once at a
  time. While a request is on its way, and for 1.5 s after the Tada page opened, taps still work but ask nothing and
  open nothing; a failed request frees it at once. One burst of taps opens one Tada page (it opened five, one per tap).
  Developer's code only (the demo does not ask for the link).

## 91. Pull to refresh as in the HSB app; the bottom bar without its lens (the user, 2 Dec 2026, new package)

- Pull to refresh (replaces the round loader of §90): the HSB app's own, the same loader and the same motion. The
  loader is the app's source file (`Icons/hsb-pull-loader/hsb-pull-loader.js`, which the app's Flutter port follows,
  TOKENS §9.5), copied as `shared/pull-loader.js`; only its colours come from the tokens (the logo from
  `--logo-stop-1..3` as the app's logoGradient since Brand 2026, the pixels `--pull-dot`, the glow on dark
  `--pull-glow`). The gesture is the app's: at the top, the whole page moves down on a rubber band
  (150 · (1 − e^(−d/150)), after 8px of finger travel, 1.4 times more down than sideways); the H logo comes in from the
  top safe area and its halves split as it is pulled. Let go at 72 or more: the halves slam, pixels burst out to both
  sides, the page takes one bounce and holds at 76 while the logo turns until the refresh is back, then the logo
  leaves and the page springs back. Less than 72: everything springs back, nothing refreshes. No haptics. The page
  stays the one it is (§90).
- The bottom bar: no glass lens (the bubble that lifted, magnified and followed the finger). A tap marks the tab at once
  and only the selected pill slides to it, with the switch motion of Earn's and Coins' tabs (TOKENS 9.1); then the
  page changes. Exit keeps its press.

## 92. Limited Sales in orange only; no Premium theme (the user, 3 Dec 2026, new package)

- The Limited Sales card (§89) blends orange tones only, no red: orange into red was hard on the eyes. The card's fire
  runs amber, orange, then a deeper orange (the HOT orange deepened); the title's outline and its hard shadow, the
  bolt's outline and the countdown's text are a burnt orange (the HOT orange darkened); the countdown's dot is orange;
  the % off tag runs orange to the deeper orange; the deals' progress fill runs amber to the deeper orange. The yellow
  letters, the white countdown pill and the deal cards stay as they are. The HOT label on the bottom bar is unchanged.
- The title "LIMITED SALES" is a little smaller: it spans 85% of the card's width instead of all of it (it still never
  grows past half again the letters' size).
- No Premium theme: Loyalty has light and dark only, on the brand colours. The app's `isPremium` is not read,
  `data-premium` is never set, and the gold versions (bottom bar's selected tab, gold brand tokens) are gone.

## 93. Tracking of the discount items and the tier card on Home (the user, 3 Dec 2026, new package)

- The deals of the sale card are called **discount items** in tracking, so they are not read as trades. The value
  `target=deal` of `loyalty_card_click` becomes `target=discount_item`.
- New `loyalty_discount_items_view`: the sale card was seen (its first item at least half on screen), once per page
  load, with the number of items, how many the balance covers and the time left before they end (as a range).
- Every tap on a discount item says which part of the card was tapped (`tap`: the card, Redeem, Trade N lots more or
  Start earning), its % off and the coins still needed (as a range). The Trade button also names the item, so it shows
  which item sends users to trade.
- New `loyalty_tier_card_view`: Home's tier card was seen, once per page load, with the tier and the next tier.
- New `loyalty_tier_bar_click` (the user: "thêm cả event click vào progress bar"): a tap on the tier bar of that card.
  A tap elsewhere on the card stays `loyalty_card_click` `target=tier`; both now carry the next tier too. Both open Earn
  on the account field as before.
- Details and GA4 setup in `TRACKING.md`. Nothing changes on screen.

## 94. Coin source "newbie" in Coins (Nemo, through the Newbie Task session, 3 Dec 2026, new package)

- Coins from the Newbie tasks reach Coins with `source = "newbie"` (lots in Available and Expired, earn rows in
  History). They read **New user bonus** (id "Bonus Pengguna Baru", zh "新手奖励"), copy key `pb.source.newbie`.
- This label must be live on PRD before the Newbie tasks are turned on; otherwise the raw word "newbie" shows.
- Newbie never takes coins back: there is no clawback row type to handle.
- Preview: `?state=newbie-coins` on Coins.

## 95. Terms & Conditions opens in the app's own webview (the user, 27 Nov 2026; idea package, merged 3 Dec 2026)

- Overrides the bottom sheet of §40 and §48. `Terms & Conditions` (Earn, under How it works; Missions, under the
  rules) opens the document at `program.termsUrl` in the app's own in-app webview, as an e-voucher's link does (intent
  `terms` with the address). This is how the app already works (the developer's build); the page has no sheet, no
  frame and no PDF viewer for it.
- Event unchanged: `loyalty_terms_open`, now on Missions too. `termsUrl` null or missing still hides the button.

## 96. Missions and Earn's tabs (the user, 27 Nov 2026; idea package, merged 3 Dec 2026)

- **Missions page** (Newbie spec, Story 9; approved as a whole on 27 Nov): the vault banner (what the missions are
  worth; all done: what was unlocked; ended: that they are over; guests see the running text), one card per task (3D
  art, name, received / use-by lines when done, a neutral reward box on the right with the coins over the button or
  the status), a finger on the next task to do (never sign-up), how long the coins last and `Terms & Conditions`
  (§95). No campaign dates or days left.
- **Earn's tabs:** `Trade to Earn | Missions` is the header of Earn and of Missions while the user has missions
  (`common.missions`, from newbieTask/get); without missions Earn keeps its title.
- **First deposit decides the landing tab:** no first deposit yet (`program.joinRequirement` not none, guests too):
  HOT on Missions, and Earn opens on Missions; after it: HOT on Trade to Earn, and Earn opens on it.
  The HOT label shows only while its tab is not the one open (the user, 27 Nov).
- **One rule for "go to Earn":** the bottom bar's Earn, Home's `Earn more coins` card and the reward page's
  `Earn more` all land where that rule says (shared/components.js `earnFile`). Links to one tab on purpose (Home's
  shortcuts, the tabs, the tier label) name their page.
- **Home:** a shortcuts island above `Redeem coins for rewards`: `Trade to Earn` (the trading terminal art) and
  `Missions` (the vault), small cards straight on the page; each shows only when its page applies.
- **Earn hero:** the trading terminal art replaces the cup; the HOT badge beside it is gone.

## 97. Missions behind a switch, no coins taken back (Nemo, through the Newbie Task session, 3 Dec 2026, new package)

- The idea package (§95, §96; tag `idea-missions-1`) is merged into the main line. Missions ships **behind a switch**
  (data-source `MISSIONS`, a build setting), **off by default**. Off: no newbieTask call, no shortcuts island on Home,
  no tabs on Earn, the cup and its HOT badge on Earn's hero as before, the bottom bar's Earn opens Trade to Earn, and
  a direct link to the Missions page goes to Home. On: everything in §96.
- Newbie never takes coins back: the status `clawed_back` and its "Taken back" line are gone. Statuses: todo,
  processing, done, not_eligible, expired. Review case L3 is now sign-up done, KYC not eligible, first deposit to do
  (state `kyc-not-eligible`).
- Home's shortcuts island on the current Home (Nemo, 3 Dec 2026, option B): right under the Coin Balance (and its tier
  card, when shown), above check-in and the activity feed. Replaces §96's "above `Redeem coins for rewards`". The
  activity feed then keeps a section's gap from the island.
- Preview: `?state=missions` turns the switch on (Home, Earn); the Missions page always previews with it on; links keep
  it on.

## 98. Missions: first demo trade and first real trade (Newbie Change 1; the user, 14 Dec 2026)

- Newbie's Change 1 (backend passed UAT 11 Dec 2026, not yet on in production) adds two events: `first_trade_demo`
  (the first position opened on a demo account) and `first_trade_real` (on a live account). No lot or holding-time
  condition. The cards always come in the order sign-up, first demo trade, KYC, first deposit, first real trade; the
  page draws them as sent. An event the admin turned off is not sent (also for the three events of before: not
  "not eligible" any more). The response shape is unchanged; coins still come with the source `newbie`.
- Names: "Make your first demo trade" / "Lakukan trading demo pertama" / "完成首笔模拟交易" and "Make your first real
  trade" / "Lakukan trading riil pertama" / "完成首笔真实交易"; button "Trade" / "Trading" / "交易".
- Buttons while to do, signed in: the first demo trade shows `Trade` (intent `trade`: the Market screen on the current
  account; it does not pick the demo or the live account, which the user accepted). The first real trade shows the
  step still missing, as Earn's "How to start" reads it (`program.joinRequirement`): `Verify` (kyc), `Deposit`
  (deposit), else `Trade`. Signed out: `Log in`, as on every card but sign-up. The finger goes on the first task to do,
  sign-up excepted, as before.
- The banner adds up the cards drawn: "Unlock up to" the sum of their coins, "You unlocked" the sum of the done ones.
  totalPoint and earnedPoint are not read: they count tasks this version does not know too.
- Art: one 3D picture per event as for the others (Animation session, 14 Dec 2026): the demo trade a trading screen on
  a stand with a graduation cap, the real trade a coin with $ and candles.

## 99. Missions clicks say which card (the user, 14 Dec 2026)

- Every button of a Missions card (`loyalty_trade_click`, `loyalty_kyc_click`, `loyalty_deposit_click`,
  `loyalty_signup_click`, `loyalty_login_click` with `source=missions`) carries `task`: the card's event (`signup`,
  `first_trade_demo`, `kyc`, `ftd`, `first_trade_real`). So `Verify` on the KYC card and on the first real trade
  (§98) can be told apart. One new Data Layer Variable on the product side (GTM is set up there).

## 100. Back on the page the app opened leaves Loyalty (the user, 14 Dec 2026)

The app's Go Real card on its Home is to get a "View all missions" link that opens Loyalty straight on Missions
(`<loyalty host>/missions?…`, the language still in `?lang=`), not on Home.

- Back (the app's back, which calls `goBack()`, Android's system back included) on **the page Loyalty was opened on**
  leaves Loyalty and returns to the app, as on Home. Opened on Missions from the card: one back and the user is back
  on the app's Home.
- That holds until the user goes to another page. Once they have moved (a tab, a card, a link), back works as
  before: an open sheet closes first, Redemption history follows its back link, the other pages go to Home, Home
  leaves.
- An open sheet still closes first, on the first page too.
- Opened on Home, nothing changes.

### First real trade without a trading programme (the user, 14 Dec 2026)

Found in the UAT test of Missions: a user without a trading programme (`tradingTask/get` answers `tradingTask: false`)
had no KYC or deposit step at all (`program.joinRequirement` is null then), so the first real trade showed `Trade` even
before KYC.

- New `common.accountStep` ("kyc", "deposit" or null): the same rule as `program.joinRequirement`, read from the user
  data whatever the programme. Null for guests.
- Missions reads it for the first real trade's button: Verify, Deposit, else Trade.
- Nothing else changes: Home's catalog, "go to Earn" and Earn keep reading `program.joinRequirement` (the user chose to
  fix Missions only).

## 101. Daily check-in, Earn's third tab, behind a switch that is off (the owner, 17 Dec 2026, new package)

Brief: the check-in brief of 16 Dec 2026 (fields D1–D11, states M1–M10), reviewed by the Check-in Task session. HSB has
one kind: check in N days in a row; miss a day and the streak starts again from Day 1; after Day N the next day is Day 1.
The coins arrive as soon as the user checks in.

- **Switch `CHECKIN`** in `shared/data-source.js`, off: nothing changes (no tab, no getList call). HSB turns it on while
  its check-in campaign runs. On: Earn's tabs read Trade to Earn · Missions · Daily check-in (Missions only while the
  user has missions); signed in, the tab shows only while getList does not answer `display` 0. Guests do not call the
  API: their tab follows the switch.
- **No card on Home** (the owner, 17 Dec): check-in lives in the tab only. The old Home check-in card (a preview-only
  state since spec §20) is removed, with its mock fields.
- **The tab:** one dark card in both themes: the flame with the days in a row, the chain of N days (each with its
  coins; today marked; the last day a gift, the big reward), one line saying what to do and what comes next, the Check
  in button. Under it How it works / History in one tabbed card, as on Trade to Earn. History: newest first, 10 rows,
  then "All coin history" (Coins). N is not fixed (5, 7, 10; longer chains wrap).
- **States of the button:** can check in → "Check in +X" (today's coins; the tour's finger keeps tapping it);
  sending → "Checking in…"; checked in → switched off, and the line above says "Come back tomorrow for +Y" (Y = the
  next day's coins, Day 1 after the last); `completed` → one line, "You've completed the check-in program";
  `not_allow` → the button off, no reason shown.
- **After pressing:** getList is read again whatever the answer. A failure shows "Couldn't check in. Please try again."
  only when the button is still there; ALREADY_CHECKIN redraws silently. getList failing after the press: the tab's
  error view.
- **Success, full screen:** the screen fades to dark; the closed gift lands at once with a soft glow, fireworks burst
  round it at the same moment; "Check-in successful!" (one small line), then "You earned X coins" (X = the coins of the
  new history row); then the gift shakes, its lid flies off, coins big and small jump out and wide shafts of light rise
  straight out of the box. The dark fades and the coins fly into today's day on the chain: only then does the day get
  its tick and the flame its new count, and one last burst of coins round it ends the moment. Once the coins are out, a
  tap anywhere sends them on early; **Skip** (or Escape) ends it at once, with the tick and the last burst still shown. On the last day
  the coins fly into the gift. Reduced motion: no fireworks; the gift, words, light and coins appear at once
  instead of one after another.
- **Light mode:** under the top bar, a band the page's own background colour runs from the bar's middle up to the top
  edge (no blur, no fade: Android). Dark mode as on the other pages.
- **Tracking:** `loyalty_checkin_click`, `loyalty_checkin_anim_skip`, `loyalty_checkin_history_all`; the tab and the
  rules' tabs send `loyalty_tab_click`; T&C and Log in as on Earn (`TRACKING.md` §I).
- **Rules from CRM (Nemo, 18 Dec 2026):** the coins' expiry and the T&C come from getList `display`, set per task in
  CRM: `pointExpirationType` days_after_claim + `pointExpirationWindow` N → "Coins can be used for N days from the
  day you receive them"; no_limit → "Coins from check-in do not expire"; `termsUrl` = one PDF for all languages,
  opened as on Earn. Missing, null or "" hides the line or the button. `claimExpirationTime` is the claim deadline,
  never shown.
- **Open:** "Up to {total} coins" for the whole streak (D3) is not shown until the owner decides.

## 102. Daily check-in tracking (the owner, 18 Dec 2026, handoff 22)

- `checkin_tab` (`true` | `false`) on every event of Earn and Missions: whether the Daily check-in tab is there.
- `loyalty_checkin_view` when the check-in card is first drawn: `checkin_state`, `checkin_day`, `checkin_days`,
  `checkin_done`, `last_day`.
- `loyalty_checkin_click` gains `checkin_day`, `checkin_days`, `checkin_done`, `last_day`.
- `loyalty_checkin_result` after each press: `result` (`success` | `already` | `fail`) and `error_code`, with the
  streak as it was pressed. This replaces §101's "successes are read on the backend only".
- The UAT build turns `NEXT_PUBLIC_CHECKIN` on (it was missing in the first UAT build of handoff 21).
