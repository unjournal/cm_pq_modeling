import {simulate, MODEL_VERSION, maturityForYear} from '../cost-model.mjs';
import {advancedUrlStateToParams} from '../sensitivity-methods.mjs';
import {headlineSummary, formatPercentage, INCLUSION_RATES} from '../headline-results.mjs';
import {CHICKEN_WHOLESALE} from '../model-controls.mjs';

const $ = selector => document.querySelector(selector);
const dollars = value => '$' + value.toFixed(2);
const number = value => value.toLocaleString('en-US');
const pct = rate => Number((100 * rate).toFixed(2)) + '%';
const query = new URLSearchParams(location.search);
const seed = 42;
const runs = 30000;

function updateLinks() {
  for (const a of document.links) {
    const url = new URL(a.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) continue;
    if (url.pathname === new URL('../index.html', location.href).pathname ||
        url.pathname === new URL('../sensitivity.html', location.href).pathname) {
      url.search = query;
      a.href = url.href;
    }
  }
}

function render() {
  const params = advancedUrlStateToParams(Object.fromEntries(query), maturityForYear);
  const result = simulate(runs, seed, params);
  const dry = result.basis.cost_basis === 'dry';
  const share = result.basis.cell_inclusion_rate;
  const levels = dry ? [5, 10, 25, 50] : [10, 25, 50, 100];
  const summary = headlineSummary(result, [...levels, CHICKEN_WHOLESALE.central]);
  const {n, probs, percentiles, p95} = summary;
  $('#year').textContent = ' in ' + params.target_year;
  $('#mix').textContent = (dry ? pct(share) + ' cells' : 'Wet cells') + ' · ' + number(n) + ' simulations';
  $('.switch').hidden = !dry;
  $('#scenario').hidden = !query.size;
  for (const button of document.querySelectorAll('.switch button')) {
    button.setAttribute('aria-pressed', Number(button.value) === share);
  }
  $('#bars').innerHTML = probs.slice(0, -1).map(({threshold, prob}) =>
    `<div class="bar" title="${number(Math.round(prob * n / 100))} of ${number(n)}">
      <span>Below $${threshold}</span><div class="rail"><i style="width:${prob}%"></i></div>
      <strong>${formatPercentage(prob)}</strong></div>`).join('');
  const benchmark = probs.at(-1);
  const hits = Math.round(benchmark.prob * n / 100);
  $('#benchmark').textContent = (hits ? number(hits) + ' of ' : 'None of the ') + number(n) +
    ' simulations came in below ' + dollars(benchmark.threshold) + '/kg, the wholesale chicken benchmark.';
  $('#product').hidden = !dry;
  $('#cells').textContent = dry ? 'Dry cells' : 'Wet cells';
  $('tbody').innerHTML = [...percentiles, {q: 0.95, ...p95}].map(p =>
    `<tr><td>${p.q === 0.5 ? 'Median' : Math.round(100 * p.q) + 'th'}</td>${dry ? '<td>' + dollars(p.threshold_cost) + '</td>' : ''}<td>${dollars(p.cost)}</td></tr>`
  ).join('');
  $('#explain').textContent = 'In the lowest ' + pct(percentiles[0].q) + ' of simulations, a kilogram of ' +
    (dry ? 'hybrid product' : 'wet cells') + ' costs about ' + dollars(percentiles[0].threshold_cost) + ' or less.';
  if (dry) {
    const forming = params.include_downstream;
    $('#intro').textContent = 'We estimate the cost of cultured cells and plant ingredients in a hybrid product. These scenarios assume a large plant exists. They don’t predict whether it will be built.';
    $('#recipe').textContent = 'Cultured cells at chicken meat moisture make up ' + pct(share) +
      ' of the product by weight. The plant ingredients make up ' + pct(1 - share) + ' and cost ' +
      dollars(result.basis.filler_cost) + ' per kg of plant ingredients. ' +
      (forming ? 'The hybrid cost includes forming.' : 'Forming is excluded.');
  } else {
    $('#intro').textContent = 'This scenario estimates how much a large plant would spend to produce a kilogram of wet cells. It assumes the plant exists.';
    $('#recipe').textContent = 'The wet-cell setting compares cells directly with wholesale chicken. The product mix does not enter this calculation.';
    $('#comparison').textContent = 'The benchmark is US wholesale boneless chicken breast. Input prices come from different years.';
  }
  $('#source').textContent = 'Engine ' + MODEL_VERSION + ' · ' + number(n) + ' simulations · Seed ' + seed;
  $('#status').textContent = result.warnings.join(' ');
  $('#status').hidden = !result.warnings.length;
  $('section').hidden = false;
  updateLinks();
}

const initial = advancedUrlStateToParams(Object.fromEntries(query), maturityForYear);
for (const rate of [...new Set([...INCLUSION_RATES, initial.cell_inclusion_rate])].sort((a, b) => a - b)) {
  const button = document.createElement('button');
  button.textContent = pct(rate);
  button.value = rate;
  button.onclick = () => {
    query.set('blending_share', String(rate));
    history.replaceState(null, '', '?' + query + location.hash);
    render();
  };
  $('.switch a').before(button);
}
try {
  render();
} catch (error) {
  $('#status').textContent = 'These settings could not be calculated. Restore the defaults or check the full model.';
  $('#scenario').hidden = false;
  updateLinks();
  console.error(error);
}
