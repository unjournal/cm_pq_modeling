// Headline results shown at the top of the Simple and Advanced pages.
//
// Reporting decision (David Reinstein, 2 December 2026): report the whole cost
// distribution, lead with its lower end and the chance of falling below several
// cost levels, and still show the median. No "optimistic" or "pessimistic"
// labels. Because the hybrid-product cost depends heavily on the share of cells,
// the threshold probabilities are also given at other cell shares.
import {quantile} from "./cost-model.mjs";

export const HEADLINE_PERCENTILES = Object.freeze([0.05, 0.25, 0.5]);
export const INCLUSION_RATES = Object.freeze([0.10, 0.25, 0.50]);

export function shareBelow(values, threshold) {
  let count = 0;
  for (const v of values) if (v < threshold) count++;
  return values.length ? 100 * count / values.length : NaN;
}

// Threshold-basis cost of every draw if the hybrid product had cell share `rate`.
// threshold_cost already includes any forming cost (a cost per kg of product that
// does not depend on the cell share), so only the cell and filler parts change.
export function thresholdCostAtRate(results, rate) {
  const b = results.basis;
  if (b.cost_basis !== "dry") return results.threshold_cost;
  const shift = (dry, r) => dry * b.target_solids_fraction * r + b.filler_cost * (1 - r);
  const r0 = b.cell_inclusion_rate;
  return results.threshold_cost.map((t, i) => t + shift(results.unit_cost_dry[i], rate) - shift(results.unit_cost_dry[i], r0));
}

// thresholds: cost levels on the threshold basis (hybrid product, or wet cells on the wet basis).
export function headlineSummary(results, thresholds, rates = INCLUSION_RATES) {
  const uc = results.unit_cost, tc = results.threshold_cost;
  const dry = results.basis.cost_basis === "dry";
  const current = results.basis.cell_inclusion_rate;
  const rateList = dry
    ? [...new Set([...rates, current].map(r => Math.round(r * 1000) / 1000))].sort((a, b) => a - b)
    : [];
  return {
    n: uc.length,
    percentiles: HEADLINE_PERCENTILES.map(q => ({q, cost: quantile(uc, q), threshold_cost: quantile(tc, q)})),
    p95: {cost: quantile(uc, 0.95), threshold_cost: quantile(tc, 0.95)},
    probs: thresholds.map(t => ({threshold: t, prob: shareBelow(tc, t)})),
    byRate: rateList.map(rate => {
      const costs = Math.abs(rate - current) < 1e-9 ? tc : thresholdCostAtRate(results, rate);
      return {rate, current: Math.abs(rate - current) < 1e-9, probs: thresholds.map(t => ({threshold: t, prob: shareBelow(costs, t)}))};
    })
  };
}

export function formatPercentage(p) {
  if (p === 0) return "0%";
  if (p < 0.1) return "under 0.1%";
  return p < 10 ? `${p.toFixed(1)}%` : `${Math.round(p)}%`;
}
