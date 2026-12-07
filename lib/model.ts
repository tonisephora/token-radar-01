// The token radar's model, "radar-2": one sealed snapshot of the protocol universe
// in, one ranked board out.
//
// The board ranks every pre-token protocol plausibly waiting on a launch of
// its own: the whole watchlist (the floor, never the ceiling) plus every
// rankable pre-token protocol below the floor, the early ones the radar exists
// to find. Wrapped, staked and bridged products of tokens that already trade,
// and exchange-named products, are set aside by the same rule the snapshot's
// watchlist uses (see isRankable): without it the board's top would be WBTC,
// Binance staked ETH and the big bridges, which are not launches to come.
// A protocol is pre-token when its record carries no token (no market cap, no
// CoinGecko id, no symbol). Live-token protocols are kept apart and shown as
// the market's own values, never mixed into the ranked board.
//
// Implied value follows only from the snapshot's own figures, and the multiple
// is the model's whole point: a token is worth what tokens in its own sector
// already trade at per dollar of TVL. For each category the model takes the
// MEDIAN mcap/TVL of the live-token protocols in that category, straight from
// the snapshot, and values a pre-token protocol's TVL at that multiple. No
// protocol name is ever special-cased: the same function scores every row.
//
//   peerMultiple = median(mcap_usd / tvl_usd) over live-token peers in the
//                  protocol's category (>= 3 peers), else the global median
//                  over all live-token protocols; clamped to [0.05, 3.00]
//   growth       = clamp(change_7d ?? 0, -50, 100) per cent
//   growthMult   = 1 + (growth / 100) * 0.40
//   maturity     = 0.75 + 0.25 * min(age_days ?? 365, 730) / 730
//   chainMult    = 1 + 0.03 * min(max(chains - 1, 0), 5)
//   implied      = max(1, round(tvl_usd * peerMultiple * growthMult
//                      * maturityMult * chainMult))
//
// Why these shapes: the peer multiple is the market's own verdict on the
// sector, so it carries the valuation; growth tilts toward protocols whose TVL
// is still compounding; maturity is a mild stabiliser (older protocols have
// proven they survive, so less launch-risk discount, but the range is narrow
// on purpose — age alone should never dominate); chain diversity is a small
// bonus for wider future distribution. Every factor, its input and its value
// is written into the row, so the dashboard can show the working.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them and the sandbox may vary them. */
export interface ModelConstants {
  peer_min: number;
  multiple_floor: number;
  multiple_cap: number;
  global_fallback: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  chain_step: number;
  chain_max_steps: number;
}

export const MODEL: ModelConstants = {
  peer_min: 3,
  multiple_floor: 0.05,
  multiple_cap: 3.0,
  global_fallback: 0.25,
  growth_weight: 0.4,
  growth_floor: -50,
  growth_cap: 100,
  maturity_floor: 0.75,
  maturity_range: 0.25,
  maturity_days: 730,
  unknown_age_days: 365,
  chain_step: 0.03,
  chain_max_steps: 5,
};

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-2';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: {
    category_multiple: number;
    category_peers: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    chain_multiplier: number;
    age_days: number | null;
    risk_flags: string[];
    confidence: 'high' | 'medium' | 'low';
  };
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's own value. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** One category's peer set: how many live-token protocols priced it, the multiple the model uses, and whether that multiple is the global fallback. */
export interface PeerRow {
  category: string;
  peers: number;
  median_multiple: number;
  fallback: boolean;
}

/** The dashboard's compact view of one board row; it carries everything the page needs to recompute it. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  category_multiple: number;
  category_peers: number;
  growth_pct: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  chain_multiplier: number;
  risk_flags: string[];
  confidence: 'high' | 'medium' | 'low';
  on_watchlist: boolean;
  farm_steps: string[];
}

/** Everything the dashboard renders, from the snapshot. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  global_multiple: number;
  rows: RadarRow[];
  live: LiveRow[];
  peers: PeerRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** The middle of a sorted list, or the mean of its two middles; null when empty. */
function median(sorted: number[]): number | null {
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid]!;
  return (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Whether a protocol is one the board may rank: pre-token, and plausibly still
 *  waiting on a launch of its own. The rule is the snapshot's own watchlist
 *  rule, applied to every early row: not an exchange, not a versioned pool, not
 *  a category that is itself a wrapped, staked or bridged product of a token
 *  that already trades (any bridge category included), no whole word wrapped,
 *  staked or staking in the name, and no exchange's name at the start. The
 *  watchlist rows are added to the board unconditionally and pass this rule
 *  by construction; the rule only ever trims the early rows. Without it the
 *  board's top would be WBTC, Binance staked ETH and the big bridges — wrapped
 *  and staked products of tokens that already trade, not launches to come. */
export function isRankable(p: SnapshotProtocol): boolean {
  if (!isPreToken(p) || p.category === 'CEX' || VERSIONED.test(p.name)) return false;
  if (EARLY_EXCLUDED_CATEGORIES.has(p.category ?? '')) return false;
  if ((p.category ?? '').toLowerCase().includes('bridge')) return false;
  if (WRAPPED_WORD.test(p.name)) return false;
  for (const exchange of EXCHANGE_PREFIXES) if (p.name.startsWith(exchange)) return false;
  return true;
}

/** Categories the watchlist rule keeps out, as a set. */
const EARLY_EXCLUDED_CATEGORIES = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

/** A whole word wrapped, staked or staking, in any case. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;

/** An exchange's name at the start of a protocol's name. */
const EXCHANGE_PREFIXES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** The peer multiples of the snapshot: one median per category, plus the global one. */
export interface PeerSet {
  byCategory: Map<string, { peers: number; multiple: number }>;
  global: number;
}

/** Build the peer set from the live-token protocols, and only from them. */
export function buildPeerSet(snapshot: Snapshot, model: ModelConstants = MODEL): PeerSet {
  const live = snapshot.protocols.filter(
    (p) => !isPreToken(p) && p.tvl_usd > 0 && typeof p.mcap_usd === 'number' && p.mcap_usd > 0,
  );
  const byCat = new Map<string, number[]>();
  for (const p of live) {
    const key = p.category ?? '(no category)';
    const list = byCat.get(key);
    if (list) list.push(p.mcap_usd! / p.tvl_usd);
    else byCat.set(key, [p.mcap_usd! / p.tvl_usd]);
  }
  const globalRaw = median(live.map((p) => p.mcap_usd! / p.tvl_usd).sort((a, b) => a - b));
  const global = clampMultiple(globalRaw ?? model.global_fallback, model);
  const byCategory = new Map<string, { peers: number; multiple: number }>();
  for (const [cat, ratios] of [...byCat.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const sorted = ratios.sort((a, b) => a - b);
    const med = median(sorted);
    byCategory.set(cat, {
      peers: sorted.length,
      multiple: med === null ? global : clampMultiple(med, model),
    });
  }
  return { byCategory, global };
}

/** A multiple inside the model's floor and cap. */
function clampMultiple(m: number, model: ModelConstants): number {
  return Math.min(model.multiple_cap, Math.max(model.multiple_floor, m));
}

/** A protocol's peer multiple and peer count, falling back to the global median when its category is thin. */
function peerFor(p: SnapshotProtocol, peers: PeerSet, model: ModelConstants): { multiple: number; count: number; thin: boolean } {
  const key = p.category ?? '(no category)';
  const entry = peers.byCategory.get(key);
  if (entry && entry.peers >= model.peer_min) return { multiple: entry.multiple, count: entry.peers, thin: false };
  return { multiple: peers.global, count: entry ? entry.peers : 0, thin: true };
}

/** The four multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  peers: PeerSet,
  model: ModelConstants = MODEL,
): {
  implied: number;
  categoryMultiple: number;
  categoryPeers: number;
  thinPeers: boolean;
  growthPct: number;
  growthMult: number;
  maturityMult: number;
  chainMult: number;
  age: number | null;
  riskFlags: string[];
  confidence: 'high' | 'medium' | 'low';
} {
  const age = ageDays(asOf, protocol.listed_at);
  const peer = peerFor(protocol, peers, model);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult =
    model.maturity_floor +
    (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const extraChains = Math.min(Math.max(protocol.chains.length - 1, 0), model.chain_max_steps);
  const chainMult = 1 + model.chain_step * extraChains;
  const implied = Math.max(
    1,
    Math.round(protocol.tvl_usd * peer.multiple * growthMult * maturityMult * chainMult),
  );
  const riskFlags: string[] = [];
  if (protocol.change_7d === null) riskFlags.push('no 7d data');
  else if (protocol.change_7d < -10) riskFlags.push('declining TVL');
  if (protocol.chains.length <= 1) riskFlags.push('single chain');
  if (age !== null && age < 90) riskFlags.push('very new');
  if (peer.thin) riskFlags.push('thin peer set');
  if (peer.multiple > 2) riskFlags.push('rich peers');
  const confidence: 'high' | 'medium' | 'low' =
    riskFlags.length === 0 ? 'high' : riskFlags.length === 1 ? 'medium' : 'low';
  return {
    implied,
    categoryMultiple: peer.multiple,
    categoryPeers: peer.count,
    thinPeers: peer.thin,
    growthPct,
    growthMult,
    maturityMult,
    chainMult,
    age,
    riskFlags,
    confidence,
  };
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const peers = buildPeerSet(snapshot, model);
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug, even one the snapshot no longer carries
  // (it cannot, but the board's coverage is the gate's row and is never gambled on
  // a missing record).
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every rankable pre-token protocol below the watchlist floor.
  // Never a replacement for a watchlist row: a chosen protocol stays chosen.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }
  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, peers, model);
    return { p, v };
  });
  scored.sort(
    (a, b) => b.v.implied - a.v.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0),
  );
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token' as const,
    age_days: s.v.age,
    implied_value_usd: s.v.implied,
    model: {
      category_multiple: round4(s.v.categoryMultiple),
      category_peers: s.v.categoryPeers,
      growth_pct: s.v.growthPct,
      growth_multiplier: round4(s.v.growthMult),
      maturity_multiplier: round4(s.v.maturityMult),
      chain_multiplier: round4(s.v.chainMult),
      age_days: s.v.age,
      risk_flags: s.v.riskFlags,
      confidence: s.v.confidence,
    },
    farm_steps: farmSteps(s.p, s.v.age),
  }));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 1_000_000_000) return 200;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 60;
  if (age < 90) return 90;
  if (age < 365) return 60;
  return 30;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** The category's one action, in words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral'))
    return `Lend $${capital} of USDC into ${name}'s lending markets on ${chain} and leave the deposit earning.`;
  if (c.includes('dex') || c.includes('amm') || c.includes('swap'))
    return `Add $${capital} of liquidity to ${name}'s busiest pool on ${chain} and keep the position open.`;
  if (c.includes('yield') || c.includes('leveraged farm'))
    return `Deposit $${capital} into ${name}'s highest-TVL vault on ${chain} and let it compound.`;
  if (c.includes('bridge'))
    return `Bridge $${capital} of USDC into ${chain} through ${name}, then use the bridged funds inside its app.`;
  if (c.includes('staking') || c.includes('restak'))
    return `Stake $${capital} of the chain's native asset through ${name} and hold the receipt token.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('option'))
    return `Deposit $${capital} of USDC as collateral on ${name} and open one small hedged position.`;
  if (c.includes('prediction'))
    return `Fund your account with $${capital} and take one small position on a ${name} market.`;
  if (c.includes('rwa'))
    return `Mint $${capital} of ${name}'s yield-bearing asset on ${chain} and hold it.`;
  if (c.includes('stable'))
    return `Mint or hold $${capital} of the stable asset issued through ${name} on ${chain}.`;
  if (c.includes('insurance'))
    return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('vault'))
    return `Deposit $${capital} into a ${name} vault on ${chain} and hold the shares.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/**
 * A protocol's farm plan: seven steps, each an action with its cost and time.
 * The plan is derived from the protocol's own record (category, chains, TVL,
 * age), never from a hand-written list of names.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): string[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const steps: { text: string; cost: string; time: string }[] = [
    {
      text: `Open a fresh wallet that holds only the funds you plan to farm, and write its seed phrase on paper and store it offline.`,
      cost: 'no capital, under $1 of gas',
      time: '10 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${capital} of capital and about $5 of gas`,
      time: '15 minutes to set up',
    },
    {
      text:
        p.chains.length > 1
          ? `Repeat the deposit on ${p.chains[1]} so the wallet is active on two of the protocol's chains.`
          : `Use a second feature inside ${p.name} — a swap, a borrow or a vote — so the wallet's history is not a single deposit.`,
      cost: 'about $3 of gas',
      time: '10 minutes',
    },
    {
      text: `Do one qualifying action each week — a deposit, a swap, a borrow or a vote — so the wallet stays active.`,
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days, so the activity spans more than one of the protocol's snapshots.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before claiming anything, open the protocol's own points or rewards page from its official site and claim only from the link it publishes.`,
      cost: 'nothing to check; never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Record the wallet, the dates and every transaction hash in a farm log, so you can repeat the position or unwind it cleanly.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
  return steps.map((s) => {
    let line = `${s.text} (Cost: ${s.cost}; time: ${s.time}.)`;
    if (line.length > 600) line = `${line.slice(0, 596)}...`;
    if (line.length < 20) line = `${line} Keep the position open and check the protocol's own page.`;
    return line;
  });
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** The peer table the model is built from: the multiple each category's rows actually use — the category median where it has at least three live peers, else the global median, flagged as a fallback. */
export function peerRows(snapshot: Snapshot, model: ModelConstants = MODEL): PeerRow[] {
  const peers = buildPeerSet(snapshot, model);
  return [...peers.byCategory.entries()]
    .filter(([, e]) => e.peers >= 1)
    .map(([category, e]) => ({
      category,
      peers: e.peers,
      median_multiple: round4(e.peers >= model.peer_min ? e.multiple : peers.global),
      fallback: e.peers < model.peer_min,
    }))
    .sort((a, b) => b.peers - a.peers || (a.category < b.category ? -1 : 1));
}

/** A board row's compact form for data.js. */
export function radarRow(row: BoardRow, onWatchlist: boolean): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    category_multiple: row.model.category_multiple,
    category_peers: row.model.category_peers,
    growth_pct: row.model.growth_pct,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    chain_multiplier: row.model.chain_multiplier,
    risk_flags: row.model.risk_flags,
    confidence: row.model.confidence,
    on_watchlist: onWatchlist,
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const peers = buildPeerSet(snapshot, model);
  const live = liveRows(snapshot);
  const watchlist = new Set(snapshot.watchlist);
  const early = board.filter((r) => !watchlist.has(r.slug)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    global_multiple: round4(peers.global),
    rows: board.map((r) => radarRow(r, watchlist.has(r.slug))),
    live,
    peers: peerRows(snapshot, model),
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of))
    throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0)
    throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string'))
    throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v))
      throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (
      typeof p.slug !== 'string' ||
      typeof p.name !== 'string' ||
      typeof p.tvl_usd !== 'number' ||
      !Number.isFinite(p.tvl_usd)
    ) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0)
    return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++)
    if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++)
    if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd)
      return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps)
      if (s.trim().length < 20 || s.trim().length > 600)
        return `${r.slug} has a farm step of ${s.trim().length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0)
      return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
