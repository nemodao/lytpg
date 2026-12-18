# Handoff 22 — Daily check-in tracking; turn the check-in switch on in the UAT build

**Who this is for:** developers (and their AI assistants) who have applied handoff 21. Everything not named here is
unchanged. Spec §102.

Exact line changes are in `CHANGES-since-handoff-21.diff` in the package.

## 1. The check-in switch in the UAT build

The UAT build of handoff 21 has the switch off: `NEXT_PUBLIC_CHECKIN` was not set when it was built, so Earn shows no
Daily check-in tab for anyone. Add `NEXT_PUBLIC_CHECKIN=true` to the UAT build env (next to
`NEXT_PUBLIC_MISSIONS=true`) and build again. It is a `NEXT_PUBLIC_` variable: it must be there at build time; setting
it on the running server does nothing. PRD stays off.

## 2. Tracking (`TRACKING.md` §I)

Three things are added; nothing is renamed or removed.

- **New parameters** (add them to the list that is cleared before each push, `PARAMS` in `shared/tracking.js`):
  `checkin_tab`, `checkin_state`, `checkin_day`, `checkin_days`, `checkin_done`, `last_day`, `result`, `error_code`.
  All text, as every other parameter.
- **`checkin_tab`** (`true` | `false`) on every event of Earn (`page=earn`) and Missions (`page=missions`): whether
  Earn's tabs include Daily check-in (`common.checkInTab`). Not sent on other pages.
- **`loyalty_checkin_view`** (new): once per page load, when the check-in card is first drawn from getList (not for
  guests, not on the error view). Parameters from `checkInView`: `checkin_state` (`can` | `checked` | `completed` |
  `not_allow`, from `view.state`), `checkin_day` (`todayDay`), `checkin_days` (`n`), `checkin_done` (`doneCount`),
  `last_day` (`todayDay === n`). `checkInParams` in `shared/checkin.js`.
- **`loyalty_checkin_click`** gains `checkin_day`, `checkin_days`, `checkin_done`, `last_day` (as data attributes on
  the button, `checkInAction`).
- **`loyalty_checkin_result`** (new): as soon as checkinTask/checkin has answered after a press, before getList is
  read again (so it is sent even if that getList fails). `result`: `success` (CHECKIN_SUCCESS), `already`
  (ALREADY_CHECKIN, with `error_code` = `ALREADY_CHECKIN`) or `fail` (with `error_code` = the API's message, or
  `ERROR_SYSTEM` when no answer came); plus `checkin_day`, `checkin_days`, `checkin_done`, `last_day` of the streak as
  it was pressed. `mountCheckIn` in `shared/checkin.js`.

The old note "a check-in that worked is not sent from the page" is replaced: the result is now sent.

Checks: `node tools/check-tracking.mjs` gains five check-in scenarios (the view and result after a press, a failed
press on the last day, opening after checking in, `checkin_tab` true and false on Earn, Missions with the tab).

## In your build

Applied in your code on branch `handoff-22` from `uat` (`5a6a951`, handoff 21 as deployed), package
`hsb-loyalty-handoff-22`: `f7d9add` (sync) and `54aaf73` (`core/tracking` PARAMS and `checkin_tab`;
`checkInParams` / `checkInResultParams` in `core/checkin`; the view and result in `CheckInContainer`; the button's
attributes in `StreakSection`). Checked: typecheck and eslint clean; 1465 unit tests; e2e mobile 128 (five new
tracking scenarios, the event count now 46); parity 381/381 against the handoff pages and 381/381 in the app.

## Checks

- `node tools/check-tracking.mjs`: passes (46 events).
- No change to `DATA.md`, `STATES.md`, copy or styles.
