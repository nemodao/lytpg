# Handoff 13 — Android: no glass, a plain rim, animations pause on scroll

**Who this is for:** developers (and their AI assistants) who have applied handoff 12. Everything not named here is
unchanged: copy, data, events, states. One new token: `--scroll-idle` (§3).

**Why:** on Android the pages still stuttered after handoff 12, on scroll, on the tab bar and in the tour; desktop was
smooth (spec §86). With Chrome on a software GPU standing in for a phone's, scrolling Home kept the GPU busy almost the
whole time. The bottom bar's blur was most of that work; the sweep rims (a conic gradient cut to a ring by a mask, one
GPU pass per surface) came next.

Exact line changes are in `CHANGES-since-handoff-12.diff` in the package.

## 1. No glass anywhere

| What | Before | Now |
|---|---|---|
| Bottom bar and Close (`.nav__tabs`, `.nav__exit`) | `--ui-nav-surface` (translucent) + `backdrop-filter: var(--bar-blur)` | `background: linear-gradient(var(--ui-nav-surface) 0 0), var(--hsb-color-bg)`: the same colour laid over the page colour, opaque, no blur. Close's dark sheen sits on top of the same two layers (`shared/nav.js` `closeSheen`) |
| The lens (`.nav__lens`, `.nav__mag`) | refracted the screen behind it (`backdrop-filter: url(#lensBD)`, `filter: url(#lensRow)`, Chromium only) | no SVG filters at all: the `FILTERS` markup and the filter resizing are gone from `shared/nav-lens.js`. Lift, magnified row, rim and fringe unchanged |
| The scrim behind a sheet (`.scrim`) | `--ui-overlay-scrim` + `blur(var(--scrim-blur))` | `--ui-overlay-scrim` only |

`backdrop-filter` no longer appears anywhere in the pages.

## 2. The rim is one colour

- `.rim::before` (yours: `[data-rim-painted]::before` in `styles/base.css`) is now a plain border:
  `border: var(--rim-width, var(--hsb-rim-shared-width)) solid var(--rim)`, no padding, no background, no mask.
- `--rim` is now a colour, not a conic gradient: `shared/rim.js` computes the sweep as before and takes the mean of its
  stops (`meanColour`), cached per size, mode and set. `sweep()` itself is unchanged, so rim tests that hash it keep
  their values.
- The tab bar's and the brand card's own 126° rim (`.nav__exit::before`, `.nav__tabs::before`, `.card--brand::before`)
  are unchanged.

## 3. Looping animations pause while the page scrolls

- On every scroll event `shared/components.js` sets `data-scrolling` on `<html>` and removes it `--scroll-idle` (150 ms,
  new in `tokens.css`, logic timing) after the last one. `components.css`:
  `[data-scrolling] *, ::before, ::after { animation-play-state: paused !important; }`.
- What it touches: the HOT badges (bottom bar, Earn's cup), Home's earn card plus signs, the nav icons' pop, any
  shimmer. At rest nothing changes. Measured on Earn with the software GPU: turning off the cup's HOT float alone took
  about a fifth off the GPU time while scrolling.
- Yours: `core/r3/scroll-pause.ts` (`startScrollPause`, started by `R3Effects`) and the rule in `styles/base.css`.

## 4. In your build

The changes are applied in your code as commits on top of handoff 12 (`hsb-loyalty-handoff-13.zip`):
`core/r3/lens.ts`, `core/r3/Lens.module.css`, `core/r3/rim.ts`, `styles/base.css`,
`components/organisms/BottomNav/BottomNav.module.css` and `BottomNav.tsx`, `components/molecules/BottomSheet/BottomSheet.tsx`,
new `core/r3/scroll-pause.ts` (+ test) and `core/r3/R3Effects.tsx`.

## 5. Checks

1. `getComputedStyle` on every element: `backdrop-filter` is `none` everywhere; no element has a `mask` except the
   bottom bar's and brand card's own rims and the lens.
2. Light and dark, every page: the bottom bar looks as in handoff 12 over a plain page; rims are a thin even ring.
3. Scroll any page: `<html>` carries `data-scrolling` while it moves, and loses it 150 ms after; looping animations
   stand still meanwhile.
4. On an Android phone (chrome://inspect → Performance, or Developer options → Profile GPU rendering): scroll Home,
   Earn, Coins and the store; change tabs; run the tour.
