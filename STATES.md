# Preview states

_Generated from `mock/*.json` by `tools/build-states.py`. Do not edit by hand: change the mock file, then run the script._

A state is a named override of the mock data that shows one situation of a page. Turn states on with
`?state=a,b` (they combine) or with the floating **States** button (demo only). Each page reads
`mock/common.json` plus its own `mock/<page>.json`; a state merges its `common` and `page` parts over the
default data (objects merge key by key, arrays and plain values replace).

**Shared states** mean the same thing on every page and carry over through links between pages: `guest`, `empty`, `needs-kyc`, `needs-deposit`, `expiring`, `activity-empty`, `plan-b`, `big-balance`, `missions`, `no-missions`, `check-in`, `ck-checked`, `ck-last-can`, `ck-last`, `ck-reset`, `ck-new`, `ck-not-allow`, `ck-completed`, `ck-n5`, `ck-n10`, `ck-off`, `ck-fail`, `ck-error`, `ck-loading`.

Guided tour: `?tour=<step>` resumes a step, `?tour=off` keeps it closed (use it for screenshots).

Other URL parameters (demo aids): `?theme=light|dark`; Trading Task `?tab=history`; Coin Balance
`?tab=available|expired|history`; date filters `?range=30` or `?range=YYYY-MM-DD..YYYY-MM-DD`, `?cal=1` opens the calendar.

## Dashboard (Home tab)

File: `mock/dashboard.json` · page: `pages/dashboard.html`

| Group | State | What it shows | Data it changes |
|---|---|---|---|
| Sign-in | `guest` ("Guest (not signed in)") · shared | Not signed in (the app opened the page without a token): balance 0; Redeem, the balance, reward cards and Explore all rewards open the sign-up sheet (“How to start” with “Create your free account” first, Sign up, Log in). Rewards and recent activity still show. | `common.guest = true`<br>`common.balance.available = 0`<br>`common.balance.expiring = null`<br>`common.program.joinRequirement = "signup"`<br>`common.accounts = []` |
| Page | `first-visit` ("First visit (tour)") | Treats this as the first time Home is opened on the device: the guided tour opens by itself. Without it, the tour opens only once per device, or from the help button in the header. | `common.tour.firstVisit = true` |
| Page | `no-task-trading` ("No Task: Trading") | The Trading Task is not shown to this user, because: (1) the Trading Task has been turned off; (2) the Trading Task has been blocked for this user (reason set in config, e.g. blacklist, A-Book); or (3) the Trading Task has been hidden from all users. The “earn coins” card in the rewards grid and the Earn tab are hidden. | `common.program.tradingTask = false` |
| Page | `ended` | The programme is over: the “earn coins” card in the rewards grid is hidden; the grid shows rewards only. | `common.program.ended = true` |
| Page | `loading` | The page is waiting for its data: the header and grey placeholder cards. | `common.view = "loading"` |
| Page | `error` | The data could not be loaded: a message and “Try again”. | `common.view = "error"` |
| Participation | `needs-kyc` · shared | User has not passed KYC yet. Redeem (balance and reward cards) opens a sheet with “How to start” (step 1 is the one to do, button “Verify my account”) instead of going to Tada. | `common.program.joinRequirement = "kyc"` |
| Participation | `needs-deposit` · shared | User passed KYC but has not made a first deposit. Redeem (balance and reward cards) opens a sheet with “How to start” (step 1 checked, step 2 is the one to do, button “Deposit now”) instead of going to Tada. | `common.program.joinRequirement = "deposit"` |
| Coin Balance | `empty` · shared | Balance is 0: no available, pending or expiring coins. | `common.balance.available = 0`<br>`common.balance.expiring = null` |
| Coin Balance | `expiring` · shared | 1,200 coins expire within 10 days: red warning under the balance. | `common.balance.expiring.points = 1200` |
| Coin Balance | `big-balance` ("Big balance") · shared | A very large balance (9,876,543,210): the number shrinks as a whole until it fits the room left of Redeem, on one line, never cut. | `common.balance.available = 9876543210` |
| Activity | `activity-empty` · shared | The backend sent no recent activity: the “Trader … just redeemed / earned” card is hidden (Home and Earn). | `common.activity = []` |
| Rewards grid | `rewards-empty` ("No rewards") | The rewards API sent nothing, or failed (it is a different backend): the “Redeem coins for rewards” title and the grid (with its “Earn more coins” card) are left out; the rest of Home stays, including “Looking for something else?”. | `page.rewards = []` |
| Rewards grid | `big-prices` ("Big prices") | Some rewards cost a lot of coins (99,999 to 12,500,000). When one price and its Redeem do not fit on one row (about 6 digits and up), Redeem moves under the price, at the right, on every card of the grid; the number is never cut. | `page.rewards = [9 items]` |
| Daily check-in | `check-in` · shared | Turns the daily check-in switch on: Earn shows the Daily check-in tab. Home has no check-in card (owner, 17 Dec). | ` = {}` |
| Redemption mode | `plan-b` ("Plan B: Reward Store") · shared | Plan B (spec §59, §61): Redeem opens the in-webview Reward Store and a reward card opens that reward's page, for everyone; the recent activity shows coin entries only. Off: Redeem goes to Tada (users who need KYC or a deposit get the How to start sheet). | `common.rewardStore = true` |
| Account tier (the tier card under the balance) | `tier-micro` ("Tier: Micro") | Micro, $50 deposited: the card reads Your tier Micro, Next tier Standard. | `common.accounts = [1 items]` |
| Account tier (the tier card under the balance) | `tier-standard` ("Tier: Standard") | Standard, $450 deposited: Your tier Standard, Next tier VIP (as in the reference). | `common.accounts = [1 items]` |
| Account tier (the tier card under the balance) | `tier-reached` ("Tier: deposit reached") | Still VIP with $5,200 deposited (past Platinum): Next tier Platinum, as Earn (spec §76). | `common.accounts = [1 items]` |
| Account tier (the tier card under the balance) | `tier-unknown` ("Tier: unknown group") | MT5 group not one of the four tiers: no tier card (and no tier label on the balance). | `common.accounts = [1 items]` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog` ("Catalog: P1/P2/P3") | Home from catalog_strategic, balance 800: four deals (struck price, % off, one shared countdown, Earn N more, progress, about N lots), then More rewards (P2 then P3, in the order sent) with the earn coins card 3rd; 10 rewards + that card make 11 cells, so the last reward (alone on its row) is not shown. | `common.balance.available = 800` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog-p1-1` ("Catalog: 1 deal") | One deal: one wide card. | `common.balance.available = 800`<br>`page.catalog = [11 items]` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog-p1-2` ("Catalog: 2 deals") | Two deals: one row. | `common.balance.available = 800`<br>`page.catalog = [12 items]` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog-p1-3` ("Catalog: 3 deals") | Three deals: two, then one wide card. | `common.balance.available = 800`<br>`page.catalog = [13 items]` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog-afford` ("Catalog: some deals affordable") | Balance 1,000: the first three deals are covered and show Redeem in place of Earn N more. | `common.balance.available = 1000` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog-ending` ("Catalog: deals end in 20 s") | The deals end 20 seconds after opening: at zero the cards turn plain and the page asks for the catalog again (the sample answer moves the end two days on). | `common.balance.available = 800`<br>`page.catalog = [14 items]` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog-more-even` ("Catalog: More rewards even") | Nine rewards under More rewards: with the earn coins card, five full rows; none hidden. | `common.balance.available = 800`<br>`page.catalog = [13 items]` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog-no-p1` ("Catalog: no deals") | The backend sent no deal: More rewards only. | `common.balance.available = 800`<br>`page.catalog = [10 items]` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog-empty` ("Catalog: empty") | No rewards (empty pool or group without a programme): no rewards sections; the Explore card stays. | `common.balance.available = 800`<br>`page.catalog = []` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog-error` ("Catalog: failed") | catalog_strategic failed: the rewards section shows an error with Try again; the rest of Home stays. | `common.balance.available = 800`<br>`page.catalog = null` |
| Home catalog P1/P2/P3 (catalog_strategic; any catalog state turns it on, PREVIEW ONLY) | `catalog-guest` ("Catalog: guest") | Guest (clientGroup direct_client): the four cheapest gifts as deals, no about-N-lots line, Earn N more is the full price. | `common.guest = true`<br>`common.balance.available = 0`<br>`common.accounts = []`<br>`common.selectedAccountId = null`<br>`common.program.joinRequirement = "signup"`<br>`page.catalog = [10 items]` |
| Missions | `missions` · shared | Missions switch on (PREVIEW ONLY; data-source MISSIONS, off by default): the shortcuts island (Trade to Earn, Missions) right under the Coin Balance and its tier card, above the activity feed. | ` = {}` |
| Missions | `no-missions` · shared | Switch on, newbieTask false: no Missions shortcut in the island (Trade to Earn alone). | `common.missions = false` |

## Daily Trading (Earn tab)

File: `mock/trading-task.json` · page: `pages/trading-task.html`

| Group | State | What it shows | Data it changes |
|---|---|---|---|
| Sign-in | `guest` ("Guest (not signed in)") · shared | Not signed in: “How to start” with four steps (Create your free account first), the rate line, “Coins per lot depend on your trading account type.” and Sign up / Log in in place of today's figures; then the rules and Terms; no account, no History tab, no trade button. | `common.guest = true`<br>`common.balance.available = 0`<br>`common.balance.expiring = null`<br>`common.program.joinRequirement = "signup"`<br>`common.accounts = []` |
| Page | `ended` | The programme is over: under the cup only “This program has ended”. No figures, no account, no rules or history, nothing to tap. | `common.program.ended = true`<br>`page.history = [9 items]`<br>`page.today.lots = 0`<br>`page.today.points = 0`<br>`page.today.status = "not_started"` |
| Page | `loading` | The page is waiting for its data: the header and grey placeholder cards. | `common.view = "loading"` |
| Page | `error` | The data could not be loaded: a message and “Try again”. | `common.view = "error"` |
| Participation | `needs-kyc` · shared | User has not passed KYC and has no trading account yet. The Today card shows “How to start” (step 1 is the one to do) with the rate range and “Verify my account”. No account picker and no rates table. | `common.program.joinRequirement = "kyc"` |
| Participation | `needs-deposit` · shared | User passed KYC but has not made a first deposit and has no trading account yet. The Today card shows “How to start” (step 1 checked, step 2 is the one to do) with the rate range and “Deposit now”. No account picker and no rates table. | `common.program.joinRequirement = "deposit"` |
| Today trading task | `first-trade` | The user has just closed the first trade of the day and its coins have not arrived yet: 0.5 lot and 0 coins, with “Coins are being credited to your balance”. Lasts up to 15 minutes. | `page.today.lots = 0.5`<br>`page.today.points = 0`<br>`page.today.status = "earning"`<br>`page.history = [9 items]` |
| Today trading task | `credited` | All of today's coins are in the balance: the Today card reads “Credited to your balance” instead of the earning line. | `page.today.status = "credited"`<br>`page.history = [10 items]` |
| Today trading task | `delayed` | Programme that credits coins some days after the trading day (not used at launch; not tuned yet). The rule reads “credited 1 day after the trading day”. The Today card shows the lots traded and 0 coins all day, with no line under the figures, and today has no row in History until its coins arrive. | `common.program.creditMode = "delayed"`<br>`common.program.creditDelayDays = 1`<br>`page.today.status = "pending"`<br>`page.today.points = 0`<br>`page.today.lots = 2`<br>`page.history = [10 items]` |
| Today trading task | `capped` | Today's max coins reached: capped message on the Today card, plain “Trade now” button. The lots keep rising after the cap (31.02 lots for 2,000 coins). | `page.today.capped = true`<br>`page.today.lots = 31.02`<br>`page.today.points = 2000`<br>`page.today.status = "credited"`<br>`page.history = [10 items]` |
| Today trading task | `no-trades-today` | No trades yet today: 0 lots and 0 coins, with a hint to make the first trade. | `page.today.lots = 0`<br>`page.today.points = 0`<br>`page.today.status = "not_started"`<br>`page.history = [9 items]` |
| Activity | `activity-empty` · shared | The backend sent no recent activity: the “Trader … just redeemed / earned” card is hidden (Home and Earn). | `common.activity = []` |
| Trading account | `single-account` | User has only one trading account: a fixed field instead of the account picker. | `common.accounts = [1 items]` |
| Trading account | `ineligible-selected` | The selected trading account belongs to an MT5 group that cannot take part in the programme, for example an A-Book group or any group not listed in the programme config. Shows a warning and “Switch to an eligible account”. | `page.selectedAccountId = "50000871"`<br>`page.previewAccountId = "50000871"` |
| Trading account | `account-inactive` | The selected account is eligible but has never been funded (API activateTime = 0): a newly opened account. Its tag reads “Not active”; under the account field one card “This account is not active yet” with “Deposit to account …” takes the place of the upgrade row and the trade button. Rates stay. | `common.accounts = [7 items]`<br>`page.selectedAccountId = "50000940"`<br>`page.previewAccountId = "50000940"` |
| Trading account | `no-account` | User passed KYC and made a first deposit but has no live trading account (only demo accounts, or the live account was removed). Instead of the account picker and rates: a short message, the rate range and “Open a trading account”. | `common.accounts = []`<br>`page.selectedAccountId = null`<br>`page.today.lots = 0`<br>`page.today.points = 0`<br>`page.today.status = "not_started"`<br>`page.history = [9 items]` |
| Account tier | `tier-micro` ("Tier: Micro") | Selected account is Micro (MT5 group Direct\Mini400), $50 deposited: the upgrade row offers Standard; the sheet asks for $150 more. | `common.accounts = [4 items]`<br>`page.previewAccountId = "50000234"` |
| Account tier | `tier-standard` ("Tier: Standard") | Selected account is Standard (Direct\Mini10), $450 deposited: the upgrade row offers VIP; the sheet asks for $550 more. | `common.accounts = [4 items]`<br>`page.previewAccountId = "50000234"` |
| Account tier | `tier-top` ("Tier: Platinum (top)") | Selected account is Platinum (Direct\MIVIP), the top tier: a quiet row (crown, no border, grey) reads “Platinum: our highest rates”; the sheet says the account is on the top tier and offers to trade. | `page.selectedAccountId = "50000519"`<br>`page.previewAccountId = "50000519"` |
| Account tier | `tier-reached` ("Tier: deposit reached") | Selected account is still VIP (Direct\VIP1) but has $5,200 deposited, past Platinum's $5,000 (the dealing team changes groups by hand): the sheet says the upgrade is on its way instead of asking for more. | `common.accounts = [4 items]`<br>`page.previewAccountId = "50000234"` |
| Account tier | `tier-reached-far` ("Tier: deposit reached, tiers skipped") | Selected account is still Micro (Direct\Mini400) but has $50,000 deposited, past every threshold up to Platinum: the row and the sheet point to Platinum (“$50,000 of $5,000 deposited”, the upgrade is on its way), not to Standard (spec §76). | `common.accounts = [4 items]`<br>`page.previewAccountId = "50000234"` |
| Account tier | `tier-unknown` ("Tier: unknown group") | Selected account's MT5 group is not one of the four tiers (1F\Direct\Mini10, matched exactly): no tier label and no upgrade row. | `common.accounts = [4 items]`<br>`page.previewAccountId = "50000234"` |
| Redemption mode | `plan-b` ("Plan B: Reward Store") · shared | Plan B (spec §59, §61): Redeem opens the in-webview Reward Store and a reward card opens that reward's page, for everyone; the recent activity shows coin entries only. Off: Redeem goes to Tada (users who need KYC or a deposit get the How to start sheet). | `common.rewardStore = true` |
| Missions | `missions` · shared | Missions switch on (PREVIEW ONLY; data-source MISSIONS, off by default): Earn's tabs (Trade to Earn \| Missions) as the header, the trading terminal art in place of the cup. | ` = {}` |
| Missions | `no-missions` · shared | Switch on, newbieTask false: no Missions tab: Earn without the tab bar, the trading terminal art stays. | `common.missions = false` |

## Coin Balance (Coins tab)

File: `mock/point-balance.json` · page: `pages/point-balance.html`

| Group | State | What it shows | Data it changes |
|---|---|---|---|
| Sign-in | `guest` ("Guest (not signed in)") · shared | Not signed in: balance 0 and a card inviting the user to sign up or log in, in place of the tabs. Redeem and Redemption history open the sign-up sheet. | `common.guest = true`<br>`common.balance.available = 0`<br>`common.balance.expiring = null`<br>`common.program.joinRequirement = "signup"`<br>`common.accounts = []` |
| Page | `loading` | The page is waiting for its data: the header and grey placeholder cards. | `common.view = "loading"` |
| Page | `error` | The data could not be loaded: a message and “Try again”. | `common.view = "error"` |
| Participation | `needs-kyc` · shared | User has not passed KYC yet. Redeem opens a sheet with “How to start” (button “Verify my account”) instead of going to Tada. | `common.program.joinRequirement = "kyc"` |
| Participation | `needs-deposit` · shared | User passed KYC but has not made a first deposit. Redeem opens a sheet with “How to start” (button “Deposit now”) instead of going to Tada. | `common.program.joinRequirement = "deposit"` |
| Coin Balance | `empty` · shared | Balance is 0: no available, pending or expiring coins. Tabs still show their lists. | `common.balance.available = 0`<br>`common.balance.expiring = null` |
| Coin Balance | `expiring` · shared | 1,200 coins expire within 10 days: red warning under the balance; that lot is highlighted in Available. | `common.balance.expiring.points = 1200`<br>`page.items = [8 items]` |
| Coin Balance | `big-balance` ("Big balance") · shared | A very large balance (9,876,543,210): the number shrinks as a whole until it fits the room left of Redeem, on one line, never cut. | `common.balance.available = 9876543210` |
| Tabs | `available-empty` | The Available tab has no lots: it shows “No available coins.” | `page.empty.available = true` |
| Tabs | `expired-empty` | The Expired tab has nothing: “No expired coins in this period.” | `page.empty.expired = true` |
| Tabs | `history-empty` | The History tab has nothing: “No activity in this period.” | `page.empty.history = true` |
| Tabs | `has-used` | Adds fully used lots: two still before expiry, shown muted in a “Fully used” section at the end of Available (Remain 0), and one used up and then expired, shown in Expired with “Expired 0” (inside Last 7 days). | `page.usedItems = [3 items]` |
| Tabs | `newbie-coins` | Coins from the Newbie tasks (source "newbie"): the 10 Oct lot in Available and its three credits in History read "New user bonus" instead of "Trading". | `page.items = [9 items]`<br>`page.history = [26 items]` |
| Tabs | `more-error` | The next page of a long list failed to load: “Couldn’t load more. Try again” at the end of the list (open the History tab with Last 30 days). | `page.loadMoreError = true` |
| Redemption mode | `plan-b` ("Plan B: Reward Store") · shared | Plan B (spec §59, §61): Redeem opens the in-webview Reward Store and a reward card opens that reward's page, for everyone; the recent activity shows coin entries only. Off: Redeem goes to Tada (users who need KYC or a deposit get the How to start sheet). | `common.rewardStore = true` |

## Redemption history (from Coins)

File: `mock/redemptions.json` · page: `pages/redemptions.html`

| Group | State | What it shows | Data it changes |
|---|---|---|---|
| Page | `orders-empty` | The user has not redeemed anything yet: “No redemptions yet” and a button to the rewards store. | `page.orders = []` |
| Page | `orders-more` | The backend says there are more orders than the first page (total 30): a spinner row at the end of the list loads the next page as the user scrolls. In this demo the next page is empty, so the row then goes away. | `page.total = 30` |
| Page | `loading` | The page is waiting for its data: the header and grey placeholder cards. | `common.view = "loading"` |
| Page | `error` | The data could not be loaded: a message and “Try again”. | `common.view = "error"` |
| Redemption mode | `plan-b` ("Plan B: Reward Store") · shared | Plan B (spec §59, §61): Redeem opens the in-webview Reward Store and a reward card opens that reward's page, for everyone; the recent activity shows coin entries only. Off: Redeem goes to Tada (users who need KYC or a deposit get the How to start sheet). | `common.rewardStore = true` |

## Reward Store and its reward page (from Redeem)

File: `mock/store.json` · page: `pages/store.html`

| Group | State | What it shows | Data it changes |
|---|---|---|---|
| Sign-in | `guest` ("Guest (not signed in)") · shared | Not signed in: the store and its rewards show as usual, balance 0; a reward's page has no balance line, and its Checkout sheet adds Sign up and, lighter, Log in. | `common.guest = true`<br>`common.balance.available = 0`<br>`common.balance.expiring = null`<br>`common.program.joinRequirement = "signup"`<br>`common.accounts = []` |
| Page | `loading` | The page is waiting for its data: the top bar and grey placeholder cards; on the store the bottom bar stays (Back and the two tabs), on a reward's page Back is in the top bar. | `common.view = "loading"` |
| Page | `error` | The data could not be loaded: a message and “Try again”. Back stays: in the store's bottom bar, or in the top bar on a reward's page (spec §73). | `common.view = "error"` |
| Coin Balance | `empty` · shared | Balance is 0: the top bar shows 0; on a reward's page the user needs the full price. | `common.balance.available = 0`<br>`common.balance.expiring = null` |
| Catalog | `catalog-empty` | The catalog API sent nothing, or failed: no banner sections; a short message that rewards are on their way, on both tabs. | `page.rewards = []` |
| Catalog | `no-travel` | No reward in Tour & Travel: that section of Home Store is hidden; the Categories tab's Tour & Travel chip shows only the “more coming soon” card. | `page.rewards = [41 items]` |
| Catalog | `few-rewards` | Only 6 rewards in the catalog: Home Store fills F&B and Travel first, then Popular gets what is left. | `page.rewards = [6 items]` |
| Redemption mode | `plan-b` ("Plan B: Reward Store") · shared | Plan B (spec §59, §61): Redeem opens the in-webview Reward Store and a reward card opens that reward's page, for everyone; the recent activity shows coin entries only. Off: Redeem goes to Tada (users who need KYC or a deposit get the How to start sheet). | `common.rewardStore = true` |

## Missions (Newbie tasks; behind the MISSIONS switch, spec §97)

File: `mock/newbie.json` · page: `pages/newbie.html`

| Group | State | What it shows | Data it changes |
|---|---|---|---|
| Page | `loading` | P1. Waiting for the answer: the header and three grey placeholder cards. | `common.view = "loading"` |
| Page | `error` | P2. The call failed (success false or no network): the shared error view with “Try again”. | `common.view = "error"` |
| Page | `not-available` | P3. newbieTask = false: nothing to show (no task for the client group, not started, more than 7 days after the end, or blacklisted). Opened directly, the page says the campaign is not available and offers Back to Home; the entry points are hidden. | `page.newbieTask = false` |
| Signed in, campaign running | `all-done` | L2. All five tasks done. | `page.totalPoints = 15000`<br>`page.earnedPoints = 15000`<br>`page.tasks = [5 items]` |
| Signed in, campaign running | `just-signed-up` | L7. Just signed up, KYC not done (joinRequirement kyc): the finger on Trade of the first demo trade; the first real trade shows Verify, the step still missing (spec §98). | `common.program.joinRequirement = "kyc"`<br>`common.accountStep = "kyc"`<br>`page.totalPoints = 15000`<br>`page.earnedPoints = 3000`<br>`page.tasks = [5 items]` |
| Signed in, campaign running | `kyc-not-eligible` | L3. Sign-up and first demo trade done, KYC not eligible, first deposit and first real trade to do. | `page.totalPoints = 15000`<br>`page.earnedPoints = 5000`<br>`page.tasks = [5 items]` |
| Signed in, campaign running | `not-eligible` | L4. KYC, first deposit and first real trade not eligible: dimmed cards with “Not eligible”. | `page.totalPoints = 15000`<br>`page.earnedPoints = 5000`<br>`page.tasks = [5 items]` |
| Signed in, campaign running | `two-tasks` | L5. Only two tasks sent (the admin turned the others off): only two cards. | `page.totalPoints = 7000`<br>`page.earnedPoints = 3000`<br>`page.tasks = [2 items]` |
| Signed in, campaign running | `no-terms` | L6. termsUrl null: no Terms & Conditions button. | `page.program.termsUrl = null` |
| Signed in, campaign running | `big-numbers` | N1. Large coin amounts with separators; sign-up received at 01:30 GMT+7 (18:30 UTC the day before). | `page.totalPoints = 150000`<br>`page.earnedPoints = 50000`<br>`page.tasks = [5 items]` |
| Signed in, campaign running | `no-trade-tasks` | L8. The admin has the two trade events off: the three cards of before (sign-up, KYC, first deposit). | `page.totalPoints = 10000`<br>`page.earnedPoints = 3000`<br>`page.tasks = [3 items]` |
| Signed in, campaign running | `no-trading-deposit` | L9. No trading programme for this user (tradingTask false), verified, no first deposit yet: the first real trade still shows Deposit, read from the user data (spec §100). | `common.program.tradingTask = false`<br>`common.program.joinRequirement = null`<br>`common.accountStep = "deposit"` |
| Campaign ended | `ended` | E1. program.ended (within 7 days of the end): tasks not done are expired (dimmed), done ones stay. | `page.totalPoints = 15000`<br>`page.earnedPoints = 5000`<br>`page.tasks = [5 items]`<br>`page.now = "2027-07-03T03:00:00Z"`<br>`page.program.ended = true` |
| Signed out (guest API) | `guest` · shared | G1. Five tasks to do: Sign up on the sign-up card, Log in on the others. | `common.guest = true`<br>`common.program.joinRequirement = "signup"`<br>`page.totalPoints = 15000`<br>`page.earnedPoints = 0`<br>`page.tasks = [5 items]` |
| Signed out (guest API) | `guest-ended` | G2. Signed out after the end: every card expired, no buttons. | `common.guest = true`<br>`common.program.joinRequirement = "signup"`<br>`page.totalPoints = 15000`<br>`page.earnedPoints = 0`<br>`page.tasks = [5 items]`<br>`page.now = "2027-07-03T03:00:00Z"`<br>`page.program.ended = true` |
| First deposit (Earn opens on Missions, HOT on Missions) | `needs-kyc` · shared | KYC not done yet: no first deposit, so Earn opens on Missions and Missions carries HOT; the first real trade shows Verify. | `common.program.joinRequirement = "kyc"`<br>`common.accountStep = "kyc"` |
| First deposit (Earn opens on Missions, HOT on Missions) | `needs-deposit` · shared | Verified, no first deposit yet: Earn opens on Missions and Missions carries HOT; the first real trade shows Deposit. | `common.program.joinRequirement = "deposit"`<br>`common.accountStep = "deposit"` |

## Daily check-in (Earn's third tab; behind the CHECKIN switch, spec §101)

File: `mock/checkin.json` · page: `pages/checkin.html`

| Group | State | What it shows | Data it changes |
|---|---|---|---|
| Streak | `ck-checked` · shared | M2. Checked in today (Day 4 done): the button is off, the tab says tomorrow's coins. | `checkIn.display.taskId = 3101`<br>`checkIn.display.today.cycle = 12`<br>`checkIn.display.today.dayInCycle = 4`<br>`checkIn.display.today.todayDate = "2026-10-14"`<br>`checkIn.display.today.checkInState = "checked_in_today"`<br>`checkIn.display.participateStatus = "allow"`<br>`checkIn.display.participateNotAllowReason = ""`<br>`checkIn.config.cycles = [1 items]`<br>`checkIn.status.checkins = [13 items]` |
| Streak | `ck-last-can` · shared | M3. Today is the last day (Day 7/7), Days 1–6 done, not checked in yet: pressing Check in gives the big reward and the coins fly into the gift on the chain. | `checkIn.display.today.cycle = 12`<br>`checkIn.display.today.dayInCycle = 7`<br>`checkIn.display.today.todayDate = "2026-10-14"`<br>`checkIn.display.today.checkInState = "can_checkin"`<br>`checkIn.status.checkins = [14 items]` |
| Streak | `ck-last` · shared | M3. Today was the last day and is done (7/7): tomorrow is Day 1's coins. | `checkIn.display.taskId = 3101`<br>`checkIn.display.today.cycle = 12`<br>`checkIn.display.today.dayInCycle = 7`<br>`checkIn.display.today.todayDate = "2026-10-14"`<br>`checkIn.display.today.checkInState = "checked_in_today"`<br>`checkIn.display.participateStatus = "allow"`<br>`checkIn.display.participateNotAllowReason = ""`<br>`checkIn.config.cycles = [1 items]`<br>`checkIn.status.checkins = [15 items]` |
| Streak | `ck-reset` · shared | M4. A day was missed: back to Day 1, nothing done in this streak; history keeps the old streak. | `checkIn.display.taskId = 3101`<br>`checkIn.display.today.cycle = 13`<br>`checkIn.display.today.dayInCycle = 1`<br>`checkIn.display.today.todayDate = "2026-10-14"`<br>`checkIn.display.today.checkInState = "can_checkin"`<br>`checkIn.display.participateStatus = "allow"`<br>`checkIn.display.participateNotAllowReason = ""`<br>`checkIn.config.cycles = [1 items]`<br>`checkIn.status.checkins = [12 items]` |
| Streak | `ck-new` · shared | M5. First time: Day 1, nothing done, empty history. | `checkIn.display.taskId = 3101`<br>`checkIn.display.today.cycle = 1`<br>`checkIn.display.today.dayInCycle = 1`<br>`checkIn.display.today.todayDate = "2026-10-14"`<br>`checkIn.display.today.checkInState = "can_checkin"`<br>`checkIn.display.participateStatus = "allow"`<br>`checkIn.display.participateNotAllowReason = ""`<br>`checkIn.config.cycles = [1 items]`<br>`checkIn.status.checkins = []` |
| Streak | `ck-not-allow` · shared | M7. participateStatus not_allow: the button is off, no reason shown. | `checkIn.display.participateStatus = "not_allow"`<br>`checkIn.display.participateNotAllowReason = "MUST_KYC"` |
| Streak | `ck-completed` · shared | The programme is used up (completed): one line, no tomorrow coins. | `checkIn.display.today.checkInState = "completed"` |
| Streak | `ck-n5` · shared | M8. A 5-day streak. | `checkIn.display.taskId = 3101`<br>`checkIn.display.today.cycle = 12`<br>`checkIn.display.today.dayInCycle = 4`<br>`checkIn.display.today.todayDate = "2026-10-14"`<br>`checkIn.display.today.checkInState = "can_checkin"`<br>`checkIn.display.participateStatus = "allow"`<br>`checkIn.display.participateNotAllowReason = ""`<br>`checkIn.config.cycles = [1 items]`<br>`checkIn.status.checkins = [8 items]` |
| Streak | `ck-n10` · shared | M8. A 10-day streak (two rows on Home). | `checkIn.display.taskId = 3101`<br>`checkIn.display.today.cycle = 12`<br>`checkIn.display.today.dayInCycle = 4`<br>`checkIn.display.today.todayDate = "2026-10-14"`<br>`checkIn.display.today.checkInState = "can_checkin"`<br>`checkIn.display.participateStatus = "allow"`<br>`checkIn.display.participateNotAllowReason = ""`<br>`checkIn.config.cycles = [1 items]`<br>`checkIn.status.checkins = [13 items]` |
| Rules | `ck-no-expiry` | pointExpirationType no_limit: the rules say coins from check-in do not expire. | `checkIn.display.pointExpirationType = "no_limit"`<br>`checkIn.display.pointExpirationWindow = null` |
| Rules | `ck-no-terms` | termsUrl null (no T&C uploaded in CRM): no Terms & Conditions button. | `checkIn.display.termsUrl = null` |
| No programme | `ck-off` · shared | M6. getList display 0: no Home card, no tab (a direct link goes to Earn). | `checkIn.display = 0`<br>`checkIn.reason = "CONFIG_REASON_01"` |
| Pressing Check in | `ck-fail` · shared | M9. The check-in answers CHECKIN_FAIL once: the screen is drawn again with “Please try again”. | `failNext = "CHECKIN_FAIL"` |
| Page | `ck-loading` · shared | Waiting for getList: grey placeholders (no Home card yet). | `loading = true` |
| Page | `ck-error` · shared | M9. getList fails: the tab shows the shared error view; Home shows no card. | `error = true` |
| Signed out | `guest` · shared | M10. Signed out: no Home card; the tab shows a short intro and Log in, no strip. | `common.guest = true` |
