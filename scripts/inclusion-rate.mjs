// Cell inclusion rate and the chance that a hybrid product reaches the wholesale price of chicken.
//
// The engine reports cost per kg of dry cell mass. A kg of hybrid product holds r kg of cultivated cells,
// counted at the water content of chicken meat (target_solids_fraction, 0.275 kg dry per kg), and
// (1 − r) kg of plant-based ingredients ("filler") at filler_cost per kg:
//
//   hybrid cost per kg = dry cost × 0.275 × r + filler cost × (1 − r)   [+ forming per kg, if switched on]
//
// What this does:
//   1. Runs the engine once per listed inclusion rate with the same seed, so every rate prices the same
//      simulated worlds, and reads the engine's own hybrid cost (threshold_cost). It stops if the dry cost
//      changes with the rate or if the engine's hybrid cost differs from the formula above.
//   2. For each rate reports the share of worlds whose hybrid ingredient cost is at or below US wholesale
//      boneless chicken (central $3.50 per kg, range $2.60 to $4.60, 2026 dollars), the dry-cell cost that
//      parity requires, the median hybrid cost, and the main page's $5 and $10 threshold shares.
//   3. Gives a finer curve of the parity share against the rate (formula, checked against the engine at the
//      listed rates) and the inclusion rate at which 10%, 50% and 90% of worlds reach parity.
//   4. Repeats the parity shares with the filler at $2 and $4 per kg, and with the engine's optional
//      forming cost switched on (drawn by the engine; checked to be the same at every rate).
//
// Default engine settings throughout (dry basis, forming off). The inclusion rate is a product-design
// convention, not an engine input to the cell-mass cost: it changes no dry-cost draw.
//
// Usage: node scripts/inclusion-rate.mjs [n=300000] [seed=42] > dashboard/inclusion-rate-2026-12-02.json
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {simulate, MODEL_VERSION, DEFAULT_PARAMS} from '../dashboard/cost-model.mjs';
import {CHICKEN_WHOLESALE, hybridCost, hybridToDry} from '../dashboard/model-controls.mjs';

const n = +(process.argv[2] ?? 300000), seed = +(process.argv[3] ?? 42);
const S = DEFAULT_PARAMS.target_solids_fraction, F = DEFAULT_PARAMS.filler_cost;
const C = CHICKEN_WHOLESALE;
const basis = r => ({cell_inclusion_rate: r, target_solids_fraction: S, filler_cost: F});

const sortedOf = a => Float64Array.from(a).sort();
const qs = (s, p) => { const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] * (1 - (i - lo)) + s[hi] * (i - lo); };
const shareAtOrBelow = (a, t) => { let c = 0; for (const v of a) if (v <= t) c++; return c / a.length; };
const shareBelow = (a, t) => { let c = 0; for (const v of a) if (v < t) c++; return c / a.length; };

// --- 1. Engine runs, one per listed rate, with checks.
const RATES = [0.01, 0.03, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50, 0.75, 1.00];
const base = simulate(n, seed, {});
const dry = base.unit_cost_dry;
if (base.basis.cost_basis !== 'dry') throw new Error('Expected the default dry basis.');
let maxDryDiff = 0, maxHybridDiff = 0;
const perRate = new Map();
for (const r of RATES) {
  const run = Math.abs(r - DEFAULT_PARAMS.cell_inclusion_rate) < 1e-12 ? base : simulate(n, seed, {cell_inclusion_rate: r});
  for (let i = 0; i < n; i++) {
    maxDryDiff = Math.max(maxDryDiff, Math.abs(run.unit_cost_dry[i] - dry[i]) / dry[i]);
    maxHybridDiff = Math.max(maxHybridDiff, Math.abs(run.threshold_cost[i] - hybridCost(dry[i], basis(r))));
  }
  perRate.set(r, run.threshold_cost);
}
if (maxDryDiff > 1e-12) throw new Error(`Dry cost changed with the inclusion rate (max relative difference ${maxDryDiff}).`);
if (maxHybridDiff > 1e-9) throw new Error(`Engine hybrid cost differs from the formula (max ${maxHybridDiff} dollars).`);

// Forming (optional engine switch, off by default): cost per kg of product, drawn once per world.
const formingRuns = [0.25, 0.05].map(r => simulate(n, seed, {cell_inclusion_rate: r, include_downstream: true}));
const forming = formingRuns[0].forming_per_kg_product;
let maxFormingDiff = 0;
for (let i = 0; i < n; i++) {
  maxFormingDiff = Math.max(maxFormingDiff, Math.abs(formingRuns[1].forming_per_kg_product[i] - forming[i]));
  const expect = hybridCost(dry[i], basis(0.25)) + forming[i];
  maxFormingDiff = Math.max(maxFormingDiff, Math.abs(formingRuns[0].threshold_cost[i] - expect));
  maxFormingDiff = Math.max(maxFormingDiff, Math.abs(formingRuns[0].unit_cost_dry[i] - dry[i]));
}
if (maxFormingDiff > 1e-9) throw new Error(`Forming draws differ between rates or do not add as expected (max ${maxFormingDiff}).`);

// --- 2. Per-rate summary (engine's own hybrid cost).
const drySorted = sortedOf(dry);
const rates = RATES.map(r => {
  const h = perRate.get(r), hs = sortedOf(h), b = basis(r);
  const dryMedian = qs(drySorted, 0.5);
  return {
    rate: r,
    dry_needed: {central: hybridToDry(C.central, b), low: hybridToDry(C.low, b), high: hybridToDry(C.high, b)},
    share_at_parity: {central: shareAtOrBelow(h, C.central), low: shareAtOrBelow(h, C.low), high: shareAtOrBelow(h, C.high)},
    hybrid: {p10: qs(hs, 0.1), p50: qs(hs, 0.5), p90: qs(hs, 0.9)},
    share_under: {5: shareBelow(h, 5), 10: shareBelow(h, 10)},
    // In the median world, how a kg of product's cost splits between cells and filler.
    median_world: {cells: dryMedian * S * r, filler: F * (1 - r)}
  };
});

// --- 3. Fine curve (formula) and the rates at which a given share of worlds reaches parity.
// Parity at rate r  ⇔  dry ≤ D*(r) = (P − F(1 − r)) / (S r). D* falls as r rises, so the share at parity
// falls with r. The rate at which a share q of worlds reaches parity solves D*(r) = q-quantile of dry:
// r = (P − F) / (S·D − F) when S·D > F.
const rateFor = (P, D, f = F) => (S * D > f && P > f) ? (P - f) / (S * D - f) : null;
const grid = [];
for (let k = 0; k <= 90; k++) grid.push(+(0.002 * Math.pow(500, k / 90)).toPrecision(4));
for (const r of RATES) if (!grid.includes(r)) grid.push(r);
grid.sort((a, b) => a - b);
const parityShare = (r, P, f = F, extra = null) => {
  const t = P - f * (1 - r);
  let c = 0;
  for (let i = 0; i < n; i++) if (dry[i] * S * r + (extra ? extra[i] : 0) <= t) c++;
  return c / n;
};
const curve = grid.map(r => ({rate: r, central: parityShare(r, C.central), low: parityShare(r, C.low), high: parityShare(r, C.high)}));
// Check the formula curve against the engine at the listed rates.
let maxCurveDiff = 0;
for (const row of rates) maxCurveDiff = Math.max(maxCurveDiff, Math.abs(curve.find(c => c.rate === row.rate).central - row.share_at_parity.central));
if (maxCurveDiff > 1e-12) throw new Error(`Formula curve differs from the engine (max ${maxCurveDiff}).`);
const rate_for_share = Object.fromEntries([0.1, 0.5, 0.9].map(q =>
  [q, {central: rateFor(C.central, qs(drySorted, q)), low: rateFor(C.low, qs(drySorted, q)), high: rateFor(C.high, qs(drySorted, q))}]));

// --- 4. Sensitivity: filler cost and forming.
const KEY = [0.01, 0.03, 0.05, 0.10, 0.25, 0.50];
const sensitivity = KEY.map(r => ({
  rate: r,
  filler_2: parityShare(r, C.central, 2),
  filler_3: parityShare(r, C.central, 3),
  filler_4: parityShare(r, C.central, 4),
  forming_filler_3: parityShare(r, C.central, 3, forming),
  forming_filler_2: parityShare(r, C.central, 2, forming)
}));
const fs = sortedOf(forming);

console.log(JSON.stringify({
  generated: new Date().toISOString().slice(0, 10), engine: MODEL_VERSION,
  engine_sha256: createHash('sha256').update(readFileSync(new URL('../dashboard/cost-model.mjs', import.meta.url))).digest('hex'),
  n, seed,
  formula: 'hybrid cost per kg = dry cost × target_solids_fraction × inclusion rate + filler cost × (1 − inclusion rate) [+ forming per kg, if on]',
  basis: {target_solids_fraction: S, filler_cost: F, default_inclusion_rate: DEFAULT_PARAMS.cell_inclusion_rate, cost_basis: base.basis.cost_basis},
  chicken: {central: C.central, low: C.low, high: C.high, label: C.label, source: C.source},
  dry: {p10: qs(drySorted, 0.1), p50: qs(drySorted, 0.5), p90: qs(drySorted, 0.9), min: drySorted[0]},
  checks: {dry_max_relative_difference_across_rates: maxDryDiff, engine_vs_formula_max_abs_difference: maxHybridDiff,
    forming_max_abs_difference: maxFormingDiff, curve_vs_engine_max_difference: maxCurveDiff},
  rates, rate_for_share_at_parity: rate_for_share, curve,
  forming: {p10: qs(fs, 0.1), p50: qs(fs, 0.5), p90: qs(fs, 0.9), note: 'engine switch include_downstream; cost per kg of product, off by default'},
  sensitivity,
  note: 'Parity = hybrid ingredient cost at or below US wholesale boneless chicken. Ingredient cost only: forming, packaging and margins are excluded unless stated. Same simulated worlds at every rate.'
}, null, 1));
