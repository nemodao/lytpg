# Handoff 16 — Limited Sales in orange only, no Premium theme

**Who this is for:** developers (and their AI assistants) who have applied handoff 15, parts A to D. Everything not
named here is unchanged. Spec §92.

Exact line changes are in `CHANGES-since-handoff-15.diff` in the package.

## 1. Limited Sales card in orange tones (spec §92)

The deals' sale card (handoff 15 §B3) blended orange into red; the user found it hard on the eyes. It now uses orange
tones only. No new token: two local variables on `.sale` (`pages/dashboard.css`), both mixed from the HOT tokens:

- `--sale-ember`: `color-mix(in srgb, var(--ui-hot-orange) 80%, var(--ui-hot-deep))`, a deeper orange;
- `--sale-char`: `color-mix(in srgb, var(--ui-hot-orange) 72%, var(--hsb-color-mask-opaque))`, a burnt orange.

| Part | Before | Now |
|---|---|---|
| Card's fire (`.sale::before`, last layer) | `--ui-hot-orange` → `--ui-hot-red` 55% → `--ui-hot-deep` | `--ui-hot-amber` → `--ui-hot-orange` 55% → `--sale-ember` |
| Title outline and hard shadow (`.sale__word text`, `.sale__shadow`) | `--ui-hot-deep` | `--sale-char` |
| Bolt outline and drop shadow (`.sale__bolt`) | `--ui-hot-deep` | `--sale-char` |
| Countdown text and its shadow (`.sale__live`) | `--ui-hot-red`, `--ui-hot-deep` 60% | `--sale-char`, `--sale-char` 60% |
| Countdown dot (`.sale__dot`) | `--ui-hot-red` | `--ui-hot-orange` |
| % off tag (`.deal__off`) | `--ui-hot-red` → `--ui-hot-deep` → `--ui-hot-red`, text shadow `--ui-hot-deep` | `--ui-hot-orange` → `--sale-ember` → `--ui-hot-orange`, text shadow `--sale-char` |
| Deal progress fill (`.deal__bar i`) | `--ui-hot-amber` → `--ui-hot-orange` → `--ui-hot-red` | `--ui-hot-amber` → `--ui-hot-orange` → `--sale-ember` |

The yellow letters, the white countdown pill, the deal cards and the HOT label on the bottom bar are unchanged.

The title is also a little smaller: it spans 85% of the head's width instead of all of it
(`pages/dashboard.js`, new `SALE_WIDTH_SHARE = 0.85` in `fitSaleWord`; the 1.5 times cap stays).

## 2. No Premium theme (spec §92)

Loyalty has light and dark only, on the brand colours. Undo the Premium wiring of handoff 11 §4:

- Do not read `isPremium` from `initWebview`, and never set `data-premium` on `<html>`. The app may still send the
  field; ignore it.
- `shared/theme.js`: the `?premium=1` preview is gone; `shared/app.js` no longer carries `premium` on links.
- Bottom bar: no gold artwork. The selected tab shows `<id>-on.png` only; `assets/images/nav/*-on-gold.png` and the
  `.nav__image--gold` / `[data-premium]` rules are removed (`shared/nav.js`, `shared/components.css`).
- Pull to refresh: the loader is created without `premium` (`shared/pull-refresh.js`); `shared/pull-loader.js` itself
  is unchanged.
- Tokens: the `premiumLight` / `premiumDark` values are gone from `tokens/tokens.json`, and `tokens/tokens.css` has no
  `[data-premium]` blocks (`tokens/build.py`). `tokens/hsb-tokens.css` (R3) is unchanged: its Premium layer is never
  switched on.
- Checks: light and dark only (no Premium pass in visual or parity checks).

## In your build

Applied in your code on branch `handoff-16` from `uat` 184795a (handoff 15 part D), package `hsb-loyalty-handoff-16`:
`1f974a1` (§1: `features/Dashboard/components/CatalogSection/CatalogSection.module.css`, `SALE_WIDTH_SHARE` in
`features/Dashboard/utils/catalog.ts`, used by `SaleCard.tsx`), `4f4ba24` (§2: `isPremium` dropped from
`core/webview/config.ts`, `app/webview-bridge.tsx`, `?premium=1` dropped from `core/preview`, `BottomNav` without
gold art, `public/images/nav/*-on-gold.png` removed, `usePullRefresh` without `premium`, parity light and dark only),
`fcd9c2e` (docs map), `6237c6e` (handoff sync, `styles/tokens.css` without `[data-premium]`). Checked: typecheck,
eslint, stylelint, tokens:check, 1273 unit tests, 104 e2e, parity 275/275 (283 less the 8 Premium cases).

## Checks

- `DATA.md`, `STATES.md`, copy and events are unchanged.
- Shots at 402 × 874, light and dark: Home (`?state=catalog`, `catalog-p1-1`, `?lang=id|zh`), Earn, Coins.
