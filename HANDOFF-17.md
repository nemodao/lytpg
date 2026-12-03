# Handoff 17 — Tracking of the discount items and the tier card on Home

**Who this is for:** developers (and their AI assistants) who have applied handoff 16. Everything not named here is
unchanged. Spec §93. Nothing changes on screen: tracking only.

Exact line changes are in `CHANGES-since-handoff-16.diff` in the package. The full event list is `TRACKING.md`.

## 1. Discount items (the deals of the sale card)

In tracking, the deals of the "Limited Sales" card are **discount items**, so they are not read as trades.

- **Renamed:** `loyalty_card_click` `target=deal` is now `target=discount_item` (the Trade N lots more / Start earning
  button). If a GTM report or filter already uses `deal`, change it.
- **New view `loyalty_discount_items_view`** (`watchDiscountItems` in `pages/dashboard.js`): the first discount item of
  the sale card at least half on screen, once per page load (`trackView`). Parameters: `reward_count` (items on the
  card), `affordable_count` (items the balance covers; not for guests), `time_left` (`0-1d` | `1-3d` | `3d+`,
  `timeLeftRange` in `shared/tracking.js`). Not sent while the items show as plain cards (ended).
- **Taps on a discount item** (`discountAttrs` in `pages/dashboard.js`) add:
  - `tap`: `card` (picture or name) | `redeem` (Redeem, once covered), both on `loyalty_reward_click` `part=p1`;
    `trade` | `start` on `loyalty_card_click` `target=discount_item`;
  - `discount_pct`: the item's % off;
  - `short_range`: coins still needed (`shortRange`, as on the Reward Store); not for guests, not once covered.
- The Trade / Start earning button also carries the item: `position`, `reward_id`, `reward_name` (`itemAttrs`).
  `tier` stays, with `trade` only.

## 2. Tier card on Home

- **New view `loyalty_tier_card_view`** (`watchTierCard` in `pages/dashboard.js`): the tier card at least half on
  screen, once per page load, with `tier` and `next_tier`.
- **New click `loyalty_tier_bar_click`**: a tap on the tier bar (the four tiers) inside the card. `tierLadder` in
  `shared/components.js` takes a third argument, extra attributes on the bar; `tierCard` passes
  `data-track="loyalty_tier_bar_click"` with the tier attributes. The nearest `data-track` wins, so a tap on the bar
  sends only this event; a tap elsewhere on the card still sends `loyalty_card_click` `target=tier`. Both open Earn on
  the account field as before. Earn's tier sheet uses `tierLadder` without the third argument: no event there.
- `loyalty_card_click` `target=tier` gains `next_tier` (the next tier the card shows, `none` on Platinum).

## 3. Event parameters and GA4

- `PARAMS` in `shared/tracking.js` gains `tap`, `discount_pct`, `affordable_count`, `time_left` (each push clears them).
- GTM and GA4 are set up by the product side, not in the code: nothing to do there for developers. (For the record:
  the four Data Layer Variables on the GA4 tag and four event-scoped custom dimensions, `TRACKING.md`, "Setting up GTM
  and GA4", step 4.)

## In your build

Applied in your code on branch `handoff-17` from `uat` f17b6d9 (handoff 16), package `hsb-loyalty-handoff-17`:
`4a8d842` (§1–§3: `core/tracking/index.ts` with the four parameters and `timeLeftRange`; `DealCard.tsx` with
`discountAttrs` and the Trade button's item; `CatalogSection.tsx` with the discount items' view; `TierSection.tsx`
with the card's view, `next_tier` and the bar's event; `TierLadder.tsx` takes `track`; unit tests and
`e2e/tracking-check.spec.ts`, 41 events), `52bb84c` (docs map), `33191e9` (handoff sync). Checked: typecheck, eslint,
1273 unit tests, 109 e2e (tracking scenarios included), parity 275/275.

## Checks

- `node tools/check-tracking.mjs`: new scenarios for the tier card (bar, rest of the card, below Platinum) and the
  discount items (`?state=catalog`, `catalog-afford`, `catalog-guest`); 41 events, all pass.
- `DATA.md`, `STATES.md`, copy, tokens and the look of every page are unchanged.
