# CLAUDE.md

This file provides guidance to Claude Code when working with this repository.

## Repository Overview

This is The Unjournal's modeling repository for **cultured meat pivotal questions** — analyzing techno-economic assessments (TEAs) to inform research prioritization and forecasting.

**Live Dashboard**: https://unjournal.github.io/cm_pq_modeling/

**GitHub Repo**: https://github.com/unjournal/cm_pq_modeling (public)

## Key Context

- **Domain**: Cultured meat / cellular agriculture cost modeling
- **Goal**: Synthesize TEA research to answer pivotal questions about cultured meat feasibility and cost trajectories
- **Outputs**: Parameter estimates, cost models, Metaculus questions, evaluator guidance
- **Target Year**: 2036 cost projections

## Repository Structure

```
cm_pq_modeling/
├── dashboard/           # Interactive Quarto + OJS dashboard
│   ├── index.qmd        # Main dashboard with Monte Carlo simulation (OJS)
│   ├── learn.qmd        # Educational content: how cultured meat is made
│   ├── docs.qmd         # Technical reference: formulas and parameters
│   ├── sensitivity.qmd  # Sensitivity methods: tornado caveats and alternatives, live
│   ├── sensitivity-methods.mjs  # Estimators shared by index.qmd, sensitivity.qmd, tests, scripts
│   ├── about.qmd        # About page
│   ├── styles.css       # Custom styling
│   ├── _quarto.yml      # Quarto project config
│   └── model.py         # Standalone Python model (reference, not used by dashboard)
├── models/              # Model code versions
│   ├── cm_cost_v0.2.squiggle  # Squiggle version of cost model
│   └── README.md        # Parameter guide for evaluators
├── docs/                # Documentation and evaluations
│   ├── Cultivated Meat Model Eval.md  # Collaborative evaluation document
│   └── ChatGPT-Critique of Cultivated Meat Model.md
├── .github/workflows/
│   └── deploy.yml       # GitHub Actions for Pages deployment
├── .private/            # Local-only private content (gitignored)
└── .gitignore
```

## Dashboard Technology Stack

### Current calculation engine (September 2026)

- `dashboard/cost-model.mjs` is the shared, versioned engine for both browser views. The Python and Squiggle files are historical and are not equivalent current implementations.
- Run `node --test tests/cost-model.test.mjs` before shipping calculation changes. Tests cover accounting, utilization, paired comparisons, probability boundaries, and the actual Simple/Advanced parameter adapters.
- Run `node scripts/model-audit.mjs` for default and process-scenario results, multiple seeds, effective parameters, and the engine SHA-256.
- September 17 alternatives and responses: `dashboard/review-response-2026-09.qmd`. Run `node scripts/review-robustness.mjs` for structural alternatives and sample-size/seed checks; regenerate `dashboard/review-2026-09-17-audit.json` after engine changes.
- `dashboard/model-controls.mjs` shares custom-prior validation between views. Optional p50 preserves all three quantiles; blank p50 retains the two-endpoint fit. Advanced structural controls are opt-in and provisional; Simple fixes baseline structures. Keep new settings and valid priors in URL state and exports.
- In OJS, import the module using `new URL("./cost-model.mjs", window.location.href).href`; a bare relative dynamic import resolves against the Quarto runtime directory instead of the page.
- The scientific review is `dashboard/review-2026-09.qmd`. Keep `docs.qmd` and `limits.qmd` synchronized with implementation changes.
- Sensitivity methods (September 18, 2026): `dashboard/sensitivity-methods.mjs` holds the displayed-input list and activity rules for the tornado chart (imported by `index.qmd`), plus the alternative estimators used by `dashboard/sensitivity.qmd` (tail contrasts with standard errors, conditional profiles, η²/expected width after learning one input, rank regression, one-at-a-time interventions, nearest-neighbour Shapley effects) and the Advanced-page URL-state adapter. Run `node --test tests/sensitivity-methods.test.mjs`; the adapter test executes the real `simParams` cell in `index.qmd`, so page and adapter cannot drift silently. `node scripts/sensitivity-shapley.mjs > dashboard/sensitivity-shapley-2026-09.json` regenerates the offline Shapley table (about a minute); rerun it after engine changes. The tornado heading keeps the `#sensitivity-analysis-tornado-chart` anchor; workshop-site pages link to it.
- Threshold profile (October 26, 2026): `thresholdProfile(result, threshold)` in `sensitivity-methods.mjs` compares draws under a cost threshold with all draws (input medians and 10th/90th percentiles, binary shares, mean components, warning under 300 draws). `sensitivity.qmd` Section 4 shows it for $10/$25/$50, plus a structure check (density-derived vs direct medium, with and without downstream) using paired draws. Its prose quotes default-scenario numbers (2.7% under $10; 589 of 805 lost under the direct rule); update them after engine changes. `scripts/model-audit.mjs` records the $10 profile; snapshot in `docs/model-audit-2026-10-26.json`. The main page's cautions have the `#output-cautions` anchor.
- Target and basis (decided by David, October 26, 2026): unconditional, hypothetical cost of a large nth-of-a-kind plant with 2036 technology, best available plant, 2026 US dollars, no retail prices (`limits.qmd#estimand`). CM_01 A1 on the workshop site is also unconditional but production-weighted and in 2025 dollars; don't blur the two. Since engine `2026-10-26.4` the default `cost_basis` is `"dry"`: `unit_cost` and all `cost_*`, `L_per_kg_samples`, `g_recf_samples` are per kg dry cell mass; density inputs/samples are g dry/L; user $/kg inputs (toll, ep_media/ep_gf priors), direct L/kg and harvest ranges are per kg dry. Internally the engine still computes per wet kg at `solids_fraction` (0.20) and converts at the edges, so `cost_basis: "wet"` reproduces the old results to ~1e-15 and dry × 0.20 = wet draw for draw. `threshold_cost` (since engine `2026-10-29.1`: hybrid product = dry × `target_solids_fraction` × `cell_inclusion_rate` + `filler_cost` × (1 − rate), or wet cost on the wet basis) is what thresholds, `thresholdProfile` and "below" statistics use; also `unit_cost_dry/_wet/_meat_equiv/_hybrid/_protein` and `basis`. `scripts/review-robustness.mjs` is pinned to the wet basis because the September pages quote its numbers. `include_harvest_dewater` (off) is a placeholder inside the estimate; `include_downstream` is forming/texturization, outside it. `media_use_model: "yield"`: L per kg dry = 1000 / yield (g dry cells per L). Prose in `sensitivity.qmd`, `docs.qmd` and the index callouts quotes default numbers (median $213/kg dry, $16.90 hybrid, $58.60 all-cell meat-equivalent; 1.0% / 23.6% / 67.2% under $5 / $10 / $25 hybrid; 247 of 306 under-$5 draws lost under the direct rule); update them after engine changes. Snapshot: `docs/model-audit-2026-10-29.json`.
- Process-mode selection (October 26, 2026): `mode_selection: "mixture"` (default) draws the mode from the weights; `"least_cost"` runs the engine once per mode with the same seed, keeps each world's cheapest feasible mode (fed-batch always feasible; `p_feasible_perfusion`, `p_feasible_continuous`), and `mode_choice_noise` β > 0 makes the choice a logit in cost. Controls live in `structuralControl`; method and caveats in `docs.qmd#least-cost-mode-selection`. It costs three engine runs.
- Physical consistency (engine `2026-11-07.1`, David's decision; provisional, NOT yet reviewed by engineers): `nutrient_floor` (on; density-rule medium per kg ≥ 1000/nutrient yield, yield 3–30 g dry/L), `include_losses` (on; recovery loss 1–15% and mode-specific failed-run shares divide in-house costs per delivered kg; CDMO toll and direct $/kg expert priors not scaled), `include_seed_train` (on; capital × (1 + seed share), fed-batch 5–25%, long runs 1–6%), `oxygen_cap` (off; caps dry density at 12–60 g/L, `oxygen_limited_share` reported). Custom reactor ratio 0.15–0.55 (was 0.35–0.85). Defaults: median $276/kg dry, $21.25 hybrid; 0.1% / 11.6% / 58.2% under $5 / $10 / $25 hybrid. Sources and decomposition: `docs.qmd#physical-consistency`; snapshot `docs/model-audit-2026-11-07.json`. `scripts/review-robustness.mjs` pins these pieces off so September figures stay comparable. Sensitivity-page prose figures (noise, threshold profile, structure check, practical reading) and the wholesale-chicken counts in docs and limits were recomputed for `2026-11-07.2` on 9 November 2026 with `node scripts/sensitivity-prose-figures.mjs`; rerun it after engine changes. With the floor, the default is the costliest medium rule (direct and yield rules give about twice the under-$10 share). Forming (engine `2026-11-07.2`): `include_downstream` (off) adds `forming_per_kg_product`, lognormal $0.5–2.5 per kg of hybrid product (GFI 2021 extrusion-plant Tables 4–5), to `unit_cost_hybrid` only; `cost_downstream` is now always zero and not in cell-mass cost. With it on (engine `2026-11-09.1`): median hybrid $23.39, 7.3% under $10.
- GF dose linked to medium use (engine `2026-11-09.1`, correction after the AI-analysis-errors audit): default `gf_dose_model: "media_linked"` (g/kg = L/kg × `gf_concentration_mg_L` 0.102 / 1000 × 0.4 if cheap GFs); `"per_kg"` is the old independent prior. Defaults now: median $289/kg dry (p10/p90 $105/$1,167), $22.11 hybrid; 0.14% / 12.0% / 55.6% / 80.0% under $5 / $10 / $25 / $50 hybrid (2026-11-07.2: $276, p90 $920, $21.25; 11.6% / 58.2% / 84.0%). `displayedInputs` drops `g_recf` under media_linked (derived, not drawn). Snapshot `docs/model-audit-2026-11-09.json`; corrections logged at `review-response-2026-09.qmd#corrections-2026-11-09`. `review-robustness.mjs` also pins `gf_dose_model: "per_kg"`; its JSON was last generated under 2026-10-29.1 and is left as is because the September pages quote it.
- Engine `2026-11-17.1` (November 17, 2026; David's decisions, both found by Alex Bates): `medium_choice: "cheapest"` (where hydrolysates exist the plant buys the cheaper of the two media; `"hydrolysate"` is the old rule) and `maturity_centre: 0.40` (the maturity nudge is measured from the default-settings average, so entered technology probabilities hold at the defaults; was 0.5). Defaults now: median \$270/kg dry, \$20.78 hybrid; 0.15% / 13.4% / 58.3% / 81.5% under \$5 / \$10 / \$25 / \$50 hybrid. Snapshot `docs/model-audit-2026-11-17.json`. `review-robustness.mjs` and the OLD rows of `compare-bates-rebuild.mjs` pin the two old settings. The prose figures in `sensitivity.qmd` were recomputed for this engine on the same day with `node scripts/sensitivity-prose-figures.mjs` (by a Sonnet subagent, spot-checked), and the Shapley JSON was regenerated. Same day, pages only (no engine change): the target year no longer scales maturity (`maturityForYear(slider, 2036)` in `index.qmd` simParams, `simple.qmd` and the adapter in `sensitivity-methods.mjs`), because technology probabilities are entered "by the target year" and scaling again counted time twice; the year now only labels the scenario and default results are unchanged. Open issue David raised: the maturity link strengths (k) have no source and need calibration; background research is in `docs/maturity-link-calibration-research-2026-11.md` (AI-written, unreviewed). Still pending, waiting on Alex: a recycling cost for medium-use multipliers below 1, all inputs per kg dry, operating-cost split, perfusion membranes.
- Technology breakthrough link (engine `2026-12-04.1`): David chose `tech_link: "0.3"` as the default. Numeric settings use a Gaussian copula on hydrolysates, cheap growth factors and supplemental proteins. The original weak link remains `tech_link: "maturity"`. Shared maturity now uses the opposite sign of the common score because breakthrough success is in its lower tail. Independent maturity channels keep the numeric link among breakthroughs and separate the financing and equipment draws. See `dashboard/docs.qmd#technology-breakthrough-dependence` for research and elicitation ranges, `dashboard/guide.qmd#breakthrough-links` for scenario comparisons, and `docs/model-audit-2026-12-04.json` for the 30,000-draw audit. Advanced share links in `dashboard/index.qmd` combine section fragments and URL state and explicitly record the technology link.
- Plain-language guide (November 17, 2026): `dashboard/guide.qmd` (Learn menu, "Start here") gives the cost as five numbers (litres of medium per kg × (medium price + growth-factor cost per litre) + running costs + capital charge), a table of price lines in dry / all-cell / hybrid terms, what is and isn't checked, and a DRAFT shorter list of expert questions built on the five numbers (`#shorter-questions`; a possibility for discussion, not adopted: do not describe it as the plan or let it replace the existing questions until David says so). Its numbers come from `node scripts/five-drivers.mjs 1000000 42 > dashboard/five-drivers-2026-11-17.json`; rerun after engine changes (about 2 minutes; it also computes the running-cost-and-capital floor, what lies behind each number, single-process runs, the link scenarios and a 10%-cell hybrid column). The hybrid baseline of 25% cells is a convention David wants stated prominently, with the 10% version shown beside it. David asked for page text in full sentences with terms defined and no shorthand, and for changes that don't add clutter.
- Plain-language guide shortened (December 31, 2026, at David's request): `dashboard/guide.qmd` now opens with links to the quick overview (highlighted) and the main model, then a *Key numbers* table at 25% and 10% cells; most detail sits in folds, and the old section anchors still work. The *Key numbers* table and a few figures in the text are typed in so they show without scripts. After any change to the engine defaults, run `node --test tests/guide-key-numbers.test.mjs` and update what it reports. David's page comments (December 30) ask for italics instead of bold, tooltips for definitions, the cell share stated beside every hybrid cost, and no "pay for the plant" wording.
- Alex Bates's rebuild (November 17, 2026): his step-structured rebuild of this model is hosted in two versions built by `scripts/host-bates-rebuild.mjs` (edit the script, not the HTML): `dashboard/alt/bates-rebuild-v0.9.7-as-shared.html` (typeface only) and `dashboard/alt/bates-rebuild-v0.9.7.html` ("first-pass edits": our host notes, explanations, and minor wording/label/display changes listed as EDITS in the script). Only style, layout, wording and explanation changes on his pages; substantive model changes need Alex's consent (David, 17 Nov 2026). (Hypothes.is on both; unmodified original and his literature review .docx in `models/bates-rebuild-2026-11/`), with notes, comparison and suggestions at `dashboard/bates-rebuild.qmd` (navbar "Alt. model (Bates)"). The review is a Google Doc in the contact@ Drive "pivotal questions" folder, link-commentable: https://docs.google.com/document/d/1yjP2WTf3bWa_OjaTolOXJXydQDxH4ZsbcXMPOdrz2mo/edit. Alex asked that this model stay the master copy. His engine reproduces `cost-model.mjs` 2026-11-09.1 draw for draw under `fromLegacy()` + `ORIGINAL_DECISIONS`; `node scripts/compare-bates-rebuild.mjs 1000000 42 > dashboard/bates-rebuild-comparison-2026-11-17.json` (about 4 min) attributes the differences one change at a time, and the notes page reads every number from that JSON via OJS. Rerun it after engine changes. Not yet adopted here: hydrolysate only when cheaper, medium-use multiplier floor 1, maturity nudge centred on its mean, all inputs per kg dry (solids fraction cancels); proposed as forks: scale-economy cap, fixed cost tied to capital, nutrient-mass medium cost.
- Dry and hybrid product side by side (David, October 28 and 29, 2026): products will not be made entirely of cells, so the number beside every dry cost is a hybrid product: `cell_inclusion_rate` 0.25 of cells at chicken-meat moisture (`target_solids_fraction` 0.275, a fixed convention) plus plant-based filler at `filler_cost` $3/kg. No consensus inclusion rate exists; 25% is a convention. Threshold cards are $5/$10/$25/$50 hybrid (wet basis: $10–$100) and give the dry equivalent; the main $/kg charts carry a top axis in hybrid dollars. The Advanced sidebar's *Hybrid product* sliders keep the URL names `blending_share` and `filler_cost`; the old blend toggle is gone. Wording and axis come from `hybridNote`, `hybridLabel`, `hybridCost`, `hybridToDry`, `formatMeatEquivalent` and `hybridAxes` in `model-controls.mjs` (tested in `cost-model.test.mjs`). The workshop site (`UJ_PQ_data_beliefs_project/cm-workshop`) uses the same convention. Build tooltip nodes per card: a DOM node reused across cards ends up only in the last one. The page's Tippy script moves `title` attributes into tooltips, so a missing `title` in the DOM is expected.
- Rendering locally: `quarto` fails with "Bad CPU type" because its launcher finds the Intel bash first; run it with `env PATH=/bin:/usr/bin:/opt/homebrew/bin:/usr/local/bin:/Applications/quarto/bin quarto render ...`. CI renders `_site` on deploy, so local `_site` changes need not be committed.
- Denis O'Sullivan's spreadsheet TEA (November 24, 2026): a bottom-up, deterministic workbook (`Cultured_Chicken_TEA_DOS_v1.xlsx`; six cases = Today/Future × fed-batch/perfusion/continuous; private copy in `.private/osullivan-tea/`, not in the repo). `scripts/osullivan-tea.mjs` ports its formulas (stops if the six totals stop matching the workbook), reproduces its ±25% sensitivity table, splits the Today→Future fall among input groups (Shapley on log cost), and places each case in the main model's distributions: `node scripts/osullivan-tea.mjs 300000 42 > dashboard/osullivan-tea-2026-11-24.json` (under a minute; rerun after engine changes). Notes page `dashboard/osullivan-tea.qmd` (navbar "Alt. models", renamed from "Alt. model (Bates)") reads every number from that JSON. Links inside OJS `html` templates must use `.html`, not `.qmd` (Quarto does not rewrite them). Published 25 Nov 2026 at David's request, labelled work in progress (Denis calls the workbook an error-prone first draft; the reply asking his OK was sent the same day). The JSON was generated against the committed engine `2026-11-17.2`, not the uncommitted `2026-11-18.1` in the working tree; when engine `2026-11-18.1` (cell-retention filters) is committed, rerun the script, and the page's filter sentence switches automatically (`main_model.charges_filters`); also restore the "filter costs" item in section 6 and links to `drivers.qmd` once that page is published. Findings: his Today cases ($228–373 per kg dry) sit near the main model's median; his Future cases ($15–34) are below nearly all its worlds, mostly because he prices nutrients by weight (medium $6–7 per kg dry against about $139) and has low itemised running costs. Suggested for the main model, not adopted: nutrient-weight medium pricing, itemised running costs and capital, a doubling-time chain tying density to cycle time.
- Headline reporting (David's decision, 2 December 2026; on the pages 4 December): the Results Summary on `index.qmd` and the Results section on `simple.qmd` lead with the chance of falling below \$5/\$10/\$25/\$50 per kg of hybrid product and below wholesale chicken, then the same at 10%, 25% and 50% cells, then the 5th and 25th percentiles and the median, and a sentence on the 95th percentile. No "optimistic"/"pessimistic" labels. Numbers come from `dashboard/headline-results.mjs` (tested in `tests/headline-results.test.mjs`; listed under `resources` in `_quarto.yml`, or the import 404s). The old threshold cards further down `index.qmd` are now a pointer; the `#probability-thresholds` anchor stays.
- Filter costs and process link (engine `2026-12-04.2`, David's decision 4 December 2026; both provisional): `include_retention` (on) charges perfusion and continuous culture for cell-retention filters (\$0.01–0.50 per litre of medium, inside `cost_other_var` and reported as `cost_retention`) and their equipment (capital × (1 + 8–50%)); fed-batch pays neither. `mode_link: "tech"` (default) makes the process draw, and under least-cost selection the feasibility draws, share the breakthrough factor at the `tech_link` strength; `"none"` is the old independent draw; no effect under `tech_link: "maturity"`. Mode weights stay exact. With both off the engine reproduces `2026-12-04.1` draw for draw. Defaults now (seed 42, 30,000 draws): median \$299/kg dry, \$22.79 hybrid; 0.08% / 10.8% / 54.0% / 78.6% under \$5 / \$10 / \$25 / \$50 hybrid (2026-12-04.1: \$269, \$20.71; 0.18% / 14.0% / 58.5% / 81.8%). Method, sources, known weaknesses and the step table: `dashboard/docs.qmd#cell-retention`; snapshot `docs/model-audit-2026-12-04-engine-2.json`. David asked that every mention of this update flags the filter costs and that their limits carry an asterisk note (same supplier price in both sources; Pasitka's supplement not re-checked; reactor-size limits and medium hold tanks not modelled); keep that note wherever the filter costs are described. Follow-up owed: get the filter ranges reviewed (Alex Bates, Denis O'Sullivan or Katharina Brenner) and re-check Pasitka's supplement. `review-robustness.mjs` and the OLD rows of `compare-bates-rebuild.mjs` pin `include_retention: false`. Prose examples in `sensitivity.qmd` and the older paragraphs of `docs.qmd` are labelled with the engine they were computed under (mostly `2026-11-17.1`) and were not recomputed. `dashboard/drivers.qmd`, `dashboard/real-drivers-2026-11-18.json` and `scripts/real-drivers.mjs` are an unpublished draft from 18 November and are not in the site.
- Nameplate capacity sets installed volume and annual overhead; actual output includes utilization. Complete medium includes all proteins once. Keep component random streams stable for paired scenario comparisons.
- These are scenario distributions in mixed source-year dollars, not a calibrated forecast.

### Quarto + Observable JS (OJS)
- **Quarto**: Document/website generator (v1.6+)
- **Observable JS (OJS)**: Reactive JavaScript for interactive visualizations
- **No server required**: Fully static hosting on GitHub Pages

The dashboard was migrated from Shinylive (Python via WebAssembly) to OJS in Feb 2026 to resolve service worker path issues that caused 404 errors for Python wheel files.

### Key Dashboard Features
- Monte Carlo simulation (30,000 samples)
- Interactive parameter sliders with explanatory accordions
- Multiple visualization tabs (distributions, breakdown, CDF, sensitivity)
- Hypothesis integration for inline comments
- Model structure toggles (include/exclude CAPEX, Fixed OPEX, Downstream)
- Target year slider (2026-2050) affecting technology adoption probabilities

### Dashboard Code Structure
The main app is embedded in `dashboard/index.qmd` using OJS code blocks (`{ojs}`). Key sections:
1. **Model functions**: `simulate()`, sampling functions, CRF calculation (pure JavaScript)
2. **UI definition**: OJS inputs (`Inputs.range()`, `Inputs.toggle()`, etc.)
3. **Reactive calculations**: OJS reactive cells auto-update on input changes
4. **Visualizations**: Plot.js for histograms, CDFs, and bar charts

## Deployment

### GitHub Pages (Current)
- Workflow: `.github/workflows/deploy.yml`
- Triggers on push to `main` when `dashboard/**` changes
- URL: https://unjournal.github.io/cm_pq_modeling/

### Build Requirements
```yaml
- Quarto 1.6.40+
```

No Python dependencies are required for the dashboard — all simulation logic runs in JavaScript via OJS.

### Historical Note: Shinylive Migration

The dashboard originally used Shinylive (Python via WebAssembly) but was migrated to OJS in Feb 2026 due to persistent service worker issues causing 404 errors for wheel files. The OJS implementation is simpler, faster to load, and requires no Python dependencies.

## Model Details

### Cost Components
1. **Variable Operating Costs (VOC)**:
   - Media (amino acids, glucose, vitamins)
   - Micronutrients (minerals, trace elements)
   - Recombinant growth factors
   - Other VOC (utilities, consumables)

2. **Capital Costs (CAPEX)**:
   - Bioreactor costs (pharma vs custom)
   - Plant factor multiplier
   - Annualized via Capital Recovery Factor (CRF)

3. **Fixed Operating Costs**:
   - Labor, maintenance, overhead
   - Scales with plant capacity

### Key Parameters
| Parameter | Distribution | Description |
|-----------|--------------|-------------|
| Plant capacity | Lognormal | kTA/year production |
| Maturity | Beta(mean, 0.20) | Industry maturity factor 0-1 |
| Technology adoption | Beta + Bernoulli | P(hydrolysates), P(food-grade), P(cheap factors) |
| WACC | Lognormal | Weighted average cost of capital |
| Cell density | Lognormal | g/L at harvest |

### Maturity Correlation
The model uses a latent "maturity" factor that correlates:
- Technology adoption rates
- Reactor costs (custom vs pharma)
- Financing costs (WACC)

This prevents unrealistic scenarios where technology succeeds but financing remains difficult.

## Related Resources

- **Squiggle Model**: https://squigglehub.org/models/Unjournal-modelingPQs/cultured_meat_improved_by_squiggle_improve
- **Pivotal Questions**: https://globalimpact.gitbook.io/the-unjournal-project-and-communication-space/pivotal-questions
- **UC Davis ACBM Calculator**: https://acbmcostcalculator.ucdavis.edu/
- **The Unjournal**: https://unjournal.org

## Related Repositories (PQ Ecosystem)

This repo is part of a multi-repo Pivotal Questions ecosystem:

- **PQ Workshops** (`~/githubs/unjournal-gitbook-knowledge-comms/pivotal-questions/`) — Workshop sites for beliefs elicitation across wellbeing, CM, and plant-based topics. The CM workshop (`cm-workshop/`) uses this model's outputs and links to this dashboard. Live at [uj-cm-workshop.netlify.app](https://uj-cm-workshop.netlify.app).
- **UJ Metaculus Automation** (`~/githubs/UJ_metaculus_automation/`) — API client for Metaculus forecasting data; PQ codes (CM_01, CM_03, CM_10, CM_11) map to Metaculus questions.
- **Coda Org** (`~/githubs/coda_org_unjournal/`) — Source of truth for PQ operationalizations and research tables. CM-specific data in `coda_content/hub_internal/cell_cultured_meat_cost_price_pq_canvas-*.md` and related CSVs.
- **PQ Landing Page**: https://info.unjournal.org/pivotal-questions.html (in `unjournal-gitbook-knowledge-comms/landing-pages/`)

## Data Sources

- Published TEA papers (Risner et al. 2021, Humbird 2021, CE Delft)
- Extracted cost parameters from evaluations
- Metaculus question data
- Good Food Institute industry reports

## Typical Tasks

- Extracting and harmonizing cost parameters from TEA papers
- Building/updating cost models (Python in dashboard, Squiggle for quick iteration)
- Drafting Metaculus questions with clear resolution criteria
- Generating summaries for evaluators
- Updating dashboard visualizations

## Review & Feedback Workflow

### Hypothesis Integration
The dashboard includes [Hypothesis](https://hypothes.is/) for inline annotations. Reviewers can comment directly on specific text, and comments are fetched via:
```bash
curl "https://api.hypothes.is/api/search?wildcard_uri=https://unjournal.github.io/cm_pq_modeling/*"
```

### Model Review Report
A detailed technical review report is maintained at `.private/model_review_report.md` (gitignored). This report:
- Summarizes the model architecture and equations
- Tracks Hypothesis comment resolution status
- Lists areas for external review (prioritized)
- Provides parameter summary table

Use this report when seeking external feedback or preparing for evaluator review.

### Documentation Structure
- **index.qmd**: Interactive sliders with inline `<details>` explanations
- **docs.qmd**: Technical reference with equations, parameter definitions, and methodology
- **learn.qmd**: Educational content for non-technical readers

When updating the model, ensure docs.qmd stays synchronized with code changes.

## Sensitivity Considerations

- Private meeting transcripts stored in `.private/` (gitignored)
- Model review reports stored in `.private/` (gitignored)
- Some working documents may reference specific evaluator feedback — apply standard Unjournal confidentiality rules
- Draft Metaculus questions should be reviewed before public posting
- The repo is PUBLIC - do not commit sensitive content

## Commands Reference

```bash
# Local development
cd dashboard
quarto preview              # Start local server with hot reload

# Build
quarto render               # Build static site to _site/

# Deploy (automatic via GitHub Actions on push to main)
git push origin main        # Triggers deploy workflow
```

## Scheduled Jobs

| Schedule | Script | Log |
|----------|--------|-----|
| Every 30 min, 10 AM–11 PM | `.private/check_hypothesis_comments.py` | `/tmp/cm_hypothesis_check.log` |

Checks for new Hypothesis annotations on the live dashboard and logs/notifies. Script is gitignored (local-only private content).
