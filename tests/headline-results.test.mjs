import test from "node:test";
import assert from "node:assert/strict";
import {simulate, quantile, DEFAULT_PARAMS} from "../dashboard/cost-model.mjs";
import {headlineSummary, thresholdCostAtRate, shareBelow, formatPercentage} from "../dashboard/headline-results.mjs";

const results = simulate(5000, 7, {...DEFAULT_PARAMS});

test("current cell share reproduces threshold_cost exactly", () => {
  const same = thresholdCostAtRate(results, results.basis.cell_inclusion_rate);
  for (let i = 0; i < same.length; i++) assert.ok(Math.abs(same[i] - results.threshold_cost[i]) < 1e-9);
});

test("other cell shares match an engine run at that share", () => {
  const at10 = simulate(5000, 7, {...DEFAULT_PARAMS, cell_inclusion_rate: 0.10});
  const mine = thresholdCostAtRate(results, 0.10);
  for (let i = 0; i < mine.length; i += 97) assert.ok(Math.abs(mine[i] - at10.threshold_cost[i]) < 1e-6);
});

test("summary percentiles, thresholds and cell-share rows", () => {
  const s = headlineSummary(results, [5, 10, 25, 50]);
  assert.equal(s.percentiles.length, 3);
  assert.equal(s.percentiles[2].cost, quantile(results.unit_cost, 0.5));
  assert.equal(s.probs[1].prob, shareBelow(results.threshold_cost, 10));
  assert.deepEqual(s.byRate.map(r => r.rate), [0.1, 0.25, 0.5]);
  assert.equal(s.byRate.find(r => r.current).probs[1].prob, s.probs[1].prob);
  // Fewer cells -> cheaper hybrid -> higher chance of falling below each level
  assert.ok(s.byRate[0].probs[1].prob >= s.byRate[2].probs[1].prob);
});

test("percentage formatting", () => {
  assert.equal(formatPercentage(0), "0%");
  assert.equal(formatPercentage(0.04), "under 0.1%");
  assert.equal(formatPercentage(3.456), "3.5%");
  assert.equal(formatPercentage(57.6), "58%");
});
