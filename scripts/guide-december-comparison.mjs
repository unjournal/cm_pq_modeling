// Rebuild the historical comparison with Node from the repo root.
// node scripts/guide-december-comparison.mjs > dashboard/guide-december-comparison.json
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {simulate, MODEL_VERSION} from '../dashboard/cost-model.mjs';

const audit = JSON.parse(readFileSync(new URL('../docs/model-audit-2026-12-04-engine-2.json', import.meta.url)));
const engine = readFileSync(new URL('../dashboard/cost-model.mjs', import.meta.url));
assert.equal(MODEL_VERSION, audit.model_version);
assert.equal(createHash('sha256').update(engine).digest('hex'), audit.engine_sha256);
const {n, seed, default_parameters: defaults} = audit;
const target = 10;
function below(include_retention, mode_link) {
  const result = simulate(n, seed, {...defaults, include_retention, mode_link});
  assert.equal(result.threshold_cost.length, n);
  assert.equal(result.basis.cost_basis, 'dry');
  assert.equal(result.basis.cell_inclusion_rate, defaults.cell_inclusion_rate);
  return result.threshold_cost.filter(x => x < target).length;
}
console.log(JSON.stringify({
  engine: MODEL_VERSION, n, seed, target,
  cellShare: defaults.cell_inclusion_rate,
  before: below(false, 'none'),
  filters: below(true, 'none'),
  both: below(true, 'tech')
}, null, 2));
