#!/usr/bin/env python3
"""Write DATA.md: the data contract between these pages and whatever feeds them (mock files today, the API later).

Field lists, types and examples are read from the mock files, so they cannot drift from what the pages render.
The meaning of each field is written in FIELDS below; the script stops if a field in the mocks has no entry here,
so a new field can never ship undocumented.

    python3 tools/build-data-contract.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# path -> (meaning, extra type note or '')
FIELDS = {
    'common': {
        'guest': ('true when the app opened the page without a token (not signed in, spec §53). The pages then show their guest version and call only the guest APIs; program.joinRequirement is "signup", balance 0, no accounts.', 'boolean'),
        'now': ('Current server time, ISO 8601 with offset. Drives "today", days until expiry, and "3m ago" in the recent activity card.', ''),
        'activity[].type': ('Recent activity card on Home and Earn (spec §50), one list per session from the backend. Kind of entry: "gift" (a reward was redeemed) or "coin" (coins were earned).', '"gift" | "coin"'),
        'activity[].client': ('Client of that entry, already masked by the backend, e.g. "95***442".', ''),
        'activity[].reward': ('Gift entries: the reward\'s name.', ''),
        'activity[].points': ('Coin entries: coins earned.', ''),
        'activity[].at': ('When it happened (ISO 8601). The card shows the time since then ("3m ago").', ''),
        'balance.available': ('Coins the user can spend now. The big number on Home and Coins.', ''),
        'balance.expiring': ('Coins about to expire, or null. When set, the red warning shows under the balance.', 'null or object'),
        'balance.expiring.points': ('How many coins expire within the warning window.', ''),
        'program.ended': ('true when the programme is over: Earn shows the end message, no trade button; Home hides the "earn coins" card.', ''),
        'program.creditMode': ('When earned coins are credited: "delayed" (after creditDelayDays) or "in-day" (through the day).', '"delayed" | "in-day"'),
        'program.dailyMaxPoints': ('Most coins a user can earn per day, or null for no maximum. Shown in the rules and next to the rate range; null hides both.', 'number or null'),
        'program.minHoldMinutes': ('Minimum time a position must be held to earn. Shown in the rules.', ''),
        'program.minHoldSeconds': ('The same minimum in seconds. When it is not a whole number of minutes the rule reads "at least 90 seconds"; when it is 0 the rule is not shown.', ''),
        'program.tzMinutes': ('Time zone of the programme as minutes from UTC (420 = GMT+7). Sent back to the coin list endpoints; the pages format every date in GMT+7 (WIB).', ''),
        'program.creditDelayDays': ('Days between the trading day and crediting, in "delayed" mode. Shown in the rules.', ''),
        'program.expiryDays': ('Days after crediting until coins expire. Shown in the rules.', ''),
        'program.creditWithinMinutes': ('NOT FROM THE API: fixed in the UI. Longest time for coins to arrive after a position is closed. Shown as "Updates within 15 mins" and in the in-day rule.', ''),
        'program.resetTime': ('Local time (WIB) at which a new earning day starts. Shown in the rules.', 'HH:MM'),
        'program.expiryWarningDays': ('Size of the "expiring soon" window in days: the balance warning text and the red highlight on lots.', ''),
        'program.tradingTask': ('false when the trading task is off or hidden for this user: Home hides the "earn coins" card of the rewards grid and the bottom bar drops the Earn tab.', ''),
        'program.joinRequirement': ('Guests (no token): "signup". Otherwise NOT SENT BY THE LOYALTY API: derive it from the app sign-in data (kycApproveTime = 0 -> "kyc"; kycApproveTime > 0 and firstDepositTime = 0 -> "deposit"; else null). When set, the Today card on Earn shows "How to start" instead of today\'s figures, Earn shows no account picker and no rates table, and every Redeem button (Home, Coins) opens the "How to start" sheet instead of Tada.', 'null | "signup" | "kyc" | "deposit"'),
        'program.termsUrl': ('Address of the Terms & Conditions document. Earn shows a `Terms & Conditions` text button under the How it works rules; the app opens this address in its own in-app webview (intent `terms`, spec §95). The document is a PDF. Null or missing hides the button. The mock points at a sample PDF.', 'URL of a PDF, or null'),
        'program.rateRange': ('Lowest and highest earning rate of the programme, or null when it has no rate yet. Shown as "70–100 coins per lot" to users without a trading account, and its max in tour step 2. Null hides both.', 'object or null'),
        'program.rateRange.min': ('Lowest coins per lot.', ''),
        'program.rateRange.max': ('Highest coins per lot. One figure is shown when min = max.', ''),
        'accounts[].id': ('Trading account number, shown as is. The list is empty for users without a live account.', ''),
        'accounts[].eligible': ('Whether this account takes part in the programme (false e.g. for an MT5 group that is excluded).', ''),
        'accounts[].group': ('Full MT5 group name of the account, e.g. Direct\\VIP1 (tradingTask/get, spec §51). A tier only when it is exactly (any case) Direct\\Mini400 = Micro, Direct\\Mini10 = Standard, Direct\\VIP1 = VIP, Direct\\MIVIP = Platinum; others (e.g. 1F\\Direct\\Mini10) show no tier and no upgrade row.', ''),
        'accounts[].lifetimeDeposit': ('Approved deposits into this account, USD; 0 when none (every account, eligible or not). The tier sheet compares it with the next tier\'s threshold, fixed in the page: 0, 200, 1,000, 5,000.', 'number'),
        'accounts[].active': ('false when the account has never been funded (tradingTask/get `activateTime` = 0, a newly opened account); true otherwise, also when the API does not send `activateTime`. An eligible inactive account shows a notice and `Deposit to account …` (Deposit for that account) in place of the trade button.', 'boolean'),
        'accountStep': ('The user\'s own next account step, NOT SENT BY THE LOYALTY API: from the app sign-in data, as `program.joinRequirement` (kycApproveTime = 0 -> "kyc"; kycApproveTime > 0 and firstDepositTime = 0 -> "deposit"; else null), but set whatever the programme, also when tradingTask is false. Null for guests. Missions uses it for the first real trade\'s button: Verify, Deposit, else Trade (spec §100).', '"kyc", "deposit" or null'),
        'missions': ('Whether the user has missions: newbieTask/get (guest/newbieTask/get signed out) answered newbieTask true (27 Nov). True: Earn\'s tabs (Trade to Earn, Missions) are the header of Earn and Missions, and Home shows the Missions shortcut; with no first deposit yet (`program.joinRequirement` not none, guests too) the bottom bar\'s Earn opens Missions and Missions carries HOT, else Earn opens Trade to Earn with HOT on it. False or a failed call hides them.', ''),
        'rewardStore': ('Plan B (spec §59, §61): true while the in-webview Reward Store stands in for Tada. Redeem buttons then open store.html / reward.html for everyone, and the recent activity shows coin entries only. A config switch on HSB\'s side (not from the loyalty API); false by default.', ''),
        'selectedAccountId': ('The trading account the app currently trades with (tradingTask/get `selectedAccountId`); null for guests. Used only as a tie-break: the pages show the eligible account on the highest tier, and among several on that tier this one (spec §55).', 'string | null'),
        'accounts[].rates[].type': ('Kind of rate row. Empty list for an account that is not eligible.', '"symbol" | "symbol_group" | "any"'),
        'accounts[].rates[].value': ('Symbol (shown as is), or group: forex, metal, energy, index, stocks, other (label = copy key rate.<value>). For type "any": "other" or null, shown as "Others".', 'string or null'),
        'accounts[].rates[].ptsPerLot': ('Coins earned per lot for that row. Rows come highest first, the "any" row last, never 0.', ''),
        'tiers[].group': ('One element per MT5 group the programme has rates for (tradingTask/get, spec §51), unsorted; full group name. The page keeps the four tier groups, in tier order. None for guests.', ''),
        'tiers[].rates[].type': ('Rates of this group, made by the same function as an account\'s rates. Shown in the tier sheet\'s table.', '"symbol" | "symbol_group" | "any"'),
        'tiers[].rates[].value': ('As accounts[].rates[].value.', 'string or null'),
        'tiers[].rates[].ptsPerLot': ('Coins per lot on this tier for that row.', ''),
        'view': ('PREVIEW ONLY. "loading" or "error" replaces the page content with the loading placeholder or the error message. In the product this comes from the state of the requests, not from data.', '"loading" | "error", optional'),
        'tour.firstVisit': ('PREVIEW ONLY. Forces the guided tour to open as on a first visit.', ''),
        'tour.simulatedBalance': ('Figure the balance counts up to in tour step 3 (a simulation). No effect if the real balance is already higher.', ''),
    },
    'dashboard': {
        'rewards[].id': ('HSB\'s key for the reward card (POST /app/point/catalog, number in the API, text here). Sent as data-reward and as reward_id in loyalty_reward_click. Not a Tada id: it does not open the reward in Tada.', ''),
        'rewards[].name': ('Reward name as HSB sends it (may include a denomination, e.g. "Rp50.000"), two lines at most.', ''),
        'rewards[].points': ('Price in coins on the card.', ''),
        'rewards[].image': ('HTTPS link to the reward image, hosted by HSB: square, transparent background, product centred, at least 460px; shown whole.', ''),
        'rewards[].category': ('Reward Store category (spec §59), from the catalog API: gadget_electronics, tour_travel, shopping_voucher, fnb_voucher or home_living. Any other value, or null: the reward shows only under "All" in the store.', 'string or null'),
        'rewards[].description': ('One line about the reward (point_featured_gift.gift_description), on its store page under "About this reward"; no section when null.', 'string or null'),
        'rewards[].badge': ('"Hot" or "New" on the reward\'s picture in the store; `hot` rewards come first in Popular Rewards.', '"hot" | "new" | null'),
        'rewards[].showOnHome': ('True for the rewards Home\'s grid shows (point_featured_gift.show_on_dashboard). The store shows every reward.', ''),
        'catalog': ('Home\'s catalog in three parts (spec §89), from POST /app/point/catalog_strategic: signed in { clientId }, guests { clientId: 0, clientGroup: "direct_client" }. Read only while the switch CATALOG_STRATEGIC (data-source) is on; then `rewards` is not used. Order as sent: P1, then P2, then P3, each part ordered by the backend. Empty list: no rewards sections. Null: the call failed; the rewards section shows an error with Try again.', 'array | null'),
        'catalog[].id': ('As rewards[].id.', ''),
        'catalog[].name': ('As rewards[].name.', ''),
        'catalog[].points': ('The real price in coins (what the user pays). On a deal it is the price shown big; the struck price is originalPoints.', ''),
        'catalog[].image': ('As rewards[].image: a full URL (API `image`, gift_image_url).', ''),
        'catalog[].category': ('As rewards[].category (tracking only on Home).', ''),
        'catalog[].badge': ('As rewards[].badge. Not shown on Home.', '"hot" | "new" | null'),
        'catalog[].section': ('"p1" = a deal (just out of reach, struck price, countdown); "p2" = pricier gifts; "p3" = cheaper ones. P2 and P3 show under More rewards. Items with another value are dropped.', '"p1" | "p2" | "p3"'),
        'catalog[].discountPct': ('P1 only: the % off shown on the picture (whole number, 10–20). Null elsewhere.', 'number | null'),
        'catalog[].originalPoints': ('P1 only: the struck price, above `points`. Null elsewhere, and on a P1 item whose originalPoints is not above points (then no % off either).', 'number | null'),
        'catalog[].discountExpiration': ('P1 only: when the deals end, UTC ISO (e.g. "2027-01-08T16:59:59Z"), the same on every P1 item: one countdown in the deals\' head. At zero the deals turn into plain cards and the page asks catalog_strategic again once; the backend answers with new deals.', 'string | null'),
    },
    'trading-task': {
        'today.lots': ('Lots traded today: every valid position closed today (the API\'s today.lots), whether its coins have arrived or not; it keeps rising after the daily maximum. Up to 2 decimals (spec §79).', ''),
        'today.points': ('Coins earned today.', ''),
        'today.status': ('Where today\'s coins stand. Picks the line under the figures: earning = coins are arriving (shown even while lots and coins still read 0), credited = all in the balance, not_started = no trade yet, pending (delayed programmes) = no line.', '"not_started" | "earning" | "credited" | "pending"'),
        'today.capped': ('true when today\'s maximum is reached.', ''),
        'selectedAccountId': ('The trading account the app currently trades with (tradingTask/get `selectedAccountId`, the same value as common.selectedAccountId); one of common.accounts[].id. Missing or null when the user has no account. Since spec §55 it is only the tie-break and the fallback: Earn opens on the account chosen for the session (shared/tiers.js chosenAccountId).', 'string or null'),
        'history[].date': ('A trading day, newest first. Today is included once it has coins arriving and is labelled "Today".', 'YYYY-MM-DD'),
        'history[].lots': ('Lots traded that day.', ''),
        'history[].points': ('Coins earned that day.', ''),
        'history[].status': ('Badge of that day. Days with status "pending" are not listed.', '"earning" | "credited" | "pending"'),
        'history[].capped': ('true when that day reached the maximum ("Reached Max Coins").', ''),
    },
    'point-balance': {
        'items[].source': ('Where the lot came from; its label is copy key pb.source.<source>.', '"trading" | "daily_checkin" | "adjust" | "newbie"'),
        'items[].earnedOn': ('Day the coins reached the balance (not the trading day).', 'YYYY-MM-DD'),
        'items[].total': ('Coins earned in this lot ("Earned").', ''),
        'items[].remaining': ('Coins of this lot not yet spent ("Remain"); for an expired lot, the coins that expired unspent.', ''),
        'items[].status': ('State of the lot. earning/active/used-before-expiry show in Available; expired and used-then-expired show in Expired.', '"earning" | "active" | "used" | "expired"'),
        'items[].expiresAt': ('Expiry of the lot; only its day is shown. May be null while earning.', 'date or ISO 8601, or null'),
        'items[].list': ('Tab the lot belongs to.', '"available" | "expired"'),
        'items[].expiringSoon': ('true when the lot still has coins and expires within 10 days: its expiry line turns red.', ''),
        'history[].happenedAt': ('When the movement happened. Its time is shown after the label; rows are ordered by it, newest first.', 'ISO 8601'),
        'history[].date': ('Local day of happenedAt. Rows are grouped under it.', 'YYYY-MM-DD'),
        'history[].type': ('Kind of movement. earn shows the source as its label; consume = "Redeemed reward"; refund = "Refund"; expire = "Expired"; adjust_* = "Adjustment".', '"earn" | "consume" | "refund" | "expire" | "adjust_positive" | "adjust_negative"'),
        'history[].source': ('Where the coins came from or went to; label of an earn row (copy key pb.source.<source>).', '"trading" | "daily_checkin" | "adjust" | "newbie" | "redeem"'),
        'history[].points': ('Signed amount: positive added, negative taken. One row per credit: several earn rows a day are normal and are not merged.', ''),
        'usedItems[]': ('PREVIEW ONLY. Lots added by the has-used state. Same remark.', 'same shape as items[]'),
        'loadMoreError': ('PREVIEW ONLY. Shows the failed-to-load row at the end of a long list.', 'optional'),
        'empty.available': ('PREVIEW ONLY. Empties the Available tab.', 'optional'),
        'empty.expired': ('PREVIEW ONLY. Empties the Expired tab.', 'optional'),
        'empty.history': ('PREVIEW ONLY. Empties the History tab.', 'optional'),
    },
    'store': {
        'rewards[].id': ('As dashboard rewards[].id. reward.html?id= picks one.', ''),
        'rewards[].name': ('As dashboard rewards[].name.', ''),
        'rewards[].points': ('Price in coins; on a reward\'s page it is set against the user\'s balance.', ''),
        'rewards[].image': ('As dashboard rewards[].image. Tour & Travel rewards are shown cropped to a wide frame, so their picture should fill the square.', ''),
        'rewards[].category': ('As dashboard rewards[].category: places the reward in the store\'s sections and category tabs.', 'string or null'),
        'rewards[].description': ('As dashboard rewards[].description.', 'string or null'),
        'rewards[].badge': ('As dashboard rewards[].badge.', '"hot" | "new" | null'),
        'rewards[].showOnHome': ('As dashboard rewards[].showOnHome (not used by the store).', ''),
    },
    'redemptions': {
        'total': ('Number of orders the user has (the `total` of POST /app/point/orders). While the list holds fewer, it loads the next page on scroll (page, pageSize 20).', ''),
        'orders[].orderReference': ('Order id from POST /app/point/orders (spec §52). Opens the order: fetchOrder(orderReference).', ''),
        'orders[].orderNumber': ('Order number shown to the user, e.g. TADA26101214305512.', ''),
        'orders[].status': ('Normalised by the backend. Badge: new = Order placed, on process = Processing, completed, canceled = Cancelled, failed.', '"new" | "on process" | "completed" | "canceled" | "failed"'),
        'orders[].orderDate': ('When the order was placed (ISO 8601). List is newest first.', ''),
        'orders[].firstItemName': ('Name of the order\'s first reward (POST /app/point/orders `firstItemName`, settled 20 Oct 2026). Empty when the order has no items: the row reads "Reward".', ''),
        'orders[].coinSpent': ('Coins taken for the order; null until the order has a coin transaction (no amount shown).', ''),
        'details[].orderReference': ('MOCK ONLY: the demo\'s orders for fetchOrder(ref). With the API, one POST /app/point/order/detail { orderReference } per order (the Tada order) joined with its row of the list, in this shape.', ''),
        'details[].orderNumber': ('As in the list.', ''),
        'details[].status': ('Current status (phase 1 has no step-by-step history).', 'as orders[].status'),
        'details[].orderDate': ('When the order was placed.', ''),
        'details[].lastStatusAt': ('When the status last changed: "Updated {date}, {time}". null: the line is hidden (no endpoint sends it for now).', ''),
        'details[].coinSpent': ('Coins taken for the order; null until the order has a coin transaction (no amount shown).', ''),
        'details[].refunded': ('true when the coins went back to the balance: a green note. No endpoint sends it for now (always false with the API).', ''),
        'details[].items[].name': ('Reward name.', ''),
        'details[].items[].type': ('Kind: decides the block shown. egift: evoucher; pln / pulsa / ewallet: token (the Tada vendorDetail); physical: tracking. Others: label "Reward".', '"egift" | "physical" | "pln" | "pulsa" | "ewallet" | …'),
        'details[].items[].quantity': ('Quantity.', ''),
        'details[].items[].status': ('Item status; shown only when it differs from the order\'s.', ''),
        'details[].items[].evoucher': ('E-gift items only; null otherwise. Each item has at most one of evoucher, token, tracking.', 'object or null'),
        'details[].items[].token': ('PLN / mobile credit items only; null otherwise.', 'object or null'),
        'details[].items[].tracking': ('Physical goods only, once shipped; null otherwise.', 'object or null'),
        'details[].items[].evoucher.code': ('E-voucher code. Arrives in clear; hidden until Show, then copyable.', 'string or null'),
        'details[].items[].evoucher.pin': ('E-voucher PIN, same handling.', 'string or null'),
        'details[].items[].evoucher.link': ('Voucher link: "Open voucher" (intent `voucher`, data-url).', 'string or null'),
        'details[].items[].evoucher.expiredDate': ('"Valid until {date}".', 'ISO 8601 or null'),
        'details[].items[].token.serialNumber': ('PLN / mobile credit token. Hidden until Show, then copyable.', ''),
        'details[].items[].token.message': ('Message shown under it.', ''),
        'details[].items[].tracking.awbNumber': ('Physical goods: AWB number (copyable).', ''),
        'details[].items[].tracking.shippingCompany': ('Courier.', ''),
        'details[].items[].tracking.trackingNumber': ('Tracking number.', ''),
        'details[].recipient.name': ('Physical goods: "Delivery to".', ''),
        'details[].recipient.address': ('Address.', ''),
        'details[].recipient.postalCode': ('Postal code.', ''),
    },
    'newbie': {
        'newbieTask': ('false: nothing to show (no task for the client group, not started, more than 7 days after the end, blacklisted, or every task hidden). The answer then has no other field; the page says the campaign is not available, and the entry points (not decided yet) are hidden.', ''),
        'now': ('serverTime of newbieTask/get: the time the statuses were worked out at (on UAT it may be simulated with currentTime). Not shown.', 'ISO 8601 UTC'),
        'program.taskId': ('The Newbie task id. Tracking only, never shown.', ''),
        'program.periodFrom': ('Campaign start. Not shown (the dates line was removed, 27 Nov).', 'ISO 8601 UTC'),
        'program.periodTo': ('Campaign end, an open end (the last day is the day of periodTo minus 1 second). Not shown.', 'ISO 8601 UTC'),
        'program.tzMinutes': ('The task\'s time zone, minutes east of UTC (420 = GMT+7). Every date and time on the page uses it, not the device\'s.', ''),
        'program.expiryDays': ('pointExpirationWindow: days the coins can be used after they arrive ("Coins can be used for N days"). null hides the rule.', 'number or null'),
        'program.ended': ('true after the end (the API sends the page up to 7 days after it): no buttons and no finger; tasks not done come as expired; the vault banner says the missions have ended (unless every task is done).', ''),
        'program.termsUrl': ('Terms & Conditions document (a PDF); the app opens it in its own webview (intent `terms`, as on Earn, spec §95); null hides the button. The mock points at a sample PDF.', 'URL or null'),
        'totalPoints': ('Sum of the points of the tasks drawn (worked out by the converter, not totalPoint, which also counts tasks this version does not know; spec §98). The vault banner: "Unlock up to {total} coins".', ''),
        'earnedPoints': ('Sum of the points of the done tasks drawn (worked out like totalPoints, not earnedPoint). The vault banner once every task is done: "You unlocked {earned} coins".', ''),
        'tasks[].event': ('eventType: one card per task sent, always in the order signup, first_trade_demo, kyc, ftd, first_trade_real (Change 1, spec §98). A task not sent (turned off by the admin) is not drawn; an eventType this version does not know is left out.', '"signup" | "first_trade_demo" | "kyc" | "ftd" | "first_trade_real"'),
        'tasks[].status': ('Shown as sent, never worked out by the page: Every card has a reward box on the right: the coins, and under them todo = a button (signed in: Trade on the first demo trade, Verify on KYC, Deposit on the first deposit, and on the first real trade the step still missing by program.joinRequirement: Verify, Deposit, else Trade; signed out: Sign up on signup, Log in on the others; signup is never todo when signed in; a finger taps the first one that is not signup), processing = "Crediting", done = "Completed" (received date and use-by date under the name), not_eligible and expired = dimmed with a tag.', '"todo" | "processing" | "done" | "not_eligible" | "expired"'),
        'tasks[].points': ('point: coins earned (done) or to earn (the others).', ''),
        'tasks[].issuedAt': ('issueTime: when the coins arrived; done only, else null.', 'ISO 8601 UTC or null'),
        'tasks[].expiresAt': ('pointExpirationTime: last moment the coins can be used; done only, else null.', 'ISO 8601 UTC or null'),
    },
    'checkin': {
        'checkIn': ('The `result` of POST /pointSys/app/point/checkinTask/getList { clientId, timestamp }, as it is (`fetchCheckIn()`; the page works nothing out beyond what is said below). `display` 0 (or no display): no Daily check-in tab (state ck-off). Guests do not call it: their tab follows the CHECKIN switch only.', 'object'),
        'checkIn.display.taskId': ('The check-in task id; sent back by checkinTask/checkin { clientId, taskId, timestamp }. Never shown.', ''),
        'checkIn.display.today.cycle': ('The streak the user is in. Never shown (D4: only check-ins of this cycle fill the chain).', ''),
        'checkIn.display.today.dayInCycle': ('Today\'s day in the streak (D6): the link drawn as today. Also the flame\'s count once checked in (D5 counts the rows of this cycle).', ''),
        'checkIn.display.today.todayDate': ('Today by the server (GMT+7). Only the mock uses it (the row a mock check-in adds); the page never works out "today" itself.', 'YYYY-MM-DD'),
        'checkIn.display.today.checkInState': ('can_checkin: the Check in button (with participateStatus allow, D7); checked_in_today: no button, "come back tomorrow for +Y" (D9: the coins of the next dayInCycle, Day 1 after the last); completed: the user has used up every streak of the campaign, one line only (D8).', '"can_checkin" | "checked_in_today" | "completed"'),
        'checkIn.display.participateStatus': ('not_allow: the button is off and no reason is shown (D11).', '"allow" | "not_allow"'),
        'checkIn.display.participateNotAllowReason': ('For logs only, never shown.', ''),
        'checkIn.config.cycles[].cycle': ('Only cycles[0] is read.', ''),
        'checkIn.config.cycles[].days[].dayInCycle': ('Day of the streak. N = days.length is not fixed (5, 7, 10, more wraps to a second row); the last day is the gift. Days are matched by dayInCycle, never by position.', ''),
        'checkIn.config.cycles[].days[].pointValue': ('Coins for that day, shown under its link (may be 5.0: formatted as everywhere).', ''),
        'checkIn.status.checkins[].cycle': ('Rows of today.cycle fill the chain (D4); every row is history.', ''),
        'checkIn.status.checkins[].dayInCycle': ('Which link the row fills; "Day {n}" in History.', ''),
        'checkIn.status.checkins[].checkinDate': ('History, newest first (the API sends oldest first, unbounded): the page sorts and shows 10, then "All coin history" (Coins).', 'YYYY-MM-DD'),
        'checkIn.status.checkins[].pointEarned': ('"+N" in History; after a check-in, the coins of the new row are the ones the celebration shows.', ''),
        'checkIn.display.termsUrl': ('The Terms & Conditions PDF uploaded for this task in CRM (one file for all languages, Nemo 18 Dec 2026), opened in the app\'s webview (intent `terms`, as on Earn). null (or "") hides the button (state ck-no-terms). The mock points at a sample PDF.', 'URL or null'),
        'checkIn.display.pointExpirationType': ('The coins\' expiry, from the task\'s config in CRM: days_after_claim = the rule "Coins can be used for N days from the day you receive them" (N = pointExpirationWindow); no_limit = "Coins from check-in do not expire" (state ck-no-expiry). Missing hides the rule. Not status.checkins[].claimExpirationTime: that is the claim deadline, not the coins\' expiry.', '"days_after_claim" | "no_limit"'),
        'checkIn.display.pointExpirationWindow': ('Days, with days_after_claim; null with no_limit. Missing, null or 0 with days_after_claim hides the rule.', 'number or null'),
    },
}
SOURCES = [
    ('common', 'mock/common.json', None, 'Shared by all pages — `fetchCommon()`'),
    ('dashboard', 'mock/dashboard.json', 'default', 'Home — `fetchPage(\'dashboard\')`'),
    ('trading-task', 'mock/trading-task.json', 'default', 'Earn — `fetchPage(\'trading-task\')`'),
    ('point-balance', 'mock/point-balance.json', 'default', 'Coins — `fetchPage(\'point-balance\')`'),
    ('redemptions', 'mock/redemptions.json', 'default', 'Redemption history — `fetchPage(\'redemptions\')` (list) and `fetchOrder(ref)` (one order, shape of `details[]`)'),
    ('store', 'mock/store.json', 'default', 'Reward Store and its reward page — `fetchPage(\'store\')`: the whole catalog (spec §59)'),
    ('newbie', 'mock/newbie.json', 'default', 'Newbie tasks — `fetchPage(\'newbie\')`: newbieTask/get or guest/newbieTask/get read by `toNewbie` (Newbie spec, Story 9)'),
    ('checkin', 'mock/checkin.json', 'default', 'Daily check-in — `fetchCheckIn()` (checkinTask/getList), spec §101'),
]
TYPES = {'str': 'string', 'int': 'number', 'float': 'number', 'bool': 'boolean', 'NoneType': 'null', 'list': 'array', 'dict': 'object'}


def walk(value, path, out):
    if isinstance(value, dict) and value:
        for key, inner in value.items():
            walk(inner, f'{path}.{key}' if path else key, out)
    elif isinstance(value, list) and value and isinstance(value[0], dict):
        merged = {}
        for item in value:
            for key, inner in item.items():
                if merged.get(key) is None:
                    merged[key] = inner
        for key, inner in merged.items():
            walk(inner, f'{path}[].{key}', out)
    elif isinstance(value, list):
        out[path + '[]'] = (TYPES[type(value[0]).__name__] if value else 'array', json.dumps(value, ensure_ascii=False))
    else:
        out[path] = (TYPES[type(value).__name__], json.dumps(value, ensure_ascii=False))


def main():
    lines = [
        '# Data contract',
        '',
        '_Generated from the mock files by `tools/build-data-contract.py`. Do not edit by hand._',
        '',
        'These are the only data the pages read. All of it enters through `shared/data-source.js`: today that file',
        'reads the mock JSON; to connect the API, make its functions return **these same shapes** and nothing else',
        'changes. Field names say `points` for historical reasons; on screen the unit is always "coins".',
        '',
        'Rows marked **PREVIEW ONLY** or **DEMO generator** exist for the demo and are not expected from the API.',
        'Dates without a time are calendar days in WIB (GMT+7). Amounts are whole coins.',
        '',
    ]
    missing = []
    for name, file, key, title in SOURCES:
        data = json.loads((ROOT / file).read_text(encoding='utf-8'))
        raw = data
        data = data[key] if key else {k: v for k, v in data.items() if k not in ('stateGroups', 'states', 'default')}
        found = {}
        walk(data, '', found)
        # Fields that only appear inside preview states (e.g. balance.expiring.points) are documented too.
        documented = FIELDS[name]
        missing += [f'{name}: {path}' for path in found if path not in documented and not any(path.startswith(p.rstrip('[]') + '[].') for p in documented if p.endswith('[]'))]
        lines += [f'## {title}', '', f'Example file: `{file}`' + (' (`default`)' if key else ''), '',
                  '| Field | Type | Example | Meaning |', '|---|---|---|---|']
        for path, (meaning, note) in documented.items():
            kind, example = found.get(path, ('', ''))
            kind = note or kind
            if len(example) > 46:
                example = example[:43] + '…'
            lines.append(f'| `{path}` | {kind} | {("`" + example + "`") if example else ""} | {meaning} |')
        lines.append('')
        del raw
    if missing:
        sys.exit('Fields in the mocks without a description in tools/build-data-contract.py:\n  ' + '\n  '.join(missing))
    (ROOT / 'DATA.md').write_text('\n'.join(lines), encoding='utf-8')
    print('Wrote DATA.md')


if __name__ == '__main__':
    main()
