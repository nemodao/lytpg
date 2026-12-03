# Handoff 18 — Coin source "newbie" in Coins

**Who this is for:** developers (and their AI assistants) who have applied handoff 17. Everything not named here is
unchanged. Spec §94.

Exact line changes are in `CHANGES-since-handoff-17.diff` in the package.

## 1. Label of the source "newbie"

Coins from the Newbie tasks come through `coin/summary`, `listAvailable`, `listExpired` and `coin/ledger` with
`source = "newbie"`. Today that word shows raw. It now reads **New user bonus** (id "Bonus Pengguna Baru",
zh "新手奖励").

- Copy: new key `pb.source.newbie` in `copy/en.json`, `id.json`, `zh.json`.
- `pages/point-balance.js`: one `SOURCES` list, `['trading', 'daily_checkin', 'adjust', 'newbie']`, serves both the
  lot label (`source`) and the History label (`historyLabel`). Any other source still shows as received.
- This label must be **live on PRD before the Newbie tasks are turned on**.
- Newbie never takes coins back: there is no `clawback` ledger type to handle.

## 2. Data and states

- `DATA.md`: `items[].source` and `history[].source` list `"newbie"`.
- `STATES.md`: new Coins state `newbie-coins` (PREVIEW ONLY): the 10 Oct lot and its three History credits come from
  `newbie`.

## In your build

Applied in your code on branch `handoff-18` from `uat` f9744c3 (handoff 17), package `hsb-loyalty-handoff-18`:
`53590a9` (handoff sync: copy en/id/zh, Coins mock with `newbie-coins`), `893e92b` (`SOURCES` in
`features/CoinBalance/utils/labels.ts` gains `newbie`; `labels.test.ts` covers it in en, id and zh; parity cases
`newbie-coins` and `newbie-coins-history-id` in `e2e/parity/coins.spec.ts`). Checked: typecheck, eslint, stylelint,
1276 unit tests, 109 e2e, parity 279/279.

## Checks

- `python3 tools/check-copy.py`, `node mock/api/check.mjs`.
- Shots at 375 wide: Coins `?state=newbie-coins`, Available and History, en / id / zh, light and dark. The longest
  label (id, with its date) fits on one line.
