// The "Key numbers" table in dashboard/guide.qmd is typed in as plain HTML so that it shows
// without scripts. This test recomputes each figure from the engine's defaults.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {simulate, quantile, DEFAULT_PARAMS} from "../dashboard/cost-model.mjs";
import {thresholdCostAtRate, shareBelow} from "../dashboard/headline-results.mjs";
import {CHICKEN_WHOLESALE} from "../dashboard/model-controls.mjs";

const page = readFileSync(new URL("../dashboard/guide.qmd", import.meta.url), "utf8");
const table = page.match(/<table class="key-numbers">[\s\S]*?<\/table>/)[0];
const text = s => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const rows = [...table.matchAll(/<tr[^>]*><th scope="row">([\s\S]*?)<\/th>([\s\S]*?)<\/tr>/g)]
  .map(m => [text(m[1]), ...[...m[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(c => text(c[1]))]);
const N = 1_000_000;
const results = simulate(N, 42, {...DEFAULT_PARAMS});
const costs = [0.25, 0.10].map(rate => thresholdCostAtRate(results, rate));
const pct = p => p === 0 ? `none of ${N.toLocaleString("en-US")}` : p < 0.01 ? "under 0.01%" : p < 0.1 ? "under 0.1%" : `${Math.round(p)}%`;
const usd = v => `$${Math.round(v)}`;

test("guide key numbers match the engine defaults", () => {
  assert.equal(DEFAULT_PARAMS.cell_inclusion_rate, 0.25);
  assert.equal(CHICKEN_WHOLESALE.central, 3.5);
  const share = level => costs.map(c => pct(shareBelow(c, level)));
  assert.deepEqual(rows.map(r => r.slice(1)), [
    share(25), share(10), share(5), share(3.5),
    costs.map(c => usd(quantile(c, 0.5))),
    costs.map(c => `${usd(quantile(c, 0.1))}–${usd(quantile(c, 0.9))}`)
  ]);
});

test("figures in the guide's text match the results file it cites", () => {
  const file = page.match(/fd = FileAttachment\("([^"]+)"\)/)[1];
  const fd = JSON.parse(readFileSync(new URL(`../dashboard/${file}`, import.meta.url)));
  assert.ok(Math.abs(quantile(results.unit_cost_dry, 0.5) / fd.total.p50 - 1) < 1e-6);
  const perCellMeat = fd.total.p50 * DEFAULT_PARAMS.target_solids_fraction;
  assert.ok(page.includes(`the median is \\${usd(perCellMeat)} per kilogram`));
  assert.ok(page.includes(`would still be \\${usd(fd.floor.p50)} per kilogram of dry cells, down from \\${usd(fd.total.p50)}`));
  assert.ok(page.includes(`would take about \\${usd(fd.price_lines[1].dry)}.`));
  const spread = Object.entries(fd.spread_removed_when_held_at_median).sort((a, b) => b[1] - a[1]);
  assert.equal(spread[0][0], "litres");
});
