// Canonical browser model. Pure ESM: used by both Quarto views and Node tests.
// Parameter distributions are scenario assumptions, not a calibrated posterior.
export const MODEL_VERSION = "2026-12-04.2";
export const DEFAULT_PARAMS = Object.freeze({
  plant_kta_p5: 10, plant_kta_p95: 40, uptime_mean: 0.90,
  maturity_mean: 0.40, p_hydro_mean: 0.75, p_recfactors_mean: 0.50,
  // Reference maturity at which the entered technology probabilities and cost of capital hold:
  // the effective maturity at the default settings (slider 0.5, year 2036), i.e. maturityForYear(0.5, 2036).
  // Before 2026-11-17.1 the nudge was centred on 0.5, which pulled every probability down at the defaults.
  maturity_centre: 0.40,
  // Where hydrolysate medium exists: "cheapest" buys the cheaper of the two media (since 2026-11-17.1);
  // "hydrolysate" always buys hydrolysate medium (the earlier rule).
  medium_choice: "cheapest",
  // How strongly the yes/no technologies (hydrolysate medium, cheap growth factors, food-grade supplemental
  // proteins) succeed or fail together. "maturity": the original maturity nudge, which gives a correlation of
  // about 0.01 on the yes/no outcomes. Numeric settings correlate the underlying Gaussian scores
  // while keeping the marginal probabilities fixed at a given maturity. Moderate (0.3) is the default.
  tech_link: "0.3",
  // Whether success of the cheaper process modes shares that link (since 2026-12-04.2). "tech": the
  // process-mode draw (under least-cost selection: whether perfusion and continuous culture are feasible)
  // loads on the same shared factor, with the tech_link strength, so the worlds where the breakthroughs
  // happen are more often perfusion or continuous worlds. "none": independent of the breakthroughs, as
  // before. A number from 0 to 0.95 sets its own strength. Mode weights and feasibility probabilities
  // stay exactly as entered. Has no effect under the original maturity link (tech_link "maturity").
  mode_link: "tech",
  p_supp_protein_mean: 0.70, wacc_p5: 0.08, wacc_p95: 0.20,
  // Density inputs are g dry cells per litre (override range and expert prior).
  asset_life_lo: 8, asset_life_hi: 20, density_gL_p5: 6, density_gL_p95: 40,
  media_turnover_p5: 0.5, media_turnover_p95: 3,
  p_fedbatch: 0.20, p_perfusion: 0.50, p_continuous: 0.30,
  gf_progress: 50, include_capex: true, include_fixed_opex: true,
  // User-facing $/kg inputs (toll, expert cost priors) are per kg dry cell mass.
  // Forming (blending, extrusion, shaping) per kg of final hybrid product; outside the
  // cell-mass estimate. Since 2026-11-07.2 (was a flat $2–15 per wet kg of cells).
  include_downstream: false, forming_p5: 0.5, forming_p95: 2.5,
  cdmo_mode: false, cdmo_toll_p5: 20, cdmo_toll_p95: 200,
  bundled_media: false, bundled_media_p5: 50, bundled_media_p95: 500,
  override_mode_constraints: false,
  ep_media_p10: null, ep_media_p90: null, ep_gf_p10: null, ep_gf_p90: null,
  ep_density_p10: null, ep_density_p90: null,
  ep_media_p50: null, ep_gf_p50: null, ep_density_p50: null,
  dependence_mode: "shared", media_use_model: "density",
  fresh_media_p5: 40, fresh_media_p95: 300,  // L per kg dry cell mass
  // GF dose follows medium use (concentration × fresh L/kg) since 2026-11-09.1; "per_kg" is
  // the earlier separate g/kg prior, drawn independently of medium use.
  gf_dose_model: "media_linked", gf_concentration_mg_L: 0.102,
  gf_cheap_dose_fraction: 0.4,
  mode_selection: "mixture", p_feasible_perfusion: 0.70, p_feasible_continuous: 0.30,
  mode_choice_noise: 0,
  // Cost basis. "dry": unit_cost per kg dry cell mass (default since 2026-10-26.4);
  // "wet": per kg wet biomass at solids_fraction, the earlier headline. solids_fraction
  // also converts the built-in wet-basis priors and plant capacity (tonnes of wet
  // biomass) to dry mass. Meat-equivalent cost = dry cost × target_solids_fraction.
  cost_basis: "dry",
  solids_fraction: 0.20, target_solids_fraction: 0.275, protein_fraction_of_solids: 0.65,
  // Hybrid product: cell_inclusion_rate kg of cells (at meat moisture) per kg of product,
  // the rest non-cell ingredients at filler_cost $/kg. Drives thresholds on the dry basis.
  cell_inclusion_rate: 0.25, filler_cost: 3,
  include_harvest_dewater: false, harvest_dewater_p5: 2.5, harvest_dewater_p95: 15,
  // media_use_model "yield": grams of cell solids per litre of medium consumed.
  nutrient_yield_p5: 3, nutrient_yield_p95: 30,
  // Physical-consistency pieces (November 7, 2026; provisional, pending expert review).
  // nutrient_floor: with the density model, medium per kg is at least 1000 ÷ nutrient yield.
  nutrient_floor: true,
  // Recovery losses (fraction of harvested biomass lost in harvest/wash/dewater) and
  // failed or contaminated runs (expected fraction of output lost), mode-specific.
  include_losses: true, recovery_loss_p5: 0.01, recovery_loss_p95: 0.15,
  failure_fedbatch_p5: 0.005, failure_fedbatch_p95: 0.08,
  failure_perfusion_p5: 0.02, failure_perfusion_p95: 0.15,
  failure_continuous_p5: 0.03, failure_continuous_p95: 0.20,
  // Seed-train capital as a share of production-train capital, mode-specific.
  include_seed_train: true, seed_fedbatch_p5: 0.05, seed_fedbatch_p95: 0.25,
  seed_long_run_p5: 0.01, seed_long_run_p95: 0.06,
  // Cell retention for perfusion and continuous culture (since 2026-11-18.1; provisional): filters that
  // keep the cells in the reactor while medium flows through. Consumables: dollars per litre of medium
  // passed through (filter replacement). Capital: extra installed capital as a fraction of the rest of
  // the plant's capital (filter skids, pumps, hold tanks). Fed-batch pays neither.
  include_retention: true, retention_per_L_p5: 0.01, retention_per_L_p95: 0.50,
  retention_capex_p5: 0.08, retention_capex_p95: 0.50,
  // Oxygen-transfer cap on sustainable dry cell density (g dry/L); opt-in.
  oxygen_cap: false, max_density_o2_p5: 12, max_density_o2_p95: 60
});

// Review-driven structural alternatives. These are scenario choices, not new evidence.
export const REVIEW_PROVENANCE = Object.freeze({
  quantiles: "Report 5, Belief elicitation: preserve p10/p50/p90. Two-piece lognormal; tails remain assumed.",
  dependence: "Reports 5 and 6, dependence sensitivity. Independent maturity draws per channel retain each channel's marginal distribution; other process/accounting dependencies remain.",
  media: "Report 5, media identity critique. Direct fresh L/kg separates media throughput from harvest density. 40–300 L per kg dry cell mass p5–p95 (8–60 L per wet kg at 20% solids) is an illustrative stress range, not an elicited or fitted prior.",
  media_yield: "October 26, 2026 design decision; two independent reviewers argue medium used per kg depends on nutrient yield and is roughly invariant to density. L per kg dry cell mass = 1000 ÷ yield (g dry cells per L of medium consumed). November 7, 2026: p5–p95 widened from 3–25 to 3–30 g/L (median about 9.5). Low end: Pasitka et al. 2024 pilot (1.7 kg wet cells from 110 L, about 3–5 g dry/L) and amino-acid content of real media (DMEM/F12 1.1 g/L, FSF4 and Believer 3.6 g/L, modified CHO 7.2 g/L; GFI amino-acid report, Dec 2025) against Humbird 2021's requirement of about 0.9 g amino acids and 1.2 g glucose per g dry cells. Upper tail: concentrated feeds, as in CE Delft 2021's 8–13 L/kg scenarios (about 15–38 g dry/L), which imply amino-acid concentrations 3–9× those of current media. Not elicited; provisional.",
  physical: "November 7, 2026 (David Reinstein's decision; AI-researched ranges, provisional, pending engineering review). Nutrient floor: with the density model, fresh medium per kg cannot fall below what the nutrients in it can build (1000 ÷ nutrient yield L per kg dry). Recovery losses 1–15% p5–p95 (Negulescu et al. 2023 assume 2%, Brenner et al. 2026 5%; both assumptions, not data). Failed runs per mode: fed-batch 0.5–8% (BioPlan survey: 7.6% total batch failure at ≥1,000 L, 2.3% from contamination; Humbird 2021 cites about 2%), perfusion 2–15% (Pollock, Ho & Farid 2013: about 6% contamination plus 2% filter failure over a 60-day run; Lim et al. 2006: 10% plus fouling), continuous 3–20% (longer runs). Seed train capital as a share of production-train capital: fed-batch 5–25% (Humbird 2021 design: seed reactors 67% of production-reactor cost, about 14% of total capital), perfusion/continuous 1–6% (one inoculation serves a long run). Oxygen cap (opt-in): sustainable dry density 12–60 g/L p5–p95, from maximum oxygen transfer of about 13–25 mmol/L/h in large shear-limited reactors (Humbird 2021; Negulescu et al. 2023) and uptake of about 0.3–0.9 mmol O2 per g dry cells per hour (Humbird; CHO data; no measurements for meat cells).",
  gf: "Report 5, dosage coherence. GF g/kg = fresh L/kg × mg/L / 1000 × regime dose fraction. 0.102 mg/L is the FGF-2 (0.1 mg/L) plus TGF-β (0.002 mg/L) formulation in Humbird 2021 as reproduced in GFI 2023, which the earlier engine also used; 0.4 is a rounded approximation to its cheap/expensive median-dose ratio, not a measured retention estimate. Default since November 9, 2026 (engine 2026-11-09.1): the separate g/kg prior was drawn independently of medium use, so a world could combine little medium with a high GF dose or much medium with a low one. Concentration is a fixed value, not drawn; its uncertainty is not represented.",
  basis: "October 26, 2026 design decision (David Reinstein). Cost per wet kg is not a stable unit, so the primary basis is kg dry cell mass, with cost per kg protein (÷ protein share) and a chicken-meat equivalent (× target solids) alongside; the earlier wet-basis output is available with cost_basis \"wet\". 0.20 solids, used to convert wet-basis sources, built-in priors and plant capacity, matches the 80%-water reference in the CM_01 question; 0.275 is the midpoint of the 25–30% placeholder; 0.65 protein share of dry cell mass is an unverified placeholder. Recovery losses are modeled separately since November 7, 2026 (include_losses).",
  hybrid: "October 29, 2026 design decision (David Reinstein). Products will not be made entirely of cultivated cells, so the reader-facing comparison is a hybrid product: 25% cultivated cells at chicken-meat moisture plus 75% plant-based ingredients at $3/kg (ingredient cost only; forming, packaging and margins excluded). There is no consensus inclusion rate: GOOD Meat 3 (Singapore, 2024) is 3% cells, and hybrids are usually described as 20–50% non-meat. 25% and $3/kg were the dashboard's existing blend defaults; both are conventions, adjustable on the Advanced page.",
  harvest: "October 26, 2026 design decision. Harvest, washing and dewatering to the standard basis belong inside the estimate. The $2.50–15/kg dry p5–p95 range ($0.50–3.00 per wet kg at 20% solids) is a placeholder until values from the planned process model are available (see docs); off by default.",
  mode_selection: "October 2026 design discussion. Least-cost selection prices each world under every process mode and keeps the cheapest feasible one; fed-batch is the always-feasible fallback. Feasibility defaults 0.70/0.30 reproduce the 20/50/30 weights when modes are strictly ranked; they are not elicited. Noise β > 0 gives P(mode) ∝ cost^(−1/β). Mode-specific failure rates and seed-train capital are modeled since November 7, 2026, and cell-retention filters and their equipment since November 18, 2026 (provisional); reactor-size limits and medium hold tanks are not, so selection may still favor the less fully specified modes.",
  forming: "November 7, 2026 (engine 2026-11-07.2): forming is a cost per kg of final hybrid product, lognormal p5–p95 $0.5–2.5 (2026 dollars), added to the hybrid cost only, not to cell-mass cost. Source: GFI 2021, Plant-based meat: anticipating 2030 production requirements, Tables 3–5 (order-of-magnitude, bottom-up): high-moisture extrusion plants at 70,000 t/yr (capex $91.2M, non-ingredient opex $22.1M/yr) and 7,000 t/yr ($18.2M; $9.5M/yr) imply conversion costs of about $0.49 and $1.70 per kg in 2021 dollars (capex at a 13% capital recovery factor), about $0.6–2.1 in 2026 dollars; miscellaneous opex includes packaging, so these slightly overstate forming alone. Scaffolded whole cuts would cost more and are not represented. The earlier $2–15/kg range had no recorded source and was added per wet kg of cells.",
  maturity: "November 17, 2026 (engine 2026-11-17.1; David Reinstein's decision, flagged by Alex Bates's rebuild). Each world draws one maturity value (Beta, mean = slider × year factor, sd 0.2) and adds k × (maturity − centre) to four technology probabilities (k = 0.25 hydrolysates and cheap growth factors, 0.20 supplemental proteins, 0.30 custom reactors) and subtracts 0.03 × (maturity − centre) from the cost of capital. The centre was 0.5, but at the defaults maturity averages 0.40 (slider 0.5 × 0.8 for 2036), so every probability came out below the value entered (hydrolysates 72.5% instead of 75%). The centre is now 0.40, the maturity at the default settings, so the entered probabilities hold at the defaults (they are for 2036); moving the maturity slider or the target year still shifts them. The year factor and the k values date from February 2026 and have no empirical source; they are not calibrated to observed rates of progress.",
  tech_link: "Moderate (0.3) is the provisional default from December 4, 2026. Numeric values are correlations between underlying Gaussian scores. Changing the number changes how often the technologies succeed together while preserving their individual probabilities at a given maturity. See the technical reference for the evidence and comparison settings.",
  mode_link: "December 4, 2026 (engine 2026-12-04.2; suggested by David Reinstein; provisional). Before this, which process a simulated world used was drawn independently of whether the breakthroughs happened. Now the process draw loads on the same shared factor as the breakthroughs, with the same strength (0.3 by default), in order fed-batch, perfusion, continuous: worlds where the breakthroughs happen are more often continuous or perfusion worlds. Under cheapest-feasible mode selection the same link applies to whether perfusion and continuous culture are feasible. The process weights and feasibility probabilities you enter are unchanged; only how often they coincide with the breakthroughs changes. No source gives this correlation: it is a scenario assumption, like the breakthrough link itself. Because it makes the low-cost end depend more on perfusion and continuous culture, it was added together with the cell-retention costs those processes had not been charged for. Still not modelled for those processes: reactor-size limits and medium hold tanks.",
  retention: "November 18, 2026 (engine 2026-11-18.1; first published in engine 2026-12-04.2; David Reinstein asked for the omission to be fixed; AI-researched ranges, provisional, not reviewed by engineers). Perfusion and continuous culture keep cells in the reactor while medium flows through, which needs cell-retention filters; earlier engines charged nothing for them, so those processes looked too cheap. Consumables: dollars per litre of medium passed through, p5–p95 $0.01–0.50. Low end: Pasitka et al. 2024 supplement, tangential-flow case (24 membranes a year at $16,000 for about 1.07 million kg wet cells, $0.36 per kg wet, about $0.016 per litre at the plant's implied medium use). High end: single-use hollow-fibre (ATF) membranes replaced at every turnaround: Humbird 2021 (1,920 membranes a year at $16,300, $4.53 per kg wet cells, about $0.5–0.6 per litre of perfusate) and Pasitka's ATF case ($9.14 per kg wet, about $0.4 per litre). Both rest on the same vendor price, so they are not independent. Capital: extra installed capital as a fraction of the rest of the plant's capital, p5–p95 0.08–0.50, from retention equipment at about 7% (Pasitka tangential-flow case), 25% (Humbird) and 34% (Pasitka ATF case) of direct plant cost. Not modelled: the 2 m³ reactor-size limit Humbird ties to ATF units, medium hold tanks, and cheaper devices (settlers, centrifuges, reusable ceramic membranes), for which no costed source was found. Charged per litre, so worlds that use more medium pay more. Fed-batch pays neither. Litres per kg in perfusion are the model's own (median about 200 per kg dry, 40 per kg wet), several times Humbird's design (about 7 litres of perfusate per kg wet: 37 per kg dry at this model's 20% solids, 25 at his own 30%). The resulting filter charge in perfusion worlds has a median of about $3.3 per kg wet and a mean of about $8, against $4.53 (Humbird) and $0.36 and $9.14 (Pasitka's two cases); about 40% of perfusion worlds pay more than Humbird's figure. Humbird's figures were re-checked against his journal article and report on December 4, 2026; Pasitka's supplement was not re-checked.",
  reactor: "November 7, 2026: custom (food-grade, aseptic but not cGMP) reactor cost ratio changed from 0.35–0.85 to 0.15–0.55 of pharma-grade (mean 0.35). Humbird 2020 preprint Table 3.1 (Petrides): installed cost of an aseptic non-cGMP 20 m³ vessel is about 0.34 of a cGMP mammalian one (about 0.5 for the vessel alone); sanitary brewing vessels about 0.05, but Humbird argues animal-cell culture must stay aseptic. The low end allows for low-cost custom designs (company claims: Meatly, Vow). Provisional."
});

export function gfPriceRanges(progress) {
  if (!Number.isFinite(progress) || progress < 0 || progress > 100)
    throw new RangeError("GF progress must be between 0 and 100.");
  const factor = Math.pow(0.01, progress / 100);
  return {cheap: [100 * factor, 10000 * factor], expensive: [5000 * factor, 500000 * factor]};
}

// A monotone transform of a standard normal, with separate log scales either side
// of its median. Equal quantiles deliberately allow point masses.
export function threeQuantileTransform(z, p10, p50, p90) {
  validateRange(p10, p90);
  if (!Number.isFinite(p50) || p50 < p10 || p50 > p90)
    throw new RangeError("Require 0 < p10 <= p50 <= p90.");
  const sigma = z < 0 ? Math.log(p50 / p10) / 1.2815515655446004
    : Math.log(p90 / p50) / 1.2815515655446004;
  return Math.exp(Math.log(p50) + sigma * z);
}

function sampleExpertPrior(rng, params, key, n) {
  const lo = params[`ep_${key}_p10`], mid = params[`ep_${key}_p50`], hi = params[`ep_${key}_p90`];
  if (mid == null) return sampleLognormalP10P90(rng, lo, hi, n);
  return Array.from({length: n}, () => threeQuantileTransform(boxMuller(rng), lo, mid, hi));
}

// Retains the Advanced view's existing scenario mapping; not a learning curve.
export function maturityForYear(maturity, year) {
  return maturity * (0.5 + 0.5 * Math.max(0, Math.min(1, (year - 2024) / 20)));
}

function validateRange(lo, hi) {
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo <= 0 || hi < lo)
    throw new RangeError("Uncertainty endpoints must be finite, positive, and ordered (low <= high).");
}

function adjustedAdoption(base, samples, maturity, strength, centre) {
  // The UI's 0% and 100% choices are hard scenario settings.
  if (base === 0 || base === 1) return samples.map(() => base);
  return clip(samples.map((p, i) => p + strength * (maturity[i] - centre)), 0, 1);
}

// Standard normal distribution function and its inverse, for the optional technology link.
function normCdf(z) {
  // Abramowitz & Stegun 7.1.26 on erf; absolute error below 1.5e-7.
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}
function invNorm(p) {
  // Acklam's rational approximation; relative error below 1.2e-9.
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  p = Math.min(Math.max(p, 1e-12), 1 - 1e-12);
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - 0.02425) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// Separate streams keep unrelated draws identical when a component is toggled.
function namedStream(seed, name) {
  let hash = seed >>> 0;
  for (const char of name) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return mulberry32(hash >>> 0);
}

function mulberry32(seed) {
  return function() {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

// ============================================================
// STATISTICAL SAMPLING FUNCTIONS
// ============================================================

// Box-Muller transform for standard normal
function boxMuller(rng) {
  const u1 = 1 - rng();
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// Sample from lognormal given p5 and p95
function sampleLognormalP5P95(rng, p5, p95, n) {
  validateRange(p5, p95);
  const Z_95 = 1.6448536269514722;
  const mu = (Math.log(p5) + Math.log(p95)) / 2;
  const sigma = (Math.log(p95) - Math.log(p5)) / (2 * Z_95);

  const samples = new Array(n);
  for (let i = 0; i < n; i++) {
    samples[i] = Math.exp(mu + sigma * boxMuller(rng));
  }
  return samples;
}

// Like sampleLognormalP5P95 but takes an 80% CI (p10/p90) — matches the beliefs form.
function sampleLognormalP10P90(rng, p10, p90, n) {
  validateRange(p10, p90);
  const Z_90 = 1.2815515655446004;
  const mu = (Math.log(p10) + Math.log(p90)) / 2;
  const sigma = (Math.log(p90) - Math.log(p10)) / (2 * Z_90);
  const samples = new Array(n);
  for (let i = 0; i < n; i++) samples[i] = Math.exp(mu + sigma * boxMuller(rng));
  return samples;
}

// Sample uniform
function sampleUniform(rng, lo, hi, n) {
  const samples = new Array(n);
  for (let i = 0; i < n; i++) {
    samples[i] = lo + (hi - lo) * rng();
  }
  return samples;
}

// Beta distribution parameters from mean/stdev
function betaFromMeanStdev(mean, stdev) {
  let variance = stdev * stdev;
  const maxVar = mean * (1 - mean);
  if (variance <= 0 || variance >= maxVar) {
    stdev = Math.sqrt(maxVar * 0.99);
    variance = stdev * stdev;
  }
  const t = maxVar / variance - 1;
  const a = mean * t;
  const b = (1 - mean) * t;
  return [a, b];
}

// Compute the gamma ratio in log space to avoid underflow near beta boundaries.
function sampleBeta(rng, a, b) {
  const logGamma = shape => shape < 1
    ? Math.log(sampleGamma(rng, shape + 1)) + Math.log(1 - rng()) / shape
    : Math.log(sampleGamma(rng, shape));
  const delta = logGamma(b) - logGamma(a);
  return delta > 0 ? Math.exp(-delta) / (1 + Math.exp(-delta)) : 1 / (1 + Math.exp(delta));
}

// Sample from gamma distribution (Marsaglia and Tsang's method)
function sampleGamma(rng, shape) {
  if (shape < 1) {
    return sampleGamma(rng, shape + 1) * Math.pow(rng(), 1 / shape);
  }

  const d = shape - 1/3;
  const c = 1 / Math.sqrt(9 * d);

  while (true) {
    let x, v;
    do {
      x = boxMuller(rng);
      v = 1 + c * x;
    } while (v <= 0);

    v = v * v * v;
    const u = rng();

    if (u < 1 - 0.0331 * (x * x) * (x * x)) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

// Sample from beta given mean/stdev
function sampleBetaMeanStdev(rng, mean, stdev, n) {
  // Guard: Beta is undefined at the boundaries (mean=0 or mean=1).
  // betaFromMeanStdev returns NaN params → sampleBeta returns NaN →
  // rng() < NaN is always false, silently flipping boolean outcomes.
  // E.g. p_recf_mean=1.0 (slider at 100%) → all treated as expensive GF.
  if (mean <= 0) return new Array(n).fill(0);
  if (mean >= 1) return new Array(n).fill(1);
  if (stdev === 0) return new Array(n).fill(mean);
  const [a, b] = betaFromMeanStdev(mean, stdev);
  const samples = new Array(n);
  for (let i = 0; i < n; i++) {
    samples[i] = sampleBeta(rng, a, b);
  }
  return samples;
}

// Capital Recovery Factor
function crf(wacc, nYears) {
  if (wacc === 0) return 1 / nYears;
  return wacc / -Math.expm1(-nYears * Math.log1p(wacc));
}

// Clip values between min and max
function clip(arr, min, max) {
  return arr.map(v => Math.min(Math.max(v, min), max));
}

// Element-wise operations
function add(a, b) { return a.map((v, i) => v + b[i]); }
function mul(a, b) { return a.map((v, i) => v * b[i]); }
function div(a, b) { return a.map((v, i) => v / b[i]); }
function scale(arr, s) { return arr.map(v => v * s); }

// ============================================================
// MAIN SIMULATION FUNCTION
// ============================================================

const PROCESS_MODES = ["fedbatch", "perfusion", "continuous"];

// One shared standard-normal factor per world; low values are the worlds where breakthroughs happen.
function sharedLinkFactor(n, seed) {
  const lrng = namedStream(seed, "tech-link");
  return Array.from({length: n}, () => boxMuller(lrng));
}

// Correlation between the process-mode score and the shared breakthrough factor (0 = independent).
function modeLinkStrength(params) {
  if (params.tech_link === "maturity" || params.mode_link === "none") return 0;
  return params.mode_link === "tech" ? Number(params.tech_link) : Number(params.mode_link);
}

// "mixture" (baseline) draws each world's process mode from the weights.
// "least_cost" prices every world under each mode and keeps the feasible one
// with the lowest unit cost; the weights are then unused.
function simulate(n, seed, params = {}) {
  params = {...DEFAULT_PARAMS, ...params};
  if (!["mixture", "least_cost"].includes(params.mode_selection))
    throw new RangeError(`Unknown mode_selection: ${params.mode_selection}`);
  for (const key of ["p_feasible_perfusion", "p_feasible_continuous"]) {
    if (!Number.isFinite(params[key]) || params[key] < 0 || params[key] > 1)
      throw new RangeError(`${key} must be between 0 and 1.`);
  }
  if (!Number.isFinite(params.mode_choice_noise) || params.mode_choice_noise < 0)
    throw new RangeError("Mode choice noise must be finite and nonnegative.");
  if (params.mode_link !== "none" && params.mode_link !== "tech") {
    const r = Number(params.mode_link);
    if (params.mode_link === "" || params.mode_link == null || !Number.isFinite(r) || r < 0 || r > 0.95)
      throw new RangeError("mode_link must be \"none\", \"tech\" or a correlation from 0 to 0.95.");
  }
  if (params.mode_selection === "mixture") return simulateDrawnMode(n, seed, params);
  if (params.override_mode_constraints) {
    const r = simulateDrawnMode(n, seed, params);
    r.warnings.push("Least-cost mode selection ignored: process-mode constraints are overridden.");
    return r;
  }
  return selectLeastCostMode(n, seed, params);
}

// The three runs share every named stream, and the process stream pre-draws
// density and media use for all modes, so run k is each world priced under mode k.
// Fed-batch is always feasible. With Gumbel noise of scale β on log cost,
// P(mode k) = c_k^(-1/β) / Σ over feasible j of c_j^(-1/β): the relative-cost
// logit used for technology shares in GCAM. β = 0 is strict least cost.
function selectLeastCostMode(n, seed, params) {
  const runs = PROCESS_MODES.map(mode => simulateDrawnMode(n, seed, {...params,
    ...Object.fromEntries(PROCESS_MODES.map(m => [`p_${m}`, +(m === mode)]))}));
  let rng = namedStream(seed, "mode-feasibility");
  // With a mode link, feasibility loads on the shared breakthrough factor (lower tail = works, as for
  // the technologies); each mode is still feasible in exactly the entered share of worlds.
  const modeLink = modeLinkStrength(params);
  const linkFactor = modeLink > 0 ? sharedLinkFactor(n, seed) : null;
  const works = p => (u, i) => modeLink > 0 && p > 0 && p < 1
    ? normCdf(Math.sqrt(modeLink) * linkFactor[i] + Math.sqrt(1 - modeLink) * invNorm(u)) < p
    : u < p;
  const feasible = [new Array(n).fill(true),
    sampleUniform(rng, 0, 1, n).map(works(params.p_feasible_perfusion)),
    sampleUniform(rng, 0, 1, n).map(works(params.p_feasible_continuous))];
  rng = namedStream(seed, "mode-choice");
  // Drawn at every β so that changing β leaves all other draws unchanged.
  const gumbel = PROCESS_MODES.map(() => sampleUniform(rng, 0, 1, n)
    .map(u => -Math.log(-Math.log(Math.min(Math.max(u, 1e-12), 1 - 1e-12)))));
  const beta = params.mode_choice_noise;
  const chosen = new Array(n);
  let binding = 0, notCheapestFeasible = 0;
  for (let i = 0; i < n; i++) {
    let best = 0, bestScore = Infinity, cheapest = 0, cheapestAny = 0;
    for (let k = 0; k < PROCESS_MODES.length; k++) {
      const cost = runs[k].unit_cost[i];
      if (cost < runs[cheapestAny].unit_cost[i]) cheapestAny = k;
      if (!feasible[k][i]) continue;
      if (cost < runs[cheapest].unit_cost[i]) cheapest = k;
      const score = Math.log(cost) - beta * gumbel[k][i];
      if (score < bestScore) { bestScore = score; best = k; }
    }
    chosen[i] = best;
    if (!feasible[cheapestAny][i]) binding++;
    if (best !== cheapest) notCheapestFeasible++;
  }
  const out = {...runs[0]};
  for (const [key, value] of Object.entries(runs[0])) {
    if (Array.isArray(value) && value.length === n) out[key] = value.map((_, i) => runs[chosen[i]][key][i]);
  }
  const share = k => chosen.filter(c => c === k).length / n;
  return {...out,
    effective_params: params,
    warnings: [...new Set(runs.flatMap(r => r.warnings))],
    mode_is_override: false,
    // Per-run diagnostics would describe one mode's run, not the chosen mix.
    nutrient_floor_binding_share: null, oxygen_limited_share: null,
    pct_fedbatch: share(0), pct_perfusion: share(1), pct_continuous: share(2),
    mode_selection_stats: {
      feasible_share: Object.fromEntries(PROCESS_MODES.map((m, k) => [m, feasible[k].filter(Boolean).length / n])),
      // Worlds whose cheapest mode overall is infeasible, so feasibility decides the choice.
      feasibility_binding_share: binding / n,
      // Worlds where decision noise picks a feasible mode other than the cheapest.
      not_cheapest_feasible_share: notCheapestFeasible / n
    }};
}

function simulateDrawnMode(n, seed, params) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError("Sample count must be a positive integer.");
  for (const key of ["maturity_mean", "maturity_centre", "uptime_mean", "p_hydro_mean", "p_recfactors_mean", "p_supp_protein_mean"]) {
    if (!Number.isFinite(params[key]) || params[key] < 0 || params[key] > 1)
      throw new RangeError(`${key} must be between 0 and 1.`);
  }
  if (params.uptime_mean === 0) throw new RangeError("Positive utilization is required for a cost per kg.");
  if (!Number.isFinite(params.gf_progress) || params.gf_progress < 0 || params.gf_progress > 100)
    throw new RangeError("GF progress must be between 0 and 100.");
  validateRange(params.asset_life_lo, params.asset_life_hi);
  for (const [key, choices] of Object.entries({dependence_mode: ["shared", "independent_maturity"], media_use_model: ["density", "direct", "yield"], gf_dose_model: ["per_kg", "media_linked"], cost_basis: ["dry", "wet"], medium_choice: ["cheapest", "hydrolysate"]})) {
    if (!choices.includes(params[key])) throw new RangeError(`Unknown ${key}: ${params[key]}`);
  }
  if (params.tech_link !== "maturity") {
    const r = Number(params.tech_link);
    if (params.tech_link === "" || params.tech_link == null || !Number.isFinite(r) || r < 0 || r > 0.95)
      throw new RangeError("tech_link must be \"maturity\" or a correlation from 0 to 0.95.");
  }
  validateRange(params.fresh_media_p5, params.fresh_media_p95);
  for (const key of ["solids_fraction", "target_solids_fraction", "protein_fraction_of_solids"]) {
    if (!Number.isFinite(params[key]) || params[key] <= 0 || params[key] > 1)
      throw new RangeError(`${key} must be above 0 and at most 1.`);
  }
  if (!Number.isFinite(params.cell_inclusion_rate) || params.cell_inclusion_rate <= 0 || params.cell_inclusion_rate > 1)
    throw new RangeError("cell_inclusion_rate must be above 0 and at most 1.");
  if (!Number.isFinite(params.filler_cost) || params.filler_cost < 0)
    throw new RangeError("filler_cost must be zero or more.");
  if (params.include_downstream) validateRange(params.forming_p5, params.forming_p95);
  if (params.include_harvest_dewater) validateRange(params.harvest_dewater_p5, params.harvest_dewater_p95);
  if (params.media_use_model === "yield" || params.nutrient_floor) validateRange(params.nutrient_yield_p5, params.nutrient_yield_p95);
  if (params.include_losses) {
    for (const key of ["recovery_loss", "failure_fedbatch", "failure_perfusion", "failure_continuous"]) {
      validateRange(params[`${key}_p5`], params[`${key}_p95`]);
      if (params[`${key}_p95`] >= 1) throw new RangeError(`${key} must be below 1.`);
    }
  }
  if (params.include_seed_train) for (const key of ["seed_fedbatch", "seed_long_run"]) validateRange(params[`${key}_p5`], params[`${key}_p95`]);
  validateRange(params.max_density_o2_p5, params.max_density_o2_p95);
  if (params.include_retention) for (const key of ["retention_per_L", "retention_capex"]) validateRange(params[`${key}_p5`], params[`${key}_p95`]);
  if (!Number.isFinite(params.gf_concentration_mg_L) || params.gf_concentration_mg_L < 0
      || !Number.isFinite(params.gf_cheap_dose_fraction) || params.gf_cheap_dose_fraction < 0 || params.gf_cheap_dose_fraction > 1)
    throw new RangeError("GF concentration must be nonnegative and dose fraction between 0 and 1.");
  for (const key of ["media", "gf", "density"]) {
    const lo = params[`ep_${key}_p10`], mid = params[`ep_${key}_p50`], hi = params[`ep_${key}_p90`];
    if ([lo, mid, hi].every(v => v == null)) continue;
    validateRange(lo, hi);
    if (mid != null) threeQuantileTransform(0, lo, mid, hi);
  }
  // The calculation below runs per kg of wet biomass at solids fraction s, as the
  // engine always has, so random streams and wet-basis priors are untouched. Dry
  // inputs enter through these conversions; outputs are converted back at the end.
  const s = params.solids_fraction;
  const dryToWetDensity = arr => arr.map(v => v / s);      // g dry/L → g wet/L
  const dryToWetPerKg = arr => arr.map(v => v * s);        // per kg dry → per kg wet
  const warnings = [];
  const modeKeys = ["p_fedbatch", "p_perfusion", "p_continuous"];
  if (modeKeys.some(k => !Number.isFinite(params[k]) || params[k] < 0))
    throw new RangeError("Process weights must be finite and nonnegative.");
  if (modeKeys.every(k => params[k] === 0)) {
    modeKeys.forEach(k => { params[k] = DEFAULT_PARAMS[k]; });
    warnings.push("All process weights were zero; using 20% fed-batch, 50% perfusion, 30% continuous.");
  }
  let rng = namedStream(seed, "maturity");

  // Latent maturity factor
  const maturityDraw = sampleBetaMeanStdev(rng, params.maturity_mean, 0.20, n);
  // Numeric technology links use one shared standard-normal factor per world.
  const techLink = params.tech_link === "maturity" ? null : Number(params.tech_link);
  const linkFactor = techLink == null ? null : sharedLinkFactor(n, seed);
  const maturityFromNormal = z => Math.min(1, Math.max(0, params.maturity_mean + 0.20 * z));
  // Breakthrough success uses the lower tail of the score, so reverse its common
  // component for maturity, where a higher value improves financing and equipment costs.
  const maturity = techLink == null ? maturityDraw : linkFactor.map(z => maturityFromNormal(-z));
  // Yes/no technology draw. Without the link: u < the maturity-adjusted probability (unchanged).
  // With it: a Gaussian copula on the same uniform u, compared with the entered probability (plus the
  // maturity slider's deterministic shift), so each technology works in exactly that share of worlds.
  const techWorks = (u, adjusted, entered, strength, i) => {
    if (techLink == null) return u < adjusted;
    if (entered === 0 || entered === 1) return u < entered;
    const target = Math.min(1, Math.max(0, entered + strength * (params.maturity_mean - params.maturity_centre)));
    return normCdf(Math.sqrt(techLink) * linkFactor[i] + Math.sqrt(1 - techLink) * invNorm(u)) < target;
  };
  // Independent maturity channels keep the selected maturity distribution for finance
  // and equipment. A numeric technology link still governs the breakthrough outcomes.
  const maturityChannel = name => {
    if (params.dependence_mode === "shared") return maturity;
    const channelRng = namedStream(seed, `maturity-${name}`);
    return techLink == null
      ? sampleBetaMeanStdev(channelRng, params.maturity_mean, 0.20, n)
      : Array.from({length: n}, () => maturityFromNormal(boxMuller(channelRng)));
  };
  const hydroMaturity = techLink == null ? maturityChannel("hydro") : maturity;
  const gfMaturity = techLink == null ? maturityChannel("gf") : maturity;
  const suppMaturity = techLink == null ? maturityChannel("supp") : maturity;
  const financeMaturity = maturityChannel("finance"), equipmentMaturity = maturityChannel("equipment");

  rng = namedStream(seed, "scale");
  // Scale and uptime
  const plant_kta = sampleLognormalP5P95(rng, params.plant_kta_p5, params.plant_kta_p95, n);
  const uptime = sampleBetaMeanStdev(rng, params.uptime_mean, 0.05, n);
  const nameplate_kgpy = scale(plant_kta, 1e6);
  const output_kgpy = mul(nameplate_kgpy, uptime);

  rng = namedStream(seed, "adoption");
  // Adoption probabilities (maturity-adjusted)
  let p_hydro = sampleBetaMeanStdev(rng, params.p_hydro_mean, 0.10, n);
  p_hydro = adjustedAdoption(params.p_hydro_mean, p_hydro, hydroMaturity, 0.25, params.maturity_centre);

  let p_recf = sampleBetaMeanStdev(rng, params.p_recfactors_mean, 0.15, n);
  p_recf = adjustedAdoption(params.p_recfactors_mean, p_recf, gfMaturity, 0.25, params.maturity_centre);

  // Bernoulli draws for adoption
  const is_hydro = p_hydro.map((p, i) => techWorks(rng(), p, params.p_hydro_mean, 0.25, i));
  const is_recf_cheap = p_recf.map((p, i) => techWorks(rng(), p, params.p_recfactors_mean, 0.25, i));

  rng = namedStream(seed, "process");
  // Mode-specific scenario distributions are soft priors, not feasibility bounds.
  // cycle_days is an effective biomass replacement time; continuous processes
  // still need a mechanistic productivity/bleed-rate model.
  const cycle_days = sampleLognormalP5P95(rng, 0.5, 5.0, n);

  let density_gL, media_turnover, mode_labels;
  if (params.override_mode_constraints) {
    // Expert override: use manually specified density and turnover ranges directly.
    density_gL = dryToWetDensity(sampleLognormalP5P95(rng, params.density_gL_p5, params.density_gL_p95, n));
    media_turnover = sampleLognormalP5P95(rng, params.media_turnover_p5, params.media_turnover_p95, n);
    mode_labels = new Array(n).fill("override");
  } else {
    // Default: sample process mode per run, then draw density and turnover from that
    // mode's range. Pre-generate all six arrays (vectorized) for performance.
    const p_total = params.p_fedbatch + params.p_perfusion + params.p_continuous;
    const p0  = params.p_fedbatch / p_total;
    const p01 = p0 + params.p_perfusion / p_total;
    // Densities in g dry cells/L: the earlier wet ranges (5–30, 30–150, 50–200 g/L)
    // converted at 20% solids. Fixed, so the dry densities do not move with solids_fraction.
    const d_fb = dryToWetDensity(sampleLognormalP5P95(rng, 1, 6, n));    // Fed-batch density
    const d_pf = dryToWetDensity(sampleLognormalP5P95(rng, 6, 30, n));   // Perfusion density
    const d_ct = dryToWetDensity(sampleLognormalP5P95(rng, 10, 40, n));  // Continuous density
    const t_fb = sampleLognormalP5P95(rng, 1.0, 2.0, n); // Fed-batch media-use multiplier
    const t_pf = sampleLognormalP5P95(rng, 1.0, 5.0, n); // Perfusion media-use multiplier
    const t_ct = sampleLognormalP5P95(rng, 0.5, 3.0, n); // Continuous media-use multiplier
    const mode_rand = sampleUniform(rng, 0, 1, n);
    // With a mode link, the mode score loads on the shared breakthrough factor: worlds where the
    // breakthroughs happen (low factor) get a high score, so more of them are continuous or perfusion.
    // The score stays uniform, so each mode keeps exactly its entered weight.
    const modeLink = modeLinkStrength(params);
    const mode_score = modeLink > 0
      ? mode_rand.map((u, i) => normCdf(-Math.sqrt(modeLink) * linkFactor[i] + Math.sqrt(1 - modeLink) * invNorm(u)))
      : mode_rand;
    mode_labels = mode_score.map(r => r < p0 ? "fedbatch" : r < p01 ? "perfusion" : "continuous");
    density_gL    = mode_labels.map((m, i) =>
      m === "fedbatch" ? d_fb[i] : m === "perfusion" ? d_pf[i] : d_ct[i]);
    media_turnover = mode_labels.map((m, i) =>
      m === "fedbatch" ? t_fb[i] : m === "perfusion" ? t_pf[i] : t_ct[i]);
  }

  rng = namedStream(seed, "density-override");
  // Expert prior override: cell density — must precede L_per_kg so CAPEX also sees it
  if (params.ep_density_p10 != null) {
    density_gL = dryToWetDensity(sampleExpertPrior(rng, params, "density", n));
  }

  // Oxygen-transfer cap (opt-in): sustainable dry density is limited by how much oxygen
  // a large reactor can supply. Always drawn, so the share of worlds above it is reported.
  const max_density_o2 = dryToWetDensity(sampleLognormalP5P95(namedStream(seed, "oxygen-cap"),
    params.max_density_o2_p5, params.max_density_o2_p95, n));
  const oxygen_limited = density_gL.map((d, i) => d > max_density_o2[i]);
  if (params.oxygen_cap) density_gL = density_gL.map((d, i) => Math.min(d, max_density_o2[i]));

  // "yield": medium consumed per kg follows from how much dry cell mass the nutrients
  // in a litre support, independent of how concentrated the cells are at harvest.
  // With the density model, nutrient_floor uses the same draw as a lower bound.
  const useYield = params.media_use_model === "yield" || (params.media_use_model === "density" && params.nutrient_floor);
  const nutrient_yield = useYield
    ? sampleLognormalP5P95(namedStream(seed, "nutrient-yield"), params.nutrient_yield_p5, params.nutrient_yield_p95, n)
    : null;
  const L_nutrient = useYield ? nutrient_yield.map(y => 1000 * s / y) : null;
  // L_per_kg here is per kg wet biomass; the dry figure is returned.
  const L_density = mul(div(density_gL.map(_ => 1000), density_gL), media_turnover);
  const L_per_kg = params.media_use_model === "direct"
    ? dryToWetPerKg(sampleLognormalP5P95(namedStream(seed, "fresh-media"), params.fresh_media_p5, params.fresh_media_p95, n))
    : params.media_use_model === "yield"
    ? L_nutrient
    : params.nutrient_floor ? L_density.map((l, i) => Math.max(l, L_nutrient[i])) : L_density;
  const nutrient_floor_binding = params.media_use_model === "density" && params.nutrient_floor
    ? L_density.filter((l, i) => l < L_nutrient[i]).length / n : null;

  rng = namedStream(seed, "media");
  // Media cost ($/L of basal media, including vitamins/minerals/trace salts,
  // excluding growth factors and supplemental recombinant proteins)
  // Basal micronutrients (vitamins, minerals, trace salts) are NOT modeled as a
  // separate line item — O'Neill et al. (2021) note vitamin sourcing is a "less
  // pressing issue" and required minerals can be obtained relatively inexpensively,
  // so they are rolled into media $/L alongside amino acids and glucose.
  // Hydrolysate-based: $0.20-1.20/L (O'Neill et al. 2021; Humbird 2021 hydrolysate estimate)
  const media_cost_hydro = sampleLognormalP5P95(rng, 0.2, 1.2, n);
  // Pharma-grade: $0.50-2.50/L — REVISED downward from $1.00-4.00
  // Rationale: GFI amino acid supply chain report (Dec 2025), based on real supplier quotes,
  // found Humbird's amino acid prices overestimated by 2-10x. Since amino acids are the
  // dominant basal media cost component (~60-80%), this substantially lowers the pharma range.
  // Previous range ($1-4) was anchored on Humbird's Table 3.4 values.
  const media_cost_pharma = sampleLognormalP5P95(rng, 0.5, 2.5, n);
  // Where hydrolysates exist the plant buys whichever medium is cheaper (default since 2026-11-17.1;
  // "hydrolysate" is the earlier rule: always hydrolysate medium when it exists, even if dearer).
  const media_cost_L = is_hydro.map((h, i) => !h ? media_cost_pharma[i]
    : params.medium_choice === "cheapest" ? Math.min(media_cost_hydro[i], media_cost_pharma[i]) : media_cost_hydro[i]);
  const cost_media = mul(L_per_kg, media_cost_L);

  rng = namedStream(seed, "growth-factors");
  // Recombinant growth factors (FGF-2, IGF-1, TGF-β, etc.)
  // CRITICAL: Literature shows GFs can be 55-95% of media cost at current prices
  // Current prices: FGF-2 ~$50,000/g, TGF-β up to $1M/g
  // Target prices: $1-10/g with scaled recombinant production

  // Quantity (g/kg meat) — derived from cited medium concentrations × media-use assumptions.
  // Humbird formulation reproduced in GFI 2023 recombinant-protein report:
  //   FGF 1.0e-4 g/L, TGFβ 2.0e-6 g/L → true-GF total ≈ 1.02e-4 g/L.
  // Efficient future scenarios in GFI 2023 assume ≈8–13 L media/kg product;
  // less-optimized processes may use up to ~60 L/kg (matching our L_per_kg range).
  //   0.102 mg/L × 8 L/kg  ≈ 0.00082 g/kg
  //   0.102 mg/L × 13 L/kg ≈ 0.00133 g/kg
  //   0.102 mg/L × 60 L/kg ≈ 0.00612 g/kg
  // Pasitka et al. (2024) ACF TEA implies ≈0.00187 g GF/kg wet biomass — inside this band.
  // Previous ranges (0.0001–0.02 g/kg) were too broad on both tails; tightened below.
  // Expensive regime: Humbird formulation across the full media-use range (no breakthrough).
  const g_recf_exp = sampleLognormalP5P95(rng, 1e-3, 6e-3, n);
  // Cheap regime: breakthrough technologies (thermostable FGF2-G3, autocrine lines,
  // recycling systems, polyphenol substitution) reduce effective per-kg usage ~3×.
  const g_recf_cheap = sampleLognormalP5P95(rng, 5e-4, 2e-3, n);
  const g_recf = is_recf_cheap.map((c, i) => params.gf_dose_model === "media_linked"
    ? L_per_kg[i] * params.gf_concentration_mg_L / 1000 * (c ? params.gf_cheap_dose_fraction : 1)
    : c ? g_recf_cheap[i] : g_recf_exp[i]);

  // Price ($/g) - Scaled by gf_progress parameter (0-100%)
  // At 0% progress: current prices ($5k-500k expensive, $100-10k cheap)
  // At 100% progress: target prices ($50-5k expensive, $1-100 cheap)
  const priceRanges = gfPriceRanges(params.gf_progress);

  // Interpolate price ranges based on progress
  // Cheap scenario: $100-10,000 at 0% → $1-100 at 100%
  const [cheap_p5, cheap_p95] = priceRanges.cheap;
  const price_recf_cheap = sampleLognormalP5P95(rng, cheap_p5, cheap_p95, n);

  // Expensive scenario: $5,000-500,000 at 0% → $50-5,000 at 100%
  const [exp_p5, exp_p95] = priceRanges.expensive;
  const price_recf_exp = sampleLognormalP5P95(rng, exp_p5, exp_p95, n);

  const price_recf = is_recf_cheap.map((c, i) => c ? price_recf_cheap[i] : price_recf_exp[i]);
  const cost_recf = mul(g_recf, price_recf);

  rng = namedStream(seed, "supplemental-proteins");
  // Supplemental recombinant proteins: albumin, transferrin, insulin
  // These are distinct from growth factors (FGF/IGF/TGF-β) — they are grouped separately for
  // cost accounting; insulin also has signalling functions. GFI 2024 supply-chain
  // analysis projects albumin alone to be 96.6% of anticipated recombinant protein
  // production volume for CM. Cost depends on whether food-grade production at scale
  // (recombinant albumin from yeast, etc.) replaces pharma-grade sourcing.
  // Cheap regime: food-grade recombinant at scale → p5=$0.03/kg, p95=$0.60/kg cell mass
  // Exp. regime:  pharma-grade → p5=$0.50/kg, p95=$4.00/kg cell mass
  let p_supp = sampleBetaMeanStdev(rng, params.p_supp_protein_mean, 0.12, n);
  p_supp = adjustedAdoption(params.p_supp_protein_mean, p_supp, suppMaturity, 0.20, params.maturity_centre);
  const is_supp_cheap = p_supp.map((p, i) => techWorks(rng(), p, params.p_supp_protein_mean, 0.20, i));
  const supp_cheap_cost = sampleLognormalP5P95(rng, 0.03, 0.60, n);
  const supp_exp_cost   = sampleLognormalP5P95(rng, 0.50, 4.00, n);
  let cost_supp_protein = is_supp_cheap.map((c, i) => c ? supp_cheap_cost[i] : supp_exp_cost[i]);

  rng = namedStream(seed, "other-variable");
  // Other variable costs (utilities, consumables, small-molecule additives)
  // Reduced from p5=0.5/p95=5.0 — supplemental proteins now have their own term above
  const other_var = sampleLognormalP5P95(rng, 0.30, 3.0, n);

  rng = namedStream(seed, "bundled-media");
  // Bundled media override (advanced full-view mode): replaces the separable basal+GF
  // structure with a single complete-medium $/L figure, matching the convention used in
  // sources that explicitly quote complete medium, including all proteins.
  // Independent component streams preserve other costs across accounting switches.
  let cost_media_eff = cost_media;
  let cost_recf_eff = cost_recf;
  let media_cost_L_eff = media_cost_L;
  if (params.bundled_media) {
    const complete_media_L = sampleLognormalP5P95(rng, params.bundled_media_p5, params.bundled_media_p95, n);
    cost_media_eff  = mul(L_per_kg, complete_media_L);
    cost_recf_eff   = new Array(n).fill(0);
    cost_supp_protein = new Array(n).fill(0);
    media_cost_L_eff = complete_media_L;
  }

  // In bundled mode a media override means complete medium; no separate proteins.
  // These bypass the regime-switching logic and express direct beliefs in $/kg dry cell mass.
  if (params.ep_media_p10 != null) {
    rng = namedStream(seed, "media-override");
    cost_media_eff = dryToWetPerKg(sampleExpertPrior(rng, params, "media", n));
  }
  if (params.bundled_media && params.ep_gf_p10 && params.ep_gf_p90)
    warnings.push("Separate growth-factor override ignored: complete medium already includes all proteins.");
  if (!params.bundled_media && params.ep_gf_p10 != null) {
    rng = namedStream(seed, "gf-override");
    cost_recf_eff = dryToWetPerKg(sampleExpertPrior(rng, params, "gf", n));
  }
  if (params.media_use_model !== "density" && params.ep_media_p10 != null)
    warnings.push("Direct media cost prior overrides fresh L/kg for media cost; fresh L/kg still affects media-linked GF dosage when active.");
  if (params.gf_dose_model === "media_linked" && (params.bundled_media || params.ep_gf_p10 != null))
    warnings.push("Media-linked GF dosage has no cost effect: complete medium or a direct GF cost prior takes precedence.");

  // Cell retention (perfusion and continuous culture only; see REVIEW_PROVENANCE.retention).
  // Its own random stream, so switching it on or off leaves every other draw unchanged.
  // An expert override of density or mode constraints is treated as perfusion, as for failed runs.
  const retentionRng = namedStream(seed, "retention");
  const retention_per_L = sampleLognormalP5P95(retentionRng, params.retention_per_L_p5, params.retention_per_L_p95, n);
  const retention_capex_share = sampleLognormalP5P95(retentionRng, params.retention_capex_p5, params.retention_capex_p95, n);
  const retains = mode_labels.map(m => params.include_retention && m !== "fedbatch");
  // Filter replacement, per kg wet biomass: litres of medium passed through × dollars per litre.
  const retention_perkg = retains.map((on, i) => on ? L_per_kg[i] * retention_per_L[i] : 0);

  // VOC total: media + growth factors + supplemental proteins + other
  const voc = add(add(add(cost_media_eff, cost_recf_eff), cost_supp_protein), other_var);

  rng = namedStream(seed, "cdmo");
  // CDMO mode: replace CAPEX + Fixed OPEX with a contract toll fee ($/kg)
  // The toll covers the CDMO's amortized capital, labor, overhead, and margin.
  // VOC (media, GFs) remain as direct company costs.
  let cdmo_toll_perkg = new Array(n).fill(0);
  if (params.cdmo_mode) {
    cdmo_toll_perkg = dryToWetPerKg(sampleLognormalP5P95(rng, params.cdmo_toll_p5, params.cdmo_toll_p95, n));
  }

  rng = namedStream(seed, "finance");
  // CAPEX calculation (skipped in CDMO mode — CDMO bears the capital)
  let capex_perkg = new Array(n).fill(0);
  let seed_share_out = new Array(n).fill(0);
  // Pre-allocate WACC and asset-life sample arrays so they exist for the
  // tornado chart even when CAPEX is excluded (in those cases they're
  // sampled here purely for the sensitivity export, with no cost effect).
  let wacc_samples_out = sampleLognormalP5P95(rng, params.wacc_p5, params.wacc_p95, n);
  wacc_samples_out = clip(wacc_samples_out.map((w, i) => w - 0.03 * (financeMaturity[i] - params.maturity_centre)), 0.03, 1);
  let asset_life_samples_out = sampleUniform(rng, params.asset_life_lo, params.asset_life_hi, n);
  if (!params.cdmo_mode && params.include_capex) {
    rng = namedStream(seed, "capex");
    const prod_kg_L_day = div(scale(density_gL, 1/1000), cycle_days);
    const total_working_volume_L = div(nameplate_kgpy, scale(prod_kg_L_day, 365));
    const reactor_cost_L_pharma = sampleLognormalP5P95(rng, 50, 500, n);
    // Food-grade (aseptic, not cGMP) ÷ pharma-grade installed cost; see REVIEW_PROVENANCE.reactor.
    const custom_ratio = sampleUniform(rng, 0.15, 0.55, n);
    let custom_share = sampleBetaMeanStdev(rng, 0.55, 0.15, n);
    custom_share = clip(add(custom_share, scale(equipmentMaturity.map(m => m - params.maturity_centre), 0.30)), 0, 1);

    const reactor_cost_L_avg = reactor_cost_L_pharma.map((p, i) =>
      p * (custom_share[i] * custom_ratio[i] + (1 - custom_share[i]))
    );

    const capex_s = sampleUniform(rng, 0.6, 0.9, n);
    const plant_factor = sampleLognormalP5P95(rng, 1.5, 3.5, n);
    const V_ref = 1e6;

    // Seed train: extra capital as a share of the production train; long runs share
    // one seed train across many reactor-days, so the share is smaller.
    const seedRng = namedStream(seed, "seed-train");
    const seed_fb = sampleLognormalP5P95(seedRng, params.seed_fedbatch_p5, params.seed_fedbatch_p95, n);
    const seed_long = sampleLognormalP5P95(seedRng, params.seed_long_run_p5, params.seed_long_run_p95, n);
    const seed_share = mode_labels.map((m, i) => !params.include_seed_train ? 0 : m === "fedbatch" ? seed_fb[i] : seed_long[i]);
    seed_share_out = seed_share;

    const capex_total = reactor_cost_L_avg.map((r, i) =>
      r * total_working_volume_L[i] * Math.pow(total_working_volume_L[i] / V_ref, capex_s[i] - 1) * plant_factor[i]
        * (1 + seed_share[i]) * (retains[i] ? 1 + retention_capex_share[i] : 1)
    );

    // Re-use the pre-sampled wacc/asset_life so the tornado chart has access
    // to the realized values regardless of CAPEX inclusion.
    const wacc = wacc_samples_out;
    const asset_life = asset_life_samples_out;
    const crf_val = wacc.map((w, i) => crf(w, asset_life[i]));

    capex_perkg = capex_total.map((c, i) => (c * crf_val[i]) / output_kgpy[i]);
  }

  rng = namedStream(seed, "fixed");
  // Fixed OPEX calculation (skipped in CDMO mode — CDMO bears overhead)
  let fixed_perkg = new Array(n).fill(0);
  if (!params.cdmo_mode && params.include_fixed_opex) {
    const ref_output = 20e6 * 0.9;
    const fixed_perkg_ref = sampleUniform(rng, 1.0, 6.0, n);
    const fixed_annual_ref = scale(fixed_perkg_ref, ref_output);
    const fixed_scale = sampleUniform(rng, 0.6, 1.0, n);

    const fixed_annual = fixed_annual_ref.map((f, i) =>
      f * Math.pow(nameplate_kgpy[i] / 20e6, fixed_scale[i])
    );
    fixed_perkg = div(fixed_annual, output_kgpy);
  }

  rng = namedStream(seed, "downstream");
  // Forming per kg of final hybrid product (see REVIEW_PROVENANCE.forming). It is not
  // part of the cell-mass cost, so it is added to the hybrid cost below, not here.
  const forming_per_kg_product = params.include_downstream
    ? sampleLognormalP5P95(rng, params.forming_p5, params.forming_p95, n)
    : new Array(n).fill(0);
  const downstream_perkg = new Array(n).fill(0);
  if (params.include_downstream && params.cost_basis === "wet")
    warnings.push("Forming is a cost per kg of final product; on the wet cell-mass basis it is not added.");

  rng = namedStream(seed, "harvest-dewater");
  // Harvest, washing and dewatering to the standard basis: inside the estimate,
  // unlike forming/texturization above. Placeholder range; see REVIEW_PROVENANCE.harvest.
  let harvest_perkg = new Array(n).fill(0);
  if (params.include_harvest_dewater) {
    harvest_perkg = dryToWetPerKg(sampleLognormalP5P95(rng, params.harvest_dewater_p5, params.harvest_dewater_p95, n));
  }

  // Recovery losses and failed runs: inputs, capacity and overhead are spent on biomass
  // that is never delivered, so each in-house cost per delivered kg rises by
  // 1 / ((1 − recovery loss) × (1 − failure share)). A CDMO toll is per delivered kg and
  // forming is downstream, so neither is scaled.
  const lossRng = namedStream(seed, "losses");
  const recovery_loss = sampleLognormalP5P95(lossRng, params.recovery_loss_p5, params.recovery_loss_p95, n);
  const fail_fb = sampleLognormalP5P95(lossRng, params.failure_fedbatch_p5, params.failure_fedbatch_p95, n);
  const fail_pf = sampleLognormalP5P95(lossRng, params.failure_perfusion_p5, params.failure_perfusion_p95, n);
  const fail_ct = sampleLognormalP5P95(lossRng, params.failure_continuous_p5, params.failure_continuous_p95, n);
  // An expert override of density or mode constraints uses the perfusion range.
  const failure = mode_labels.map((m, i) => m === "fedbatch" ? fail_fb[i] : m === "continuous" ? fail_ct[i] : fail_pf[i]);
  const loss_factor = params.include_losses
    ? recovery_loss.map((r, i) => 1 / ((1 - Math.min(r, 0.9)) * (1 - Math.min(failure[i], 0.9))))
    : new Array(n).fill(1);
  if (params.include_losses) {
    // Direct $/kg expert priors are taken as all-in costs per delivered kg.
    if (params.ep_media_p10 == null) cost_media_eff = mul(cost_media_eff, loss_factor);
    if (params.ep_gf_p10 == null) cost_recf_eff = mul(cost_recf_eff, loss_factor);
    cost_supp_protein = mul(cost_supp_protein, loss_factor);
    capex_perkg = mul(capex_perkg, loss_factor);
    fixed_perkg = mul(fixed_perkg, loss_factor);
    harvest_perkg = mul(harvest_perkg, loss_factor);
  }
  // Retention filters are a consumable: reported inside "other variable costs" (so the cost lines
  // still add up everywhere) and separately as cost_retention.
  const retention_eff = mul(retention_perkg, loss_factor);
  const other_var_eff = add(mul(other_var, loss_factor), retention_eff);
  const voc_eff = add(add(add(cost_media_eff, cost_recf_eff), cost_supp_protein), other_var_eff);

  // Total unit cost per kg wet biomass at solids fraction s
  const unit_cost_wet = add(add(add(add(add(voc_eff, capex_perkg), fixed_perkg), cdmo_toll_perkg), downstream_perkg), harvest_perkg);
  // Reported per-kg quantities: per kg dry cell mass (default) or per wet kg. A fixed
  // rescaling, so least-cost mode selection on unit_cost is unaffected by the basis.
  const out = params.cost_basis === "dry" ? 1 / s : 1;
  const unit_cost_dry = scale(unit_cost_wet, 1 / s);
  // A kg of chicken-meat equivalent holds target_solids_fraction kg dry mass.
  const unit_cost_meat_equiv = scale(unit_cost_dry, params.target_solids_fraction);
  // A kg of hybrid product: cell_inclusion_rate kg of cells at meat moisture plus filler.
  const unit_cost_hybrid = unit_cost_meat_equiv.map((c, i) =>
    c * params.cell_inclusion_rate + params.filler_cost * (1 - params.cell_inclusion_rate) + forming_per_kg_product[i]);

  return {
    unit_cost: scale(unit_cost_wet, out),
    model_version: MODEL_VERSION,
    seed, sample_count: n,
    provenance: REVIEW_PROVENANCE,
    effective_params: params,
    warnings,
    cost_media: scale(cost_media_eff, out),
    cost_recf: scale(cost_recf_eff, out),
    cost_supp_protein: scale(cost_supp_protein, out),
    cost_other_var: scale(other_var_eff, out),
    // Part of cost_other_var: cell-retention filters (perfusion and continuous culture only).
    cost_retention: scale(retention_eff, out),
    retention_per_L_samples: retention_per_L,
    retention_capex_share_samples: retains.map((on, i) => on ? retention_capex_share[i] : 0),
    cost_capex: scale(capex_perkg, out),
    cost_fixed: scale(fixed_perkg, out),
    cost_cdmo_toll: scale(cdmo_toll_perkg, out),
    // Zero since 2026-11-07.2: forming is per kg of product (forming_per_kg_product).
    cost_downstream: scale(downstream_perkg, out),
    forming_per_kg_product,
    cost_harvest: scale(harvest_perkg, out),
    unit_cost_dry, unit_cost_wet, unit_cost_meat_equiv, unit_cost_hybrid,
    unit_cost_protein: scale(unit_cost_dry, 1 / params.protein_fraction_of_solids),
    // Thresholds and chicken comparisons: hybrid product on the dry basis, wet cost on the wet basis.
    threshold_cost: params.cost_basis === "dry" ? unit_cost_hybrid : unit_cost_wet,
    basis: {cost_basis: params.cost_basis, solids_fraction: s,
      target_solids_fraction: params.target_solids_fraction, protein_fraction_of_solids: params.protein_fraction_of_solids,
      cell_inclusion_rate: params.cell_inclusion_rate, filler_cost: params.filler_cost},
    pct_hydro: is_hydro.filter(x => x).length / n,
    pct_recf_cheap: is_recf_cheap.filter(x => x).length / n,
    // Process mode realized shares — stored as scalars (not the full 30k string array)
    // to keep OJS reactive graph lightweight
    mode_is_override: mode_labels[0] === "override",
    pct_fedbatch:  mode_labels.filter(m => m === "fedbatch").length  / n,
    pct_perfusion: mode_labels.filter(m => m === "perfusion").length / n,
    pct_continuous: mode_labels.filter(m => m === "continuous").length / n,
    mode_selection_stats: null,
    // Input parameters for sensitivity analysis
    maturity_samples: maturity,
    mode_samples: mode_labels,
    density_samples: scale(density_gL, s),  // g dry cells per litre
    media_turnover_samples: media_turnover,
    L_per_kg_samples: scale(L_per_kg, out),
    nutrient_yield_samples: nutrient_yield,
    // Physical-consistency diagnostics and draws (November 7, 2026)
    loss_factor_samples: loss_factor,
    recovery_loss_samples: recovery_loss,
    failure_samples: failure,
    seed_share_samples: seed_share_out,
    // Share of worlds where the nutrient floor sets medium use (density model only),
    // and share whose drawn density exceeds the oxygen limit (capped only if oxygen_cap).
    nutrient_floor_binding_share: nutrient_floor_binding,
    oxygen_limited_share: oxygen_limited.filter(Boolean).length / n,
    media_cost_L_samples: media_cost_L_eff,
    is_hydro_samples: is_hydro.map(x => x ? 1 : 0),
    is_recf_cheap_samples: is_recf_cheap.map(x => x ? 1 : 0),
    g_recf_samples: scale(g_recf, out),
    price_recf_samples: price_recf,
    plant_kta_samples: plant_kta,
    uptime_samples: uptime,
    cycle_days_samples: cycle_days,
    wacc_samples: wacc_samples_out,
    asset_life_samples: asset_life_samples_out
  };
}

// Statistical helpers
function quantile(arr, q) {
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = (sorted.length - 1) * q;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

function mean(arr) {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

// Conditional-mean dollar swing.
// Signed $/kg difference between mean(uc) among samples where `paramArr`
// is in its top tail and mean(uc) among samples where it is in its bottom tail.
// Sign: positive → parameter increases cost; negative → decreases cost.
// This is an association statistic under the joint sampling distribution —
// it honors latent-variable propagation (e.g. maturity → hydrolysate adoption)
// but can overlap across correlated parameters and should not be summed.
function conditionalSwing(paramArr, uc, tailFrac = 0.10) {
  const n = paramArr.length;
  if (paramArr.every(v => v === paramArr[0])) return 0;
  const paired = paramArr.map((p, i) => [p, uc[i]]).sort((a, b) => a[0] - b[0]);
  const tailCount = Math.max(1, Math.floor(n * tailFrac));
  let loSum = 0, hiSum = 0;
  for (let i = 0; i < tailCount; i++) loSum += paired[i][1];
  for (let i = n - tailCount; i < n; i++) hiSum += paired[i][1];
  return (hiSum - loSum) / tailCount; // $/kg, signed
}

// Spearman rank correlation coefficient (retained for reference; not currently plotted)
function spearmanCorr(x, y) {
  const n = x.length;

  // Rank function (handles ties with average rank)
  function rank(arr) {
    const sorted = arr.map((v, i) => ({v, i})).sort((a, b) => a.v - b.v);
    const ranks = new Array(n);
    let i = 0;
    while (i < n) {
      let j = i;
      while (j < n - 1 && sorted[j + 1].v === sorted[j].v) j++;
      const avgRank = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) ranks[sorted[k].i] = avgRank;
      i = j + 1;
    }
    return ranks;
  }

  const rx = rank(x);
  const ry = rank(y);

  // Pearson correlation of ranks
  const meanRx = mean(rx);
  const meanRy = mean(ry);

  let num = 0, denX = 0, denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = rx[i] - meanRx;
    const dy = ry[i] - meanRy;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  return num / Math.sqrt(denX * denY);
}
export {simulate, quantile, mean, conditionalSwing, spearmanCorr, crf, sampleBetaMeanStdev, sampleLognormalP5P95, mulberry32};
