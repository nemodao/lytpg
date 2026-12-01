// Account tiers (spec §51). API (tradingTask/get): `accounts[].group` is the account's full MT5 group name,
// `accounts[].lifetimeDeposit` its approved deposits in USD (0 when none), `common.tiers[]` = { group, rates } per group
// the programme has rates for, unsorted. Only these four groups are tiers, matched exactly (any case): a group such as
// 1F\Direct\Mini10 is not one and shows no tier and no upgrade row. The order and the deposit thresholds are fixed here
// (confirmed by product, 20 Oct 2026); the rates always come from the API.
export const TIERS = [
  { key: 'micro', group: 'Direct\\Mini400', minDeposit: 0 },
  { key: 'standard', group: 'Direct\\Mini10', minDeposit: 200 },
  { key: 'vip', group: 'Direct\\VIP1', minDeposit: 1000 },
  { key: 'platinum', group: 'Direct\\MIVIP', minDeposit: 5000 },
];
export const sameGroup = (a, b) => String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase();

// An account's place among TIERS (0 = Micro … 3 = Platinum); -1 when it is not eligible or not on one of the four.
export const tierIndex = (item) => (item?.eligible ? TIERS.findIndex((tier) => sameGroup(item.group, tier.group)) : -1);

// The tier the way up points to (spec §76): the highest tier above `at` that the account's lifetime deposit already
// reaches (its group has not been changed yet), else the next one. Null on the top tier. Earn's upgrade row and tier
// sheet and Home's tier card use it. `tiers` defaults to TIERS (Earn passes its copy, which adds the rates).
export const targetTier = (item, at, tiers = TIERS) => {
  const above = tiers.slice(at + 1);
  return above.filter((tier) => item.lifetimeDeposit != null && item.lifetimeDeposit >= tier.minDeposit).pop() ?? above[0] ?? null;
};

// The user's tier for analytics (user property `loyalty_tier`, TRACKING.md): a tier belongs to one trading account,
// so a user with several takes the highest tier among their eligible accounts; 'none' when no eligible account is on
// one of the four tiers.
// The account a Home deal's "Trade N lots more" opens Earn on (spec §89): the eligible account on the highest tier, the
// same one the lots are counted with, never a lower one (its rate would not match the lots). Among several on that
// tier: the app's account, then a funded one, then the first. Null when no eligible account is on one of the four.
export function topAccount(accounts = [], currentId = null) {
  const top = Math.max(-1, ...accounts.map(tierIndex));
  if (top < 0) return null;
  const best = accounts.filter((item) => tierIndex(item) === top);
  return best.find((item) => item.id === currentId) ?? best.find((item) => item.active !== false) ?? best[0];
}

export function highestTier(accounts = []) {
  const at = Math.max(-1, ...accounts.map(tierIndex));
  return at < 0 ? 'none' : TIERS[at].key;
}

// Which trading account the pages show (spec §55). Earn shows it in the account field; Home and Coins show its tier
// next to "Coin Balance". One choice for the whole session: picked on Earn, kept in sessionStorage, so the three pages
// agree; a new session starts again from the default.
// Default: the eligible account on the highest tier; among several on that tier, the account the app trades with
// (`currentId`, API `selectedAccountId`) if it is one of them, else the first in the API's order. No account on a tier:
// the app's account, as before. Accounts never funded (`active` false, spec §87) count only when no funded account is
// on a tier, so the pages do not open on a new, empty account.
const CHOSEN_KEY = 'hsb-loyalty-account-v1';
export function defaultAccountId(accounts = [], currentId = null) {
  const funded = accounts.filter((item) => item.active !== false && tierIndex(item) >= 0);
  const pool = funded.length ? funded : accounts;
  const top = Math.max(-1, ...pool.map(tierIndex));
  if (top < 0) return currentId;
  const best = pool.filter((item) => tierIndex(item) === top);
  return (best.find((item) => item.id === currentId) ?? best[0]).id;
}
// `previewId`: PREVIEW ONLY, a state that shows one account in particular (as if the user had picked it).
export function chosenAccountId(accounts = [], currentId = null, previewId = null) {
  const known = (id) => id != null && accounts.some((item) => item.id === id);
  if (known(previewId)) return previewId;
  let kept = null;
  try { kept = sessionStorage.getItem(CHOSEN_KEY); } catch { /* no storage: the default */ }
  return known(kept) ? kept : defaultAccountId(accounts, currentId);
}
export function rememberAccount(id) {
  try { sessionStorage.setItem(CHOSEN_KEY, id); } catch { /* not kept: the next page uses the default */ }
}
