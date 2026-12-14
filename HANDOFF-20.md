# Handoff 20 — Back on the page the app opened leaves Loyalty; first real trade without a programme

**Who this is for:** developers (and their AI assistants) who have applied handoff 19. Everything not named here is
unchanged. Spec §100.

Exact line changes are in `CHANGES-since-handoff-19.diff` in the package.

## 1. Back on the first page

The app's Go Real card (on the app's own Home) gets a "View all missions" link that opens Loyalty straight on Missions:
`<loyalty host>/missions?…`, the language still in `?lang=`. Until now Loyalty was only ever opened on Home, and back
from any other page went to Loyalty's Home first. Opened from the card, that would take two backs to get back to the
app.

New rule for `window.goBack()` (the app calls it for its back, Android's system back included):

1. An open sheet closes first (unchanged), on the first page too.
2. **On the page Loyalty was opened on, back leaves Loyalty** (`ON_BACK`, as on Home), until the user goes to another
   page. Once they have moved (a tab, a card, a link), the page is no longer "the first page", even if they come back
   to it.
3. Then as before: Redemption history follows its back link (`a[data-back]`), Home leaves, the other pages go to Home.

Opened on Home, nothing changes. No new parameter from the app: Loyalty remembers the path it first rendered.

- Where: `app/webview-bridge.tsx` (`window.goBack`), with a ref holding the first path and one saying whether the user
  is still on it.
- Static pages (`pages/*.html`) have no app back, so nothing changes there.

## 2. First real trade without a trading programme

Found in the UAT test of Missions (14 Dec 2026): when `tradingTask/get` answers `tradingTask: false`, `toProgram` sets
`program.joinRequirement` to null, so the first real trade showed `Trade` to a user who has not done KYC.

- New field `common.accountStep` ("kyc", "deposit" or null), in `DATA.md`: the same rule as `program.joinRequirement`
  (`kycApproveTime`, `firstDepositTime` of the user data), but set whatever the programme. Guests: null.
- Missions' first real trade reads `common.accountStep` (was `common.program.joinRequirement`): Verify, Deposit, else
  Trade. The finger follows, as before.
- Nothing else reads it: Home's catalog, "go to Earn" and Earn still read `program.joinRequirement` (the user chose to
  fix Missions only).
- Design source: `shared/data-source.js` (`accountStep: joinRequirementFrom(user)`, null for guests), `pages/newbie.js`,
  `mock/common.json` (`accountStep: null`), `mock/newbie.json` (`just-signed-up`, `needs-kyc`, `needs-deposit` set it;
  new state `no-trading-deposit`: no programme, verified, no deposit: the first real trade shows Deposit).

## In your build

Applied in your code on branch `handoff-20` from handoff 19, package `hsb-loyalty-handoff-20`:

- §1: `10e84b6` (handoff sync), `7ae384e` (`app/webview-bridge.tsx`; three new cases in `app/webview-bridge.test.tsx`:
  opened on Missions, back leaves; moved on, back goes to Home; a sheet still closes first. The Earn and Redemption
  history cases now start from another page, as a user does).
- §2: `6929576` (handoff sync: mocks, states), `db936eb` (`TCommon.accountStep` in `core/types/common.ts`;
  `apiCommon` sets it from `/app/user/info`, `apiGuestCommon` null; Missions reads it; tests in `api.test.ts` and
  `MissionsContainer.test.tsx`; the `common.json` shape snapshot).

Checked: typecheck, eslint clean; 1369 unit tests; e2e mobile 114/114; parity 332/332 against the handoff pages and
332/332 in the app (the new state `no-trading-deposit` included). In a browser against the UAT API: opened on
`/missions`, back sends `ON_BACK`; after Trade to Earn → Missions, back goes to `/home`.

## Checks

- Open Loyalty on `/missions` from the app: one back returns to the app.
- Open Loyalty on Home, go to Earn → Missions: back goes to Home, then back leaves.
- Missions has no sheet; the sheet rule is covered by the unit test (a page opened first with a sheet open: back
  closes the sheet).
