import {DEFAULT_PARAMS, REVIEW_PROVENANCE} from './cost-model.mjs';

// Shared controls keep Simple/Advanced prior semantics and validation identical.
export function expertPriorControl(initial = new URLSearchParams()) {
  const container = document.createElement('div');
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Set my own uncertainty ranges';
  summary.title = REVIEW_PROVENANCE.quantiles;
  details.append(summary);
  const intro = document.createElement('p');
  intro.textContent = 'Enter p10 and p90; add a median (p50) to preserve asymmetric beliefs. Leave a whole row blank for defaults. Without p50, the median is √(p10 × p90).';
  details.append(intro);
  const fields = {};
  const rows = [
    ['media', 'Media cost ($/kg dry cell mass)', 'Basal medium excluding proteins in separable mode; all medium inputs in complete-medium mode. Replaces the L/kg × $/L calculation. Per kg dry cell mass since October 26, 2026 (divide by the solids content, e.g. ×5 at 20%, to convert a per-wet-kg figure).'],
    ['gf', 'Growth-factor cost ($/kg dry cell mass)', 'Total external growth-factor cost; overrides dose, price and adoption settings. Ignored when complete medium already includes proteins. Per kg dry cell mass.'],
    ['density', 'Representative harvest density (g dry cells/L)', 'Density for the hypothetical plant being modeled, not a frontier maximum. Changes CAPEX and, in density-derived media mode, L/kg. In g dry cells per litre: multiply a wet g/L figure by its solids content (e.g. 50 g wet/L × 0.20 = 10 g dry/L).']
  ];
  for (const [key, label, hint] of rows) {
    const group = document.createElement('fieldset');
    group.style.cssText = 'margin:10px 0;padding:6px;border:1px solid #bcc8cc;';
    const legend = document.createElement('legend');
    legend.textContent = label;
    legend.title = hint;
    legend.style.fontSize = '0.85rem';
    group.append(legend);
    const inputs = document.createElement('div');
    inputs.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';
    for (const q of ['p10', 'p50', 'p90']) {
      const name = `${key}_${q}`;
      const labelEl = document.createElement('label');
      labelEl.textContent = q === 'p50' ? 'p50 (optional)' : q;
      labelEl.style.cssText = 'font-size:0.75rem;display:flex;flex-direction:column;';
      const input = document.createElement('input');
      Object.assign(input, {type: 'number', min: '0', step: 'any', name, value: initial.get(`ep_${name}`) ?? ''});
      input.style.width = '76px';
      fields[name] = input;
      labelEl.append(input);
      inputs.append(labelEl);
    }
    const clear = document.createElement('button');
    clear.type = 'button'; clear.textContent = 'Clear';
    clear.onclick = () => {
      for (const q of ['p10', 'p50', 'p90']) fields[`${key}_${q}`].value = '';
      container.dispatchEvent(new Event('input', {bubbles: true}));
    };
    inputs.append(clear);
    group.append(inputs);
    details.append(group);
  }
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const source = document.createElement('a');
  source.href = 'review-response-2026-09.html#quantiles';
  source.textContent = 'Provenance and fitting assumptions';
  details.append(status, source);
  container.append(details);
  let committed = Object.fromEntries(Object.keys(fields).map(k => [k, null]));
  function update() {
    const candidate = {};
    const errors = [];
    for (const [key] of rows) {
      const vals = ['p10', 'p50', 'p90'].map(q => {
        const input = fields[`${key}_${q}`];
        const v = input.value === '' ? null : Number(input.value);
        candidate[`${key}_${q}`] = v;
        return input.validity.badInput ? NaN : v;
      });
      if (vals.every(v => v === null)) continue;
      const [lo, mid, hi] = vals;
      if (!(Number.isFinite(lo) && lo > 0 && Number.isFinite(hi) && hi >= lo)
          || (mid !== null && !(Number.isFinite(mid) && mid >= lo && mid <= hi)))
        errors.push(`${key}: require 0 < p10 ≤ p90, with p50 between them if supplied.`);
    }
    if (errors.length) {
      status.textContent = errors.join(' ') + ' Results retain the last valid ranges until corrected.';
      status.style.color = '#a32121';
    } else {
      committed = candidate;
      status.textContent = Object.values(candidate).some(v => v != null) ? 'Custom priors active.' : 'Using built-in priors.';
      status.style.color = '';
    }
  }
  container.addEventListener('input', update);
  Object.defineProperty(container, 'value', {get: () => ({...committed})});
  update();
  if (Object.values(fields).some(input => input.value !== '')) details.open = true;
  return container;
}

export function structuralControl(initial = new URLSearchParams()) {
  const container = document.createElement('div');
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Structural stress tests and cost basis (provisional)';
  details.append(summary);
  const fields = {};
  const specs = [
    ['cost_basis', 'Cost basis', [['dry', 'Per kg dry cell mass (default)'], ['wet', 'Per kg wet biomass (before October 26, 2026)']], REVIEW_PROVENANCE.basis],
    ['dependence_mode', 'Maturity dependence', [['shared', 'Shared maturity (baseline)'], ['independent_maturity', 'Independent maturity channels']], REVIEW_PROVENANCE.dependence],
    ['media_use_model', 'Fresh-media calculation', [['density', 'Density-derived (baseline)'], ['direct', 'Direct fresh L/kg'], ['yield', 'From nutrient yield (density-invariant)']], REVIEW_PROVENANCE.media + ' ' + REVIEW_PROVENANCE.media_yield],
    ['fresh_media_p5', 'Fresh media p5 (L per kg dry cell mass)', null, REVIEW_PROVENANCE.media],
    ['fresh_media_p95', 'Fresh media p95 (L per kg dry cell mass)', null, REVIEW_PROVENANCE.media],
    ['nutrient_floor', 'Nutrient floor on medium use (density model)', [['1', 'On (default since Nov 7, 2026)'], ['0', 'Off (before Nov 7, 2026)']], 'Medium per kg cannot fall below what its nutrients can build: L per kg dry ≥ 1000 ÷ nutrient yield (the yield range below). ' + REVIEW_PROVENANCE.physical],
    ['include_losses', 'Recovery losses and failed runs', [['1', 'Included (default since Nov 7, 2026)'], ['0', 'Excluded']], REVIEW_PROVENANCE.physical],
    ['include_seed_train', 'Seed-train capital', [['1', 'Included (default since Nov 7, 2026)'], ['0', 'Excluded']], REVIEW_PROVENANCE.physical],
    ['include_retention', 'Cell-retention filters (perfusion and continuous culture) *', [['1', 'Included (default since Dec 4, 2026)'], ['0', 'Excluded (before Dec 4, 2026)']], REVIEW_PROVENANCE.retention],
    ['oxygen_cap', 'Oxygen-transfer cap on density', [['0', 'Off (default; share of worlds above it is reported)'], ['1', 'On: cap density at the oxygen limit']], REVIEW_PROVENANCE.physical],
    ['nutrient_yield_p5', 'Nutrient yield p5 (g dry cells per L of medium)', null, REVIEW_PROVENANCE.media_yield],
    ['nutrient_yield_p95', 'Nutrient yield p95 (g dry cells per L of medium)', null, REVIEW_PROVENANCE.media_yield],
    ['gf_dose_model', 'Growth-factor dosage', [['media_linked', 'Concentration × fresh L/kg (baseline)'], ['per_kg', 'Separate g/kg prior (before Nov 9, 2026)']], REVIEW_PROVENANCE.gf],
    ['gf_concentration_mg_L', 'GF concentration (mg/L)', null, REVIEW_PROVENANCE.gf],
    ['gf_cheap_dose_fraction', 'Cheap-regime dose fraction (0–1)', null, REVIEW_PROVENANCE.gf],
    ['tech_link', 'How strongly do the breakthroughs arrive together?', [['0.3', 'Moderate link (0.3, default)'], ['0', 'Independent breakthroughs (0)'], ['0.6', 'Strong link (0.6)'], ['maturity', 'Original maturity link (very weak)']], REVIEW_PROVENANCE.tech_link],
    ['mode_link', 'Do the cheaper processes (perfusion, continuous) share that link?', [['tech', 'Yes, same strength (default)'], ['none', 'No, drawn independently']], REVIEW_PROVENANCE.mode_link],
    ['mode_selection', 'Process-mode selection', [['mixture', 'Draw mode by weights (baseline)'], ['least_cost', 'Cheapest feasible mode']], REVIEW_PROVENANCE.mode_selection],
    ['p_feasible_perfusion', 'P(perfusion feasible at scale) (0–1)', null, 'Probability that perfusion works at commercial scale and is permitted by the projection year. Fed-batch is always feasible as the fallback. ' + REVIEW_PROVENANCE.mode_selection],
    ['p_feasible_continuous', 'P(continuous feasible at scale) (0–1)', null, 'Probability that continuous culture works at commercial scale and is permitted by the projection year, drawn independently of perfusion. ' + REVIEW_PROVENANCE.mode_selection],
    ['mode_choice_noise', 'Choice sharpness: decision noise β (0 = always cheapest)', null, 'β = 0: each world uses its cheapest feasible mode. β > 0: firms choose on noisy cost estimates, and a mode costing half as much as another is chosen 2^(1/β) times as often (β = 0.25: 16×; 0.5: 4×; 1: 2×). Realized cost of the chosen mode is reported.'],
    ['solids_fraction', 'Solids content of wet biomass (0–1)', null, 'Share of a wet kg that is dry matter. Converts wet-basis sources, built-in priors and plant capacity (tonnes of wet biomass) to dry mass, and gives the wet-basis output. ' + REVIEW_PROVENANCE.basis],
    ['target_solids_fraction', 'Chicken-meat-equivalent solids content (0–1)', null, 'Water content at which cells are counted in the hybrid product: hybrid cost = dry cost × this × inclusion rate + filler. Used for thresholds. ' + REVIEW_PROVENANCE.basis],
    ['protein_fraction_of_solids', 'Protein share of dry cell mass (0–1)', null, REVIEW_PROVENANCE.basis]
  ];
  // The process-mode fields are drawn in their own box (container.modeSection), which
  // the Advanced page places beside the process-mode weights. They stay in this
  // control's value, so simParams, URL state and the tests see one settings object.
  const modeKeys = ['mode_selection', 'p_feasible_perfusion', 'p_feasible_continuous', 'mode_choice_noise'];
  const modeSection = document.createElement('div');
  modeSection.style.cssText = 'border:1px solid #ddd;border-radius:6px;padding:6px 10px;margin:6px 0 10px 0;';
  const modeHeading = document.createElement('strong');
  modeHeading.textContent = 'How the mode is chosen';
  modeHeading.style.fontSize = '0.9rem';
  modeSection.append(modeHeading);
  const modeLabels = {};
  // The technology-link field also gets its own box (container.linkSection), which the Advanced page
  // places under the technology probabilities so that it is easy to find and switch on.
  const linkKeys = ['tech_link', 'mode_link'];
  const linkSection = document.createElement('div');
  linkSection.style.cssText = 'border:1px solid #9bbbe0;background:#f3f8fd;border-radius:6px;padding:6px 10px;margin:6px 0 10px 0;';
  for (const [key, text, choices, provenance] of specs) {
    const label = document.createElement('label');
    label.textContent = text;
    label.title = provenance;
    label.style.cssText = 'display:flex;flex-direction:column;margin:8px 0;font-size:0.85rem;';
    const el = document.createElement(choices ? 'select' : 'input');
    el.name = key;
    if (choices) {
      for (const [value, title] of choices) {
        const option = document.createElement('option');
        option.value = value; option.textContent = title; el.append(option);
      }
    } else Object.assign(el, {type: 'number', min: '0', step: 'any'});
    const def = DEFAULT_PARAMS[key];
    el.value = initial.get(key) ?? (typeof def === 'boolean' ? (def ? '1' : '0') : def);
    fields[key] = el;
    label.append(el);
    if (modeKeys.includes(key)) { modeLabels[key] = label; modeSection.append(label); }
    else if (linkKeys.includes(key)) { label.style.fontWeight = '600'; linkSection.append(label); }
    else details.append(label);
  }
  const modeNote = document.createElement('p');
  modeNote.style.cssText = 'font-size:0.8rem;color:#555;margin:4px 0;';
  modeNote.append('Cheapest feasible mode ignores the weights above: it prices every simulated world under each mode and uses the cheapest one that works (fed-batch always works). The feasibility defaults are illustrative. Mode-specific failure rates and seed-train capital (since November 7, 2026) and cell-retention filters for perfusion and continuous culture (since December 4, 2026) are included; all are provisional. Reactor-size limits and medium hold tanks for those processes are not yet modelled. ');
  const modeLink = document.createElement('a');
  modeLink.href = 'docs.html#least-cost-mode-selection'; modeLink.textContent = 'Method and caveats';
  modeNote.append(modeLink);
  modeSection.append(modeNote);
  // Events here don't bubble to `container`, so re-dispatch for OJS's viewof.
  modeSection.addEventListener('input', () => container.dispatchEvent(new Event('input', {bubbles: true})));
  container.modeSection = modeSection;
  const linkNote = document.createElement('p');
  linkNote.style.cssText = 'font-size:0.8rem;color:#555;margin:4px 0;';
  linkNote.append('A stronger link makes cheaper hydrolysate medium, cheap growth factors and food-grade supplemental proteins more likely to succeed or fall short together. At a given maturity, changing the link between numeric settings keeps each technology’s overall chance the same. The moderate link is a provisional default. Since December 4, 2026 the process used (fed-batch, perfusion or continuous) shares the link by default: worlds where the breakthroughs happen are more often perfusion or continuous worlds, while each process keeps its overall weight. ');
  const linkLink = document.createElement('a');
  linkLink.href = 'docs.html#technology-breakthrough-dependence'; linkLink.textContent = 'How it works';
  linkNote.append(linkLink);
  linkSection.append(linkNote);
  linkSection.addEventListener('input', () => container.dispatchEvent(new Event('input', {bubbles: true})));
  container.linkSection = linkSection;
  const note = document.createElement('p');
  note.textContent = 'Direct-media range 40–300 L per kg dry, the nutrient-yield range 3–30 g dry cells/L, the loss, seed-train and oxygen ranges (added November 7, 2026) and the cell-retention ranges (added December 4, 2026), none yet reviewed by engineers, the GF dose fraction and the solids and protein shares are illustrative assumptions. Process-mode selection is set beside the process-mode weights. Hover over labels for provenance, or read the linked notes. The Simple view uses baseline structures. * Filter costs: the ranges come from two published plant designs that rest on the same supplier price, the low end was not re-checked against its source, and reactor-size limits and medium hold tanks for perfusion and continuous culture are still not modelled.';
  const link = document.createElement('a');
  link.href = 'review-response-2026-09.html#structures'; link.textContent = 'Sources, justification and open questions';
  const links = document.createElement('p');
  links.append(link);
  const status = document.createElement('p'); status.setAttribute('role', 'status');
  details.append(note, links, status); container.append(details);
  let committed = Object.fromEntries(specs.map(([key]) => [key, DEFAULT_PARAMS[key]]));
  function update() {
    const isBool = key => typeof DEFAULT_PARAMS[key] === 'boolean';
    const values = Object.fromEntries(specs.map(([key, , choices]) => [key, isBool(key) ? fields[key].value === '1' : choices ? fields[key].value : fields[key].value === '' ? NaN : Number(fields[key].value)]));
    const valid = specs.every(([key, , choices]) => isBool(key) || (choices ? choices.some(([v]) => v === values[key]) : Number.isFinite(values[key])))
      && values.fresh_media_p5 > 0 && values.fresh_media_p95 >= values.fresh_media_p5
      && values.nutrient_yield_p5 > 0 && values.nutrient_yield_p95 >= values.nutrient_yield_p5
      && values.gf_concentration_mg_L >= 0 && values.gf_cheap_dose_fraction >= 0 && values.gf_cheap_dose_fraction <= 1
      && [values.p_feasible_perfusion, values.p_feasible_continuous].every(p => p >= 0 && p <= 1) && values.mode_choice_noise >= 0
      && [values.solids_fraction, values.target_solids_fraction, values.protein_fraction_of_solids].every(f => f > 0 && f <= 1);
    if (valid) { committed = values; status.textContent = ''; }
    else status.textContent = 'Enter positive ordered media and yield endpoints, nonnegative concentration and noise, a dose fraction and feasibility probabilities from 0 to 1, and solids and protein shares above 0 and at most 1. Results retain the last valid settings.';
    fields.fresh_media_p5.disabled = fields.fresh_media_p95.disabled = values.media_use_model !== 'direct';
    fields.nutrient_yield_p5.disabled = fields.nutrient_yield_p95.disabled = !(values.media_use_model === 'yield' || (values.media_use_model === 'density' && values.nutrient_floor));
    fields.gf_concentration_mg_L.disabled = fields.gf_cheap_dose_fraction.disabled = values.gf_dose_model !== 'media_linked';
    for (const key of modeKeys.slice(1)) modeLabels[key].style.display = values.mode_selection === 'least_cost' ? 'flex' : 'none';
    modeNote.style.display = values.mode_selection === 'least_cost' ? '' : 'none';
  }
  container.addEventListener('input', update);
  Object.defineProperty(container, 'value', {get: () => ({...committed})});
  update();
  if (specs.some(([key]) => !modeKeys.includes(key) && !linkKeys.includes(key) && initial.has(key))) details.open = true;
  return container;
}

// The comparison number shown beside every dry-cell-mass cost is a hybrid product:
// cell_inclusion_rate kg of cells at chicken-meat moisture plus non-cell filler, per kg.
// It is linear in the dry cost. Both pages use this wording and axis.
export function hybridCost(dry, basis) {
  const r = basis.cell_inclusion_rate;
  return dry * basis.target_solids_fraction * r + basis.filler_cost * (1 - r);
}

export function hybridToDry(hybrid, basis) {
  const r = basis.cell_inclusion_rate;
  return (hybrid - basis.filler_cost * (1 - r)) / (basis.target_solids_fraction * r);
}

// Conventional-chicken comparison point (David Reinstein, 5 November 2026): compare the
// factory-gate cost with US chicken at the same point in the supply chain, not a retail
// price, so no retail markups need modelling. Source: USDA ERS, Livestock and Meat
// Domestic Data, wholesale-prices.xlsx (USDA AMS national broiler parts prices), boneless
// breast, cents/lb, converted at 2.20462 lb/kg. Inflation-adjusted to 2026 dollars with
// the BLS CPI-U (all items, CUUR0000SA0; base = Jan–Sep 2026 average; Oct 2025, not
// published, interpolated). The hybrid product (cells plus plant filler) would stand in for
// boneless chicken meat.
// Revised 6 November 2026 (David): the 12-month average used on 5 November ($2.94) was a
// cyclical low, so the reference is the real average over all national data instead.
// The national series starts in September 2022; the earlier Northeast series runs higher
// and does not overlap it, so a 5-year window would need an unreliable splice.
export const CHICKEN_WHOLESALE = {
  central: 3.50,  // mean, Sep 2022–Sep 2026 (49 months), 2026 dollars ($3.51; median $3.39)
  low: 2.6,       // 10th percentile of those months
  high: 4.6,      // 90th percentile of those months
  recent: 2.95,   // last 12 months, Oct 2025–Sep 2026, 2026 dollars (a cyclical low)
  latest: 2.67,   // September 2026: 121.2 ¢/lb
  retail: 9.27,   // BLS APU0000FF1101, boneless breast, Sep 2026: $4.20/lb (shelf price, for contrast only)
  label: 'US wholesale boneless chicken',
  source: 'USDA ERS Livestock and Meat Domestic Data (wholesale prices; USDA AMS national broiler parts, boneless breast)',
  url: 'https://www.ers.usda.gov/data-products/livestock-and-meat-domestic-data'
};

// One-sentence description of the comparison point, for tooltips and cautions.
export function chickenWholesaleNote(basis) {
  const c = CHICKEN_WHOLESALE;
  const dry = basis && basis.cost_basis === 'dry'
    ? ` At the current hybrid settings that equals $${hybridToDry(c.central, basis).toFixed(1)}/kg dry cell mass; the hybrid product cannot reach it when the filler alone costs more.`
    : '';
  return `Conventional chicken is compared at the wholesale level, the same point in the supply chain as this factory-gate cost: US wholesale boneless chicken breast averaged $${c.central.toFixed(2)}/kg in 2026 dollars from September 2022 to September 2026 (middle 80% of months $${c.low.toFixed(1)}–${c.high.toFixed(1)}; the last 12 months, $${c.recent.toFixed(2)}, were a cyclical low), from ${c.source}, adjusted with the US consumer price index. The retail shelf price, about $${c.retail.toFixed(2)}/kg, includes processing, distribution and retail margins that this model does not cost.${dry}`;
}

const pctText = x => (x * 100).toFixed(1).replace(/\.0$/, '');

export function hybridLabel(basis) {
  return `hybrid product (${pctText(basis.cell_inclusion_rate)}% cells)`;
}

export function hybridNote(basis) {
  const r = basis.cell_inclusion_rate, s = basis.target_solids_fraction, f = basis.filler_cost;
  return `Hybrid product: cultivated meat products will not be made entirely of cells, so this is the ingredient cost of a kg of product with ${pctText(r)}% cultivated cells and ${pctText(1 - r)}% plant-based ingredients at $${f}/kg. The cells are counted at the water content of chicken meat (${pctText(s)}% solids). $/kg hybrid = $/kg dry × ${s} × ${r} + ${f} × ${+(1 - r).toFixed(4)}. There is no consensus inclusion rate (GOOD Meat 3 had 3% cells; hybrids are often described as 20–50% non-meat); ${pctText(r)}% is a convention. Forming, texturization, packaging and margins are not included. Change the inclusion rate and filler cost under Hybrid product on the Advanced page.`;
}

export function formatMeatEquivalent(cost) {
  return cost >= 10 ? Math.round(cost).toString() : cost.toFixed(1);
}

// Explicit x axes for a dry-cost chart: the cost axis at the bottom, and the same
// positions labelled as hybrid-product cost on top. Plot drops its implicit
// x axis once an axis mark is given, so both are returned.
export function hybridAxes(Plot, domainMax, basis) {
  const min = hybridCost(0, basis), max = hybridCost(domainMax, basis);
  const rough = (max - min) / 8, magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map(m => m * magnitude).find(s => s >= rough);
  const decimals = Math.max(0, -Math.floor(Math.log10(step)));
  const ticks = [];
  for (let t = Math.ceil(min / step - 1e-9) * step; t <= max + 1e-9; t += step) ticks.push(t);
  return [
    Plot.axisX({anchor: 'bottom'}),
    // Coloured and bold so the hybrid scale reads as the comparison axis, not a footnote.
    Plot.axisX(ticks.map(t => hybridToDry(t, basis)), {anchor: 'top', label: `$/kg ${hybridLabel(basis)}`,
      tickFormat: d => '$' + hybridCost(d, basis).toFixed(decimals), color: '#a0522d', fontWeight: 'bold'})
  ];
}
