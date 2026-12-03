# Idea package: Missions (not launched)

**Merged on 3 Dec 2026 into handoff 19** (spec §95, §96, §97), behind the `MISSIONS` switch, off by default;
`clawed_back` removed. This file stays as the record of the idea.

Frozen on 27 Nov 2026 as tag `idea-missions-1` (branch `newbie/page`). The user calls this package **the idea**: it is
approved in design but **not launched**. Work after this point goes into a new package built on the launched line
(handoff 14, `ce64431`). That new package may ship first; this idea is merged in later.

Review copy (mock data, every state): https://claude.ai/artifact/DX819A5G5ajaTMtWvKedR6

## What the idea contains

1. **Missions page** (`pages/newbie.*`, Newbie spec Story 9). Approved as a whole by the user on 27 Nov.
   - Vault banner: what the missions are worth; once all are done, what was unlocked; once ended, that they are over.
     Guests see the running text.
   - One card per task: 3D art, the task's name, and "received" and "use by" lines once done. A neutral reward box
     on the right holds the coins, then the button or the status.
   - A finger on the next task to do (never sign-up).
   - The coin expiry rule and `Terms & Conditions`.
   - Data: `newbieTask/get`, or `guest/newbieTask/get` for guests, through `toNewbie` in `shared/api-adapter.js` and
     `newbieFromApi` in `shared/data-source.js`. Mocks: `mock/newbie.json`, `mock/api/*newbieTask-get.json`.
2. **Earn's tabs:** `Trade to Earn | Missions` is the header of Earn and of Missions while the user has missions.
   - `common.missions` comes from newbieTask/get. A failed call hides the tabs.
   - No first deposit yet (`program.joinRequirement` not `none`, guests too): HOT on Missions, and Earn opens on
     Missions. After the first deposit: HOT on Trade to Earn, and Earn opens on it.
   - The HOT label hides while its tab is open.
3. **One rule for "go to Earn"** (`earnFile` in `shared/components.js`). It serves the bottom bar's Earn, Home's
   `Earn more coins` card and the reward page's `Earn more`. Links aimed at one tab name their page instead.
4. **Home:** a shortcuts island above `Redeem coins for rewards`, with `Trade to Earn` and `Missions` as small cards
   straight on the page.
5. **Earn hero:** the trading terminal art (`assets/images/earn/trade-kv*.webp`) replaces the cup. The HOT badge
   beside the cup is gone.
6. **Terms & Conditions** (spec §88) opens in the app's own webview (intent `terms`) on Earn and Missions. There is no
   sheet. This is how the developer's build already works, so it changes nothing on the app side.

The decisions are recorded in spec §88 and §89. Tracking changes are in `TRACKING.md`:
- `page=missions`;
- `loyalty_card_click` `target=trade|missions`;
- `loyalty_tab_click` `tab=trade|missions`;
- `source=missions` on the KYC, deposit, sign-up and log-in clicks;
- `loyalty_terms_open` on Missions too.

The data contract adds `common.missions` and the `newbie` page (`DATA.md`). New states:
- Home and Earn: `no-missions`;
- Missions: `needs-kyc` and `needs-deposit`.

Art: the task icons and the vault are by the Animation session; the source of the trading terminal is in
`Design Elements/` (not in git).

## Before launch (not done in the idea)

- The backend's Newbie API must be live, on UAT first. Earn and Home make one more call (newbieTask/get) to know
  whether to show Missions.
- The coin labels for Newbie: source `newbie` and ledger type `clawback` in Coins (`pb.source.newbie`). They must be in
  a handoff that the developer has deployed **before** Newbie is turned on.
- Open: a gold version of the vault and task art for Premium (today they stay lime).
- Seen while checking, and older than the idea: Earn's `loading` state logs `Cannot read properties of null
  (reading 'matches')`.

## Merging it later

- Rebase `newbie/page` (or cherry-pick from `idea-missions-1`) onto the main line as it is then. Hand it off as the next
  `HANDOFF-<n>.md` with this file as its source.
- **Spec numbers:** the idea adds §88 and §89. The new package continues numbering from §88 on the main line, so when
  merging, renumber the idea's two sections after the last one there.
- Files both lines are likely to touch, where conflicts would show:
  - `shared/components.js` and `components.css`, `shared/nav.js`, `shared/data-source.js`;
  - `pages/dashboard.*` and `pages/trading-task.*`;
  - `copy/*.json`, `mock/*.json`, `tokens/tokens.json`;
  - the generated `STATES.md` and `DATA.md` (rebuild them; never merge them by hand).
- After merging, run the usual checks:

  ```
  python3 tools/check-copy.py
  python3 tools/build-states.py
  python3 tools/build-data-contract.py
  node mock/api/check.mjs
  node tools/check-tracking.mjs
  sh tools/check-tokens.sh
  ```
