# Handoff 14 — A trading account that was never funded

**Who this is for:** developers (and their AI assistants) who have applied handoff 13. Everything not named here is
unchanged. Spec §87. This is the only change for the release on Saturday 28 Nov 2026.

Exact line changes are in `CHANGES-since-handoff-13.diff` in the package.

## 1. What the backend now sends

`tradingTask/get` → `accounts[].activateTime`: milliseconds, `0` when the account has never been funded (a live account
just opened). A not-yet-activated account now also gets its MT5 group, so it can be `eligible: true`. Checked on UAT
with a test client who funded one account and opened a second one (`activateTime: 0`, eligible).

Data contract (`DATA.md`): new `accounts[].active` boolean = `activateTime !== 0`. A backend that does not send the
field reads every account as funded (`shared/api-adapter.js` `toAccounts`).

## 2. Earn: the account card of an inactive account

An account is **inactive** when it is eligible and `active` is false. Then, on Earn's Trading account card:

| Part | Funded account (unchanged) | Inactive account |
|---|---|---|
| Tag on the right of the field and of its row in the account sheet | `Eligible` (green) | `Not active` (yellow, `badge.inactive`) |
| Tier tag after the number | tier | tier (unchanged) |
| Under the field | upgrade row | one card (`.inactive-card`): the upgrade row's tint, the money-bag art, `tt.inactive.title`, `tt.inactive.body`, and the button `tt.inactive.cta` |
| Rates | rates of the account | rates of the account (unchanged) |
| Bottom of the card | `Trade with account …` | nothing (the button is in the card above) |

- The button: intent `deposit` with the account (as the tier sheet's Deposit: your `payload={{ account }}`, no amount),
  event `loyalty_deposit_click` with `source` = `inactive` (`TRACKING.md`).
- Programme ended: Earn shows only the ended message, as before.
- An ineligible account is unchanged (warning, `Switch to an eligible account`), funded or not.
- Reachable only after a first deposit into another account: before that Earn shows "How to start" and no account
  card, as before.

New copy keys (en / id / zh): `tt.inactive.title`, `tt.inactive.body`, `tt.inactive.cta` (`{account}`),
`badge.inactive`.

## 3. The default account skips never-funded accounts

`shared/tiers.js` `defaultAccountId` (spec §55): when at least one funded account is on a tier, inactive accounts are
left out of the choice, so the pages do not open on a new, empty account (e.g. a new VIP account next to a funded Micro
one). With no funded account on a tier, the rule is as before. The user can still pick the inactive account.

## 4. States

`STATES.md`: new Earn state `account-inactive` (Trading account group).

## 5. In your build

Applied in your code as commits on top of handoff 13 (`hsb-loyalty-handoff-14.zip`): `core/types/common.ts`,
`core/data-source/api-adapter.ts`, `core/tiers/index.ts`, `features/TradingTask/components/AccountsSection/`
(`AccountsSection.tsx`, `AccountName.tsx`, `EligibleBadge.tsx`, new `InactiveCard.tsx`, `Tiers.module.css`), with
tests.

## 6. Checks

1. UAT, a client with a funded and a new account: pick the new one on Earn: `Not active`, the card, `Deposit to account …`
   opens the app's Deposit for that account; no trade button.
2. Same client, fresh session: Earn opens on the funded account.
3. Light and dark; en, id, zh.
