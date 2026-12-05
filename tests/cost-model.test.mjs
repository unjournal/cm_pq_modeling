import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as model from '../dashboard/cost-model.mjs';
const {simulate, DEFAULT_PARAMS, crf, conditionalSwing, sampleBetaMeanStdev, mulberry32} = model;
const components = ['media', 'recf', 'supp_protein', 'other_var', 'capex', 'fixed', 'cdmo_toll', 'downstream', 'harvest'];
const n = 2000;

test('finite costs and exact component accounting across production modes', () => {
  for (const options of [{}, {bundled_media: true}, {cdmo_mode: true}, {include_downstream: true}, {include_harvest_dewater: true},
    {include_capex: false, include_fixed_opex: false}, {override_mode_constraints: true},
    {ep_media_p10: 1, ep_media_p90: 10, ep_gf_p10: 1, ep_gf_p90: 20},
    {mode_selection: 'least_cost'}, {mode_selection: 'least_cost', mode_choice_noise: 0.5, cdmo_mode: true}]) {
    const r = simulate(n, 42, options);
    r.unit_cost.forEach((cost, i) => {
      assert.ok(Number.isFinite(cost) && cost >= 0);
      assert.ok(Math.abs(cost - components.reduce((s, k) => s + r['cost_' + k][i], 0)) < 1e-8);
    });
  }
});

test('turning off CAPEX changes only CAPEX, including with downstream enabled', () => {
  const a = simulate(n, 42, {include_downstream: true});
  const b = simulate(n, 42, {include_downstream: true, include_capex: false});
  for (const k of components.filter(k => k !== 'capex')) assert.deepEqual(a['cost_' + k], b['cost_' + k]);
  a.unit_cost.forEach((v, i) => assert.ok(Math.abs(v - b.unit_cost[i] - a.cost_capex[i]) < 1e-8));
});

test('harvest placeholder is off by default and adds only its own cost when on', () => {
  const a = simulate(n, 42, {});
  const b = simulate(n, 42, {include_harvest_dewater: true});
  assert.ok(a.cost_harvest.every(v => v === 0));
  for (const k of components.filter(k => k !== 'harvest')) assert.deepEqual(a['cost_' + k], b['cost_' + k]);
  b.unit_cost.forEach((v, i) => assert.ok(Math.abs(v - a.unit_cost[i] - b.cost_harvest[i]) < 1e-8));
  const med = model.quantile(b.cost_harvest, 0.5);
  assert.ok(med > DEFAULT_PARAMS.harvest_dewater_p5 && med < DEFAULT_PARAMS.harvest_dewater_p95);
  assert.throws(() => simulate(10, 1, {include_harvest_dewater: true, harvest_dewater_p5: 3, harvest_dewater_p95: 1}), RangeError);
});

const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));

test('dry basis is the default and the wet switch is an exact rescaling', () => {
  const dry = simulate(n, 42, {});
  const wet = simulate(n, 42, {cost_basis: 'wet'});
  assert.equal(dry.basis.cost_basis, 'dry');
  dry.unit_cost.forEach((v, i) => {
    // At 20% solids, a dry kg costs five wet kg; every component scales the same way.
    assert.ok(close(v * 0.2, wet.unit_cost[i]));
    for (const k of components) assert.ok(close(dry['cost_' + k][i] * 0.2, wet['cost_' + k][i]));
    assert.ok(close(dry.L_per_kg_samples[i] * 0.2, wet.L_per_kg_samples[i]));
    assert.ok(close(dry.unit_cost_meat_equiv[i], v * 0.275));
    assert.ok(close(dry.unit_cost_protein[i], v / 0.65));
    // Thresholds use a hybrid product: 25% cells at meat moisture, 75% filler at $3/kg.
    assert.ok(close(dry.unit_cost_hybrid[i], v * 0.275 * 0.25 + 3 * 0.75));
    assert.ok(close(dry.threshold_cost[i], dry.unit_cost_hybrid[i]));
    assert.ok(close(wet.threshold_cost[i], wet.unit_cost[i]));
  });
  // Densities are reported in g dry/L whatever the cost basis; the defaults span 1–40.
  assert.deepEqual(dry.density_samples, wet.density_samples);
  assert.ok(model.quantile(dry.density_samples, 0.01) > 0.5 && model.quantile(dry.density_samples, 0.99) < 60);
  for (const bad of [{solids_fraction: 0}, {target_solids_fraction: 1.2}, {protein_fraction_of_solids: NaN}, {cell_inclusion_rate: 0}, {filler_cost: -1}, {cost_basis: 'cells'}])
    assert.throws(() => simulate(10, 1, bad), RangeError);
  // Least-cost selection picks the same modes on either basis and carries the converted arrays.
  const lcDry = simulate(n, 42, {mode_selection: 'least_cost'});
  const lcWet = simulate(n, 42, {mode_selection: 'least_cost', cost_basis: 'wet'});
  assert.equal(lcDry.pct_perfusion, lcWet.pct_perfusion);
  lcDry.unit_cost.forEach((v, i) => assert.ok(close(lcDry.unit_cost_meat_equiv[i], v * 0.275)));
});

test('dry-basis inputs convert at the solids fraction', () => {
  // A density prior in g dry/L: the same dry cells mean the same medium per dry kg,
  // whatever water content the wet-basis bookkeeping assumes.
  const prior = {ep_density_p10: 10, ep_density_p90: 30, include_capex: false, include_fixed_opex: false};
  const a = simulate(n, 42, prior);
  const b = simulate(n, 42, {...prior, solids_fraction: 0.25});
  assert.deepEqual(a.density_samples.map(v => +v.toFixed(9)), b.density_samples.map(v => +v.toFixed(9)));
  a.cost_media.forEach((v, i) => assert.ok(close(v, b.cost_media[i])));
  // Dollar priors are per kg dry: the reported media cost equals the prior's draws.
  const p = simulate(n, 42, {ep_media_p10: 20, ep_media_p90: 80});
  assert.ok(Math.abs(model.quantile(p.cost_media, 0.5) - 40) < 2);
  const toll = simulate(n, 42, {cdmo_mode: true});
  const tm = model.quantile(toll.cost_cdmo_toll, 0.5);
  assert.ok(tm > DEFAULT_PARAMS.cdmo_toll_p5 && tm < DEFAULT_PARAMS.cdmo_toll_p95);
});

test('yield media rule derives L/kg from nutrient yield and is invariant to density', () => {
  const r = simulate(n, 42, {media_use_model: 'yield'});
  // Per kg dry cell mass, litres = 1000 / (g dry cells per litre of medium).
  r.L_per_kg_samples.forEach((l, i) => assert.ok(close(l, 1000 / r.nutrient_yield_samples[i])));
  assert.ok(Math.abs(model.quantile(r.nutrient_yield_samples, 0.5) - Math.sqrt(3 * 30)) < 1);
  // Changing density moves capital but not medium, unlike the density rule.
  const dense = simulate(n, 42, {media_use_model: 'yield', ep_density_p10: 30, ep_density_p90: 40});
  assert.deepEqual(dense.cost_media, r.cost_media);
  assert.notDeepEqual(dense.cost_capex, r.cost_capex);
  // Only the medium volume changes relative to the default rule; other components are paired.
  const base = simulate(n, 42, {});
  for (const k of ['supp_protein', 'capex', 'fixed']) assert.deepEqual(base['cost_' + k], r['cost_' + k]);
  // Other variable costs include cell-retention filters, which are charged per litre of medium.
  base.cost_other_var.forEach((v, i) => assert.ok(close(v - base.cost_retention[i], r.cost_other_var[i] - r.cost_retention[i])));
  assert.equal(simulate(n, 42, {nutrient_floor: false}).nutrient_yield_samples, null);
  // Medium per dry kg ignores the water content; per wet kg it scales with solids.
  const wetter = simulate(n, 42, {media_use_model: 'yield', solids_fraction: 0.1});
  wetter.L_per_kg_samples.forEach((l, i) => assert.ok(close(l, r.L_per_kg_samples[i])));
  const wetBasis = simulate(n, 42, {media_use_model: 'yield', solids_fraction: 0.1, cost_basis: 'wet'});
  wetBasis.L_per_kg_samples.forEach((l, i) => assert.ok(close(l * 10, r.L_per_kg_samples[i])));
  assert.throws(() => simulate(10, 1, {media_use_model: 'yield', nutrient_yield_p5: 0}), RangeError);
  assert.throws(() => simulate(10, 1, {media_use_model: 'volume'}), RangeError);
});

test('CDMO comparison preserves all shared costs draw for draw', () => {
  const a = simulate(n, 42, {include_downstream: true});
  const b = simulate(n, 42, {include_downstream: true, cdmo_mode: true});
  for (const k of ['media', 'recf', 'supp_protein', 'other_var', 'downstream']) assert.deepEqual(a['cost_' + k], b['cost_' + k]);
  assert.ok(b.cost_capex.every(v => v === 0) && b.cost_fixed.every(v => v === 0));
});

test('lower utilization increases fixed and capital cost per kg for the same plant', () => {
  const high = simulate(n, 42, {uptime_mean: 0.95});
  const low = simulate(n, 42, {uptime_mean: 0.65});
  for (const k of ['capex', 'fixed']) {
    // Annual cost is unchanged; only realized output changes.
    high['cost_' + k].forEach((v, i) => assert.ok(Math.abs(v * high.uptime_samples[i] - low['cost_' + k][i] * low.uptime_samples[i]) < 1e-8));
    assert.ok(model.mean(low['cost_' + k]) > model.mean(high['cost_' + k]));
  }
});

test('complete medium includes proteins once, and ignores separate GF override', () => {
  const r = simulate(n, 42, {bundled_media: true, ep_gf_p10: 100, ep_gf_p90: 200});
  assert.ok(r.cost_recf.every(v => v === 0) && r.cost_supp_protein.every(v => v === 0));
  assert.ok(r.warnings.some(s => s.includes('ignored')));
});

test('adoption endpoints remain certain despite maturity adjustment', () => {
  for (const p of [0, 1]) {
    const r = simulate(n, 42, {p_hydro_mean: p, p_recfactors_mean: p, maturity_mean: p ? 0.1 : 0.9});
    assert.equal(r.pct_hydro, p);
    assert.equal(r.pct_recf_cheap, p);
  }
});

test('invalid process weights and ranges are handled explicitly', () => {
  const r = simulate(n, 42, {p_fedbatch: 0, p_perfusion: 0, p_continuous: 0});
  assert.equal(r.warnings.length, 1);
  assert.deepEqual(r.unit_cost, simulate(n, 42).unit_cost);
  assert.throws(() => simulate(n, 42, {plant_kta_p5: 50, plant_kta_p95: 10}), RangeError);
  assert.throws(() => simulate(n, 42, {p_fedbatch: -1}), RangeError);
  assert.throws(() => simulate(n, 42, {uptime_mean: 0}), RangeError);
});

const forcedModes = options => ['fedbatch', 'perfusion', 'continuous'].map(mode =>
  simulate(n, 42, {...options, p_fedbatch: +(mode === 'fedbatch'), p_perfusion: +(mode === 'perfusion'), p_continuous: +(mode === 'continuous')}));

test('least-cost selection keeps the cheapest feasible mode in each world', () => {
  assert.deepEqual(simulate(n, 42, {mode_selection: 'mixture'}).unit_cost, simulate(n, 42).unit_cost);
  const runs = forcedModes({});
  const all = simulate(n, 42, {mode_selection: 'least_cost', p_feasible_perfusion: 1, p_feasible_continuous: 1});
  all.unit_cost.forEach((v, i) => {
    const costs = runs.map(r => r.unit_cost[i]);
    const k = costs.indexOf(Math.min(...costs));
    assert.equal(v, costs[k]);
    assert.equal(all.density_samples[i], runs[k].density_samples[i]);
    assert.equal(all.cost_capex[i], runs[k].cost_capex[i]);
  });
  assert.ok(Math.abs(all.pct_fedbatch + all.pct_perfusion + all.pct_continuous - 1) < 1e-12);
  assert.equal(all.mode_selection_stats.feasibility_binding_share, 0);
  // With only the fallback feasible, every world is fed-batch.
  const none = simulate(n, 42, {mode_selection: 'least_cost', p_feasible_perfusion: 0, p_feasible_continuous: 0});
  assert.deepEqual(none.unit_cost, runs[0].unit_cost);
  assert.equal(none.pct_fedbatch, 1);
  // Partial feasibility never beats the all-feasible frontier and never loses to fed-batch.
  const some = simulate(n, 42, {mode_selection: 'least_cost'});
  some.unit_cost.forEach((v, i) => assert.ok(v >= all.unit_cost[i] && v <= runs[0].unit_cost[i]));
  assert.equal(some.mode_selection_stats.not_cheapest_feasible_share, 0);
  assert.equal(some.effective_params.mode_selection, 'least_cost');
});

test('decision noise gives logit choice shares and leaves feasibility draws unchanged', () => {
  const big = 20000, beta = 0.5;
  const options = {p_feasible_perfusion: 1, p_feasible_continuous: 1};
  const runs = ['fedbatch', 'perfusion', 'continuous'].map(mode => simulate(big, 42,
    {p_fedbatch: +(mode === 'fedbatch'), p_perfusion: +(mode === 'perfusion'), p_continuous: +(mode === 'continuous')}));
  const r = simulate(big, 42, {...options, mode_selection: 'least_cost', mode_choice_noise: beta});
  const expected = [0, 1, 2].map(k => model.mean(runs[0].unit_cost.map((_, i) => {
    const w = runs.map(run => Math.pow(run.unit_cost[i], -1 / beta));
    return w[k] / (w[0] + w[1] + w[2]);
  })));
  [r.pct_fedbatch, r.pct_perfusion, r.pct_continuous].forEach((share, k) => assert.ok(Math.abs(share - expected[k]) < 0.012, `mode ${k}`));
  const strict = simulate(n, 42, {mode_selection: 'least_cost'});
  const noisy = simulate(n, 42, {mode_selection: 'least_cost', mode_choice_noise: 1});
  assert.deepEqual(strict.mode_selection_stats.feasible_share, noisy.mode_selection_stats.feasible_share);
  assert.ok(model.mean(noisy.unit_cost) > model.mean(strict.unit_cost));
});

test('mode-selection inputs are validated and the constraint override disables selection', () => {
  for (const p of [{mode_selection: 'cheapest'}, {p_feasible_perfusion: 1.2}, {p_feasible_continuous: -0.1}, {mode_choice_noise: -1}, {mode_choice_noise: NaN}])
    assert.throws(() => simulate(n, 42, p), RangeError);
  const r = simulate(n, 42, {mode_selection: 'least_cost', override_mode_constraints: true});
  assert.deepEqual(r.unit_cost, simulate(n, 42, {override_mode_constraints: true}).unit_cost);
  assert.ok(r.warnings.some(w => w.includes('Least-cost mode selection ignored')));
});

test('sampler boundaries and zero-rate capital recovery remain finite', () => {
  for (const p of [0, 0.0001, 0.01, 0.99, 0.9999, 1]) {
    const samples = sampleBetaMeanStdev(mulberry32(42), p, 0.2, 10000);
    assert.ok(samples.every(v => Number.isFinite(v) && v >= 0 && v <= 1));
    assert.ok(Math.abs(model.mean(samples) - p) < 0.015);
  }
  assert.equal(crf(0, 20), 0.05);
  assert.ok(Math.abs(crf(1e-12, 20) - 0.05) < 1e-10);
  assert.equal(conditionalSwing([1, 1, 1], [100, 1, 20]), 0);
});

// Execute each actual page's parameter adapter. This catches drift in page defaults,
// year mapping, and overrides rather than just comparing the engine with itself.
function pageParams(file, cell, globals) {
  const source = readFileSync(new URL('../dashboard/' + file, import.meta.url), 'utf8');
  assert.ok(source.includes('costModel = import(new URL("./cost-model.mjs", window.location.href).href)'));
  assert.ok(!source.includes('function simulate('));
  const begin = source.indexOf(cell + ' = {');
  const body = source.slice(begin + (cell + ' = ').length, source.indexOf('\n```', begin));
  return vm.runInNewContext('(function() ' + body + ')()', {costModel: model, ...globals});
}
test('Simple and Advanced adapters yield identical draws at matching settings', () => {
  for (const year of [2026, 2036, 2050]) {
    for (const ep of [{}, {media_p10: 5, media_p50: 8, media_p90: 30, density_p10: 20, density_p50: 35, density_p90: 100}]) {
      const epNull = {media_p10: null, media_p90: null, gf_p10: null, gf_p90: null, density_p10: null, density_p90: null, ...ep};
      const a = pageParams('index.qmd', 'simParams', {
        structure_settings: {}, simpleMode: false, target_year: year, maturity: 0.5, plant_capacity: 20,
        uptime: 0.9, p_hydro: 0.75, p_recfactors: 0.5, p_supp_protein: 0.7,
        wacc_lo: 8, wacc_hi: 20, asset_life_lo: 8, asset_life_hi: 20,
        density_lo: 6, density_hi: 40, media_turnover_lo: 0.5, media_turnover_hi: 3,
        include_capex: true, include_fixed_opex: true, include_downstream: false, include_harvest_dewater: false,
        gf_progress: 50, cdmo_mode: false, cdmo_toll_p5: 20, cdmo_toll_p95: 200,
        p_fedbatch: 0.2, p_perfusion: 0.5, p_continuous: 0.3, override_mode_constraints: false,
        bundled_media: false, bundled_media_p5: 50, bundled_media_p95: 500, expert_priors_adv: epNull,
        blending_share: 0.25, filler_cost: 3
      });
      const b = pageParams('simple.qmd', 'simParams_simple', {
        target_year_s: year, p_hydro_s: 75, p_recfactors_s: 50,
        p_fedbatch_s: 20, p_perfusion_s: 50, p_continuous_s: 30, expert_priors: epNull, blending_share_s: 25
      });
      const [ra, rb] = [simulate(n, 42, a), simulate(n, 42, b)];
      assert.deepEqual(ra.unit_cost, rb.unit_cost);
      assert.deepEqual(ra.threshold_cost, rb.threshold_cost);
    }
  }
});

test('three-quantile prior preserves an asymmetric median and rejects incomplete/invalid priors', () => {
  for (const [z, expected] of [[-1.2815515655446004, 8], [0, 20], [1.2815515655446004, 100]])
    assert.ok(Math.abs(model.threeQuantileTransform(z, 8, 20, 100) - expected) < 1e-10);
  const r = simulate(50000, 42, {ep_media_p10: 8, ep_media_p50: 20, ep_media_p90: 100});
  assert.ok(Math.abs(model.quantile(r.cost_media, 0.5) - 20) < 0.5);
  const constant = simulate(n, 42, {ep_gf_p10: 2, ep_gf_p50: 2, ep_gf_p90: 2});
  assert.ok(constant.cost_recf.every(v => v === 2));
  for (const p of [{ep_media_p50: 10}, {ep_media_p10: 2}, {ep_media_p10: 3, ep_media_p50: 2, ep_media_p90: 8}, {ep_density_p10: 0, ep_density_p90: 8}])
    assert.throws(() => simulate(n, 42, p), RangeError);
});

test('GF adoption matters at default progress; progress rescales both regimes exactly', () => {
  const low = simulate(n, 42, {p_recfactors_mean: 0.1});
  const high = simulate(n, 42, {p_recfactors_mean: 0.9});
  assert.ok(high.pct_recf_cheap > low.pct_recf_cheap);
  assert.ok(model.mean(high.cost_recf) < model.mean(low.cost_recf));
  for (const p of [0, 1]) {
    const a = simulate(n, 42, {p_recfactors_mean: p, gf_progress: 0});
    const b = simulate(n, 42, {p_recfactors_mean: p, gf_progress: 100});
    a.cost_recf.forEach((v, i) => assert.ok(Math.abs(v / 100 - b.cost_recf[i]) < 1e-8));
  }
  assert.deepEqual(model.gfPriceRanges(50), {cheap: [10, 1000], expensive: [500, 50000]});
});

test('direct fresh media breaks density/media identity while retaining density/CAPEX relation', () => {
  const p = {media_use_model: 'direct', fresh_media_p5: 20, fresh_media_p95: 20, ep_density_p10: 10, ep_density_p90: 10};
  const a = simulate(n, 42, p);
  const b = simulate(n, 42, {...p, ep_density_p10: 100, ep_density_p90: 100});
  assert.deepEqual(a.cost_media, b.cost_media);
  assert.ok(model.mean(b.cost_capex) < model.mean(a.cost_capex));
  assert.ok(a.L_per_kg_samples.every(v => Math.abs(v - 20) < 1e-10));
});

test('media-linked GF dose scales with fresh volume and respects override precedence', () => {
  const p = {media_use_model: 'direct', gf_dose_model: 'media_linked', fresh_media_p5: 10, fresh_media_p95: 10};
  const a = simulate(n, 42, p);
  const b = simulate(n, 42, {...p, fresh_media_p5: 20, fresh_media_p95: 20});
  a.cost_recf.forEach((v, i) => assert.ok(Math.abs(b.cost_recf[i] - 2 * v) < 1e-9));
  for (const r of [a, b, simulate(n, 42, {...p, bundled_media: true}), simulate(n, 42, {...p, ep_gf_p10: 5, ep_gf_p50: 10, ep_gf_p90: 40})]) {
    r.unit_cost.forEach((v, i) => assert.ok(Math.abs(v - components.reduce((sum, k) => sum + r['cost_' + k][i], 0)) < 1e-8));
  }
  const override = simulate(n, 42, {...p, ep_gf_p10: 5, ep_gf_p90: 5});
  assert.ok(override.cost_recf.every(v => Math.abs(v - 5) < 1e-10));
  assert.ok(override.warnings.some(w => w.includes('no cost effect')));
});

test('default GF dose is linked to medium use, so GF $/L of medium follows from the concentration (Nov 9, 2026 correction)', () => {
  assert.equal(model.DEFAULT_PARAMS.gf_dose_model, 'media_linked');
  const c = model.DEFAULT_PARAMS.gf_concentration_mg_L, f = model.DEFAULT_PARAMS.gf_cheap_dose_fraction;
  const r = simulate(n, 42, {include_losses: false});
  // Per world: g GF per kg = L per kg × concentration (mg/L) / 1000 × regime dose fraction (same basis on both sides).
  r.g_recf_samples.forEach((g, i) => {
    const dose = r.L_per_kg_samples[i] * c / 1000 * (r.is_recf_cheap_samples[i] ? f : 1);
    assert.ok(Math.abs(g - dose) < 1e-12 * Math.max(1, dose));
    // GF cost per litre of medium = concentration × price × dose fraction; no free dose draw.
    const perLitre = r.cost_recf[i] / r.L_per_kg_samples[i];
    const expected = c / 1000 * (r.is_recf_cheap_samples[i] ? f : 1) * r.price_recf_samples[i];
    assert.ok(Math.abs(perLitre - expected) < 1e-9 * Math.max(1, expected));
  });
  // Within a price regime, GF dose and medium use move together (rank correlation 1),
  // unlike the earlier separate prior, whose dose was drawn independently of medium use.
  const exp = i => r.is_recf_cheap_samples[i] === 0;
  const idx = r.g_recf_samples.map((_, i) => i).filter(exp);
  assert.ok(model.spearmanCorr(idx.map(i => r.L_per_kg_samples[i]), idx.map(i => r.g_recf_samples[i])) > 0.999);
  const old = simulate(3000, 42, {gf_dose_model: 'per_kg', include_losses: false});
  const oidx = old.g_recf_samples.map((_, i) => i).filter(i => old.is_recf_cheap_samples[i] === 0);
  assert.ok(Math.abs(model.spearmanCorr(oidx.map(i => old.L_per_kg_samples[i]), oidx.map(i => old.g_recf_samples[i]))) < 0.1);
  // Doubling medium use doubles GF cost draw for draw; other cost components are untouched.
  const p = {media_use_model: 'direct', fresh_media_p5: 50, fresh_media_p95: 50};
  const a = simulate(n, 42, p), b = simulate(n, 42, {...p, fresh_media_p5: 100, fresh_media_p95: 100});
  a.cost_recf.forEach((v, i) => assert.ok(Math.abs(b.cost_recf[i] - 2 * v) < 1e-9 * Math.max(1, v)));
  assert.deepEqual(a.cost_capex, b.cost_capex);
});

test('independent maturity channels preserve marginal finance distribution and remove common-factor association', () => {
  const shared = simulate(30000, 42);
  const independent = simulate(30000, 42, {dependence_mode: 'independent_maturity'});
  assert.ok(Math.abs(model.mean(shared.wacc_samples) - model.mean(independent.wacc_samples)) < 0.002);
  assert.ok(Math.abs(model.spearmanCorr(independent.maturity_samples, independent.wacc_samples)) < 0.03);
  assert.ok(model.spearmanCorr(shared.maturity_samples, shared.wacc_samples) < -0.05);
  assert.deepEqual(shared.density_samples, independent.density_samples);
  assert.deepEqual(shared.is_hydro_samples, independent.is_hydro_samples);
  assert.deepEqual(shared.is_recf_cheap_samples, independent.is_recf_cheap_samples);
  assert.deepEqual(shared.cost_supp_protein, independent.cost_supp_protein);
  assert.deepEqual(independent.unit_cost, simulate(30000, 42, {dependence_mode: 'independent_maturity'}).unit_cost);
});

test('actual CSV exporter includes reproducible configuration with valid quote escaping', () => {
  const source = readFileSync(new URL('../dashboard/index.qmd', import.meta.url), 'utf8');
  const begin = source.indexOf('  function downloadCSV()');
  const fn = source.slice(begin, source.indexOf('  function downloadJSON()', begin));
  const results = simulate(2, 42, {ep_media_p10: 8, ep_media_p50: 20, ep_media_p90: 100, media_use_model: 'direct'});
  let csv;
  vm.runInNewContext(fn + '\ndownloadCSV();', {results, stamp: () => 'test', downloadBlob: content => { csv = content; }});
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].endsWith('model_version,seed,sample_count,effective_params_json'));
  const encoded = '"' + JSON.stringify(results.effective_params).replaceAll('"', '""') + '"';
  assert.ok(lines[1].endsWith(encoded));
  assert.ok(lines[2].endsWith(',""'));
  assert.ok(lines[1].includes(`"${model.MODEL_VERSION}","42","2"`));
});

test('hybrid-product axis labels dry-cost positions with the fixed conversion', async () => {
  const controls = await import('../dashboard/model-controls.mjs');
  const fakePlot = {axisX: (a, b) => b === undefined ? {options: a} : {data: a, options: b}};
  const basis = {target_solids_fraction: 0.275, cell_inclusion_rate: 0.25, filler_cost: 3};
  const [bottom, top] = controls.hybridAxes(fakePlot, 400, basis);
  assert.equal(bottom.options.anchor, 'bottom');
  assert.equal(top.options.anchor, 'top');
  assert.match(top.options.label, /hybrid product \(25% cells\)/);
  // Ticks are round hybrid-product values placed at dry-cost positions inside the domain
  top.data.forEach(x => {
    assert.ok(x >= -1e-9 && x <= 400 + 1e-9);
    assert.match(top.options.tickFormat(x), /^\$\d+$/);
  });
  // $10 hybrid = 0.25 × dry × 0.275 + 2.25, so dry = 7.75 / 0.06875
  assert.ok(Math.abs(controls.hybridToDry(10, basis) - 7.75 / 0.06875) < 1e-9);
  assert.equal(top.options.tickFormat(controls.hybridToDry(20, basis)), '$20');
  assert.ok(top.data.length >= 4);
  assert.equal(controls.formatMeatEquivalent(58.6), '59');
  assert.equal(controls.formatMeatEquivalent(3.34), '3.3');
  assert.match(controls.hybridNote(basis), /25% cultivated cells/);
  const r = simulate(n, 42);
  r.unit_cost.forEach((v, i) => {
    assert.ok(Math.abs(v * r.basis.target_solids_fraction - r.unit_cost_meat_equiv[i]) < 1e-9);
    assert.ok(Math.abs(controls.hybridCost(v, r.basis) - r.unit_cost_hybrid[i]) < 1e-9);
  });
});

test('conventional-chicken reference is wholesale, ordered, and maps onto the dry axis', async () => {
  const controls = await import('../dashboard/model-controls.mjs');
  const c = controls.CHICKEN_WHOLESALE;
  // Wholesale reference sits inside its range and well below the retail price it replaced
  assert.ok(c.low <= c.latest && c.latest <= c.recent && c.recent <= c.central && c.central <= c.high);
  assert.ok(c.high < c.retail / 2);
  const basis = {cost_basis: 'dry', target_solids_fraction: 0.275, cell_inclusion_rate: 0.25, filler_cost: 3};
  // $3.50 hybrid = 2.25 filler + 0.06875 × dry, so dry ≈ $18.2
  const dry = controls.hybridToDry(c.central, basis);
  assert.ok(Math.abs(dry - (c.central - 2.25) / 0.06875) < 1e-9);
  assert.ok(Math.abs(controls.hybridCost(dry, basis) - c.central) < 1e-9);
  assert.match(controls.chickenWholesaleNote(basis), /wholesale/);
  assert.match(controls.chickenWholesaleNote(basis), /2026 dollars/);
  assert.match(controls.chickenWholesaleNote(basis), /\$18\.2\/kg dry/);
  // On the wet basis there is no dry conversion in the note
  assert.doesNotMatch(controls.chickenWholesaleNote({...basis, cost_basis: 'wet'}), /kg dry/);
  // Filler dearer than chicken puts the reference off the cost axis (pages then omit the line)
  assert.ok(controls.hybridToDry(c.central, {...basis, filler_cost: 5}) < 0);
});

test('physical-consistency pieces: nutrient floor, losses, seed train, oxygen cap', () => {
  const on = simulate(n, 42, {});
  const noFloor = simulate(n, 42, {nutrient_floor: false});
  // The floor never lowers medium use, and binds where density-derived medium is below it.
  on.L_per_kg_samples.forEach((l, i) => assert.ok(l >= noFloor.L_per_kg_samples[i] - 1e-9));
  on.L_per_kg_samples.forEach((l, i) => assert.ok(l >= 1000 / on.nutrient_yield_samples[i] - 1e-9));
  assert.ok(on.nutrient_floor_binding_share > 0 && on.nutrient_floor_binding_share < 1);
  // Losses scale in-house costs by the loss factor, and leave a CDMO toll alone.
  const noLoss = simulate(n, 42, {include_losses: false});
  on.loss_factor_samples.forEach(f => assert.ok(f >= 1));
  on.cost_fixed.forEach((v, i) => assert.ok(close(v, noLoss.cost_fixed[i] * on.loss_factor_samples[i])));
  const tollOn = simulate(n, 42, {cdmo_mode: true}), tollOff = simulate(n, 42, {cdmo_mode: true, include_losses: false});
  assert.deepEqual(tollOn.cost_cdmo_toll, tollOff.cost_cdmo_toll);
  assert.throws(() => simulate(10, 1, {recovery_loss_p95: 1}), RangeError);
  // Seed train raises capital only; fed-batch worlds get the larger share.
  const noSeed = simulate(n, 42, {include_seed_train: false});
  on.cost_capex.forEach((v, i) => assert.ok(v >= noSeed.cost_capex[i] - 1e-9));
  assert.deepEqual(on.cost_fixed, noSeed.cost_fixed);
  const fb = simulate(n, 42, {p_fedbatch: 1, p_perfusion: 0, p_continuous: 0});
  const ct = simulate(n, 42, {p_fedbatch: 0, p_perfusion: 0, p_continuous: 1});
  assert.ok(model.quantile(fb.seed_share_samples, 0.5) > model.quantile(ct.seed_share_samples, 0.5));
  assert.ok(model.quantile(ct.failure_samples, 0.5) > model.quantile(fb.failure_samples, 0.5));
  // Oxygen cap is opt-in: off, densities are untouched; on, none exceeds the cap's upper tail.
  const o2 = simulate(n, 42, {oxygen_cap: true});
  assert.deepEqual(noFloor.density_samples, on.density_samples);
  assert.ok(on.oxygen_limited_share > 0);
  o2.density_samples.forEach((d, i) => assert.ok(d <= on.density_samples[i] + 1e-9));
});

test('cell-retention costs are charged to perfusion and continuous culture only', () => {
  const only = k => ({p_fedbatch: 0, p_perfusion: 0, p_continuous: 0, [k]: 1});
  // Fed-batch pays nothing: every output is identical with the switch on or off.
  const fbOn = simulate(n, 42, only('p_fedbatch')), fbOff = simulate(n, 42, {...only('p_fedbatch'), include_retention: false});
  assert.deepEqual(fbOn.unit_cost, fbOff.unit_cost);
  fbOn.cost_retention.forEach(v => assert.equal(v, 0));
  for (const k of ['p_perfusion', 'p_continuous']) {
    const on = simulate(n, 42, only(k)), off = simulate(n, 42, {...only(k), include_retention: false});
    // Filters: litres passed through × dollars per litre, raised by the loss factor; reported inside other variable costs.
    on.cost_retention.forEach((v, i) => {
      assert.ok(close(v, on.L_per_kg_samples[i] * on.retention_per_L_samples[i] * on.loss_factor_samples[i]));
      assert.ok(close(on.cost_other_var[i], off.cost_other_var[i] + v));
    });
    // Equipment: capital rises by the drawn share; nothing else moves.
    on.cost_capex.forEach((v, i) => assert.ok(close(v, off.cost_capex[i] * (1 + on.retention_capex_share_samples[i]))));
    assert.deepEqual(on.cost_media, off.cost_media);
    assert.deepEqual(on.cost_fixed, off.cost_fixed);
    on.unit_cost.forEach((v, i) => assert.ok(v > off.unit_cost[i]));
  }
  off: {
    const r = simulate(n, 42, {include_retention: false});
    r.cost_retention.forEach(v => assert.equal(v, 0));
  }
  assert.throws(() => simulate(10, 1, {retention_per_L_p5: 1, retention_per_L_p95: 0.5}), RangeError);
});

test('forming is a per-kg-of-product cost added to the hybrid only', () => {
  const off = simulate(n, 42, {}), on = simulate(n, 42, {include_downstream: true});
  assert.deepEqual(on.unit_cost, off.unit_cost);
  assert.deepEqual(on.unit_cost_meat_equiv, off.unit_cost_meat_equiv);
  on.unit_cost_hybrid.forEach((h, i) => assert.ok(close(h, off.unit_cost_hybrid[i] + on.forming_per_kg_product[i])));
  const med = model.quantile(on.forming_per_kg_product, 0.5);
  assert.ok(Math.abs(med - Math.sqrt(0.5 * 2.5)) < 0.1);
  assert.ok(off.forming_per_kg_product.every(v => v === 0));
  assert.ok(simulate(50, 1, {include_downstream: true, cost_basis: 'wet'}).warnings.some(w => /Forming/.test(w)));
});

test('medium choice and maturity centre: defaults since 2026-11-17.1, old rules still available', () => {
  const centered = {tech_link: 'maturity'};
  const now = simulate(n, 42, centered), old = simulate(n, 42, {...centered, medium_choice: 'hydrolysate', maturity_centre: 0.5});
  // Buying the cheaper medium can only lower medium cost, world for world, when nothing else changes.
  const cheaper = simulate(n, 42, {...centered, maturity_centre: 0.5});
  cheaper.cost_media.forEach((v, i) => assert.ok(v <= old.cost_media[i] + 1e-9));
  // Centred on the default-settings maturity, the entered probabilities hold; centred on 0.5 they sat lower.
  assert.ok(Math.abs(now.pct_hydro - 0.75) < 0.01 && Math.abs(now.pct_recf_cheap - 0.50) < 0.01);
  assert.ok(old.pct_hydro < 0.735 && old.pct_recf_cheap < 0.485);
  assert.throws(() => simulate(10, 1, {medium_choice: 'other'}), /medium_choice/);
});

test('the default moderate link preserves marginal probabilities and makes breakthroughs arrive together', () => {
  const m = 120000;
  const joint = r => { let both = 0, h = 0; for (let i = 0; i < m; i++) { h += r.is_hydro_samples[i]; both += r.is_hydro_samples[i] && r.is_recf_cheap_samples[i] ? 1 : 0; } return both / h; };
  const base = simulate(m, 42, {}), none = simulate(m, 42, {tech_link: '0'}), mid = simulate(m, 42, {tech_link: 0.3}), strong = simulate(m, 42, {tech_link: '0.6'});
  assert.equal(DEFAULT_PARAMS.tech_link, '0.3');
  assert.deepEqual(base.unit_cost, mid.unit_cost);
  for (const r of [none, mid, strong]) {
    assert.ok(Math.abs(r.pct_hydro - 0.75) < 0.006, `P(hydrolysates) ${r.pct_hydro}`);
    assert.ok(Math.abs(r.pct_recf_cheap - 0.50) < 0.006, `P(cheap growth factors) ${r.pct_recf_cheap}`);
  }
  // P(cheap growth factors | hydrolysates): 0.50 with no link, about 0.55 at 0.3 and 0.61 at 0.6.
  assert.ok(Math.abs(joint(none) - 0.50) < 0.008);
  assert.ok(Math.abs(joint(mid) - 0.551) < 0.012);
  assert.ok(joint(strong) > joint(mid) + 0.03);
  const hydroMaturity = outcome => model.mean(mid.maturity_samples.filter((_, i) => mid.is_hydro_samples[i] === outcome));
  assert.ok(hydroMaturity(1) > hydroMaturity(0));
  // Hard 0% and 100% settings stay hard.
  const hard = simulate(2000, 1, {tech_link: 0.6, p_hydro_mean: 1, p_recfactors_mean: 0});
  assert.equal(hard.pct_hydro, 1); assert.equal(hard.pct_recf_cheap, 0);
  assert.throws(() => simulate(10, 1, {tech_link: 1.2}), /tech_link/);
  assert.throws(() => simulate(10, 1, {tech_link: 'strong'}), /tech_link/);
});

test('mode link: process modes share the breakthrough factor; weights and feasibility shares stay as entered', () => {
  const m = 60000;
  assert.equal(DEFAULT_PARAMS.mode_link, 'tech');
  const off = simulate(m, 42, {mode_link: 'none'}), on = simulate(m, 42, {}), strong = simulate(m, 42, {mode_link: 0.6});
  // Only the process a world gets changes: breakthrough and maturity draws are identical.
  for (const k of ['is_hydro_samples', 'is_recf_cheap_samples', 'maturity_samples']) assert.deepEqual(on[k], off[k]);
  // Each process keeps its entered weight.
  for (const r of [on, strong]) for (const k of ['pct_fedbatch', 'pct_perfusion', 'pct_continuous']) assert.ok(Math.abs(r[k] - off[k]) < 0.01);
  // Worlds where hydrolysates work are more often continuous, and less often fed-batch, with the link on.
  const gap = (r, mode) => {
    const share = flag => {
      const idx = r.is_hydro_samples.map((h, i) => h === flag ? i : -1).filter(i => i >= 0);
      return idx.filter(i => r.mode_samples[i] === mode).length / idx.length;
    };
    return share(1) - share(0);
  };
  assert.ok(Math.abs(gap(off, 'continuous')) < 0.02);
  assert.ok(gap(on, 'continuous') > 0.08);
  assert.ok(gap(on, 'fedbatch') < -0.05);
  assert.ok(gap(strong, 'continuous') > gap(on, 'continuous'));
  // No shared factor to load on: the original maturity link, or independent breakthroughs.
  for (const link of ['maturity', '0']) {
    assert.deepEqual(simulate(2000, 1, {tech_link: link, mode_link: 'tech'}).unit_cost, simulate(2000, 1, {tech_link: link, mode_link: 'none'}).unit_cost);
  }
  // Cheapest-feasible selection: perfusion and continuous stay feasible in the entered share of worlds,
  // and are feasible more often where the breakthroughs happen.
  const lcOff = simulate(20000, 42, {mode_selection: 'least_cost', mode_link: 'none'}), lcOn = simulate(20000, 42, {mode_selection: 'least_cost'});
  for (const r of [lcOff, lcOn]) {
    assert.ok(Math.abs(r.mode_selection_stats.feasible_share.perfusion - 0.7) < 0.015);
    assert.ok(Math.abs(r.mode_selection_stats.feasible_share.continuous - 0.3) < 0.015);
  }
  assert.ok(gap(lcOn, 'fedbatch') < gap(lcOff, 'fedbatch') - 0.03);
  const sure = simulate(2000, 1, {mode_selection: 'least_cost', p_feasible_perfusion: 1, p_feasible_continuous: 0});
  assert.equal(sure.mode_selection_stats.feasible_share.perfusion, 1);
  assert.equal(sure.mode_selection_stats.feasible_share.continuous, 0);
  assert.throws(() => simulate(10, 1, {mode_link: 'strong'}), /mode_link/);
  assert.throws(() => simulate(10, 1, {mode_link: 1.2}), /mode_link/);
});
