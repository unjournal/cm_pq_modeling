import test from 'node:test';
import assert from 'node:assert/strict';
import {histogram} from '../dashboard/distribution.mjs';
import {simulate, quantile, DEFAULT_PARAMS} from '../dashboard/cost-model.mjs';

test('zoom keeps exactly the cheaper half, including ties at the median', () => {
  const costs = [4, 2, 2, 5, 1, 2];
  const {n, max, bins} = histogram(costs, 0.5, 2);
  assert.equal(n, 3);
  assert.equal(max, 2);
  assert.deepEqual(bins.map(b => b.n), [0, 3]);
  assert.deepEqual(costs, [4, 2, 2, 5, 1, 2]);
});

test('bins count each draw once, including the rightmost edge', () => {
  const {bins} = histogram([4, 2, 1, 0, 3], 1, 4);
  assert.deepEqual(bins.map(b => b.n), [1, 1, 1, 2]);
});

test('both views use the original percentiles and preserve the full sample', () => {
  const {unit_cost} = simulate(30000, 42, {...DEFAULT_PARAMS});
  const original = unit_cost.slice();
  for (const [fraction, count] of [[0.5, 32], [0.98, 64]]) {
    const {bins, n, max} = histogram(unit_cost, fraction, count);
    assert.equal(max, quantile(original, fraction));
    assert.equal(n, fraction * original.length);
    assert.equal(bins.reduce((total, b) => total + b.n, 0), n);
    for (const [i,b] of bins.entries()) {
      assert.equal(b.n, original.filter(x => x >= b.lo && (i === count - 1 ? x <= b.hi : x < b.hi)).length);
    }
  }
  assert.deepEqual(original, unit_cost);
});
