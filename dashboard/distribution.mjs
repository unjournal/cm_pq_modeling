import {quantile} from './cost-model.mjs';
import {hybridCost} from './model-controls.mjs';

// Keep the lowest fraction by rank, even when many costs tie at the cutoff.
// Each interval includes its left edge. The last also includes the cutoff.
export function histogram(values, fraction, count) {
  const sorted = [...values].sort((a, b) => a - b);
  const n = Math.ceil(sorted.length * fraction);
  const max = Math.max(quantile(sorted, fraction), sorted[n - 1]) || 1;
  const bins = Array.from({length: count}, (_, i) =>
    ({lo: max * i / count, hi: max * (i + 1) / count, n: 0}));
  for (let i = 0; i < n; i++) {
    const x = sorted[i];
    let j = Math.min(count - 1, Math.floor(x / max * count));
    if (j > 0 && x < bins[j].lo) j--;
    else if (j + 1 < count && x >= bins[j].hi) j++;
    bins[j].n++;
  }
  return {bins, n, max};
}

const money = v => '$' + v.toLocaleString('en-US', {maximumFractionDigits: 2});
const integer = v => v.toLocaleString('en-US');

export function distributionChart(Plot, results, labels, year, state, invalidation) {
  const values = results.unit_cost;
  const basis = results.basis;
  const unit = labels.dry ? 'dry cells' : 'wet cells';
  const hybrid = x => hybridCost(x, basis);
  const range = (a, b) => money(a) + '–' + money(b);
  const host = document.createElement('div');
  const dialog = document.createElement('dialog');
  dialog.className = 'dist-dialog';
  dialog.setAttribute('aria-label', 'Production cost distribution');
  const panel = document.createElement('div');
  panel.className = 'dist-panel';
  panel.innerHTML = `
    <div class="dist-tools">
      <div role="group" aria-label="Costs shown">
        <button type="button" data-share="0.98" title="Show the lowest 98% so very high costs do not compress the chart">Overview</button>
        <button type="button" data-share="0.5" title="Zoom in on the cheaper half of the simulations, up to the median">Lower 50%</button>
      </div>
      <button type="button" class="dist-expand"></button>
    </div>
    <div class="dist-plot" tabindex="0" role="button"></div>
    <div class="dist-key" aria-label="Reference lines"></div>
    <div class="dist-readout" role="status"></div>
    <p class="dist-note"></p>`;
  host.append(panel, dialog);
  const plot = panel.querySelector('.dist-plot');
  const key = panel.querySelector('.dist-key');
  const readout = panel.querySelector('.dist-readout');
  const note = panel.querySelector('.dist-note');
  const expand = panel.querySelector('.dist-expand');
  const buttons = panel.querySelectorAll('[data-share]');
  const guides = [
    ...[5, 20, 50, 80, 95].map((p,i) => ({
      text: p === 50 ? 'Median' : p + 'th',
      x: quantile(values, p / 100),
      color: ['#168461','#737b88','#194dc7','#737b88','#bd3535'][i],
      dash: p === 50 ? null : '5,4',
      hint: p + '% of all simulations fall at or below this cost.'
    })),
    ...[10, 25, labels.chicken.central].map((cost,i) => ({
      text: i === 2 ? 'Chicken' : money(cost),
      x: labels.toCostAxis(cost),
      color: ['#02513d','#b65e00','#873fb0'][i],
      dash: '2,3',
      hint: (i === 2 ? 'Wholesale chicken benchmark' : 'Cost target') +
        ': ' + money(cost) + '/kg ' + (labels.dry ? labels.hybrid + ' before forming.' : 'wet cells.')
    }))
  ];
  let current, active = -1;
  function reset() {
    active = -1;
    plot.querySelector('.inspected')?.classList.remove('inspected');
    readout.textContent = dialog.open
      ? 'Tap or point to a bar or line label for details. Arrow keys move between bars.'
      : 'Select the chart to enlarge it. Point to a bar or select a line label for details.';
  }
  function inspect(i) {
    i = Math.max(0, Math.min(current.bins.length - 1, i));
    if (active === i) return;
    active = i;
    const bin = current.bins[i];
    plot.querySelector('.inspected')?.classList.remove('inspected');
    plot.querySelectorAll('g[aria-label="rect"] rect')[i]?.classList.add('inspected');
    const share = (100 * bin.n / values.length).toFixed(2);
    readout.textContent = range(bin.lo, bin.hi) + '/kg ' + unit +
      (labels.dry ? ' · ' + range(hybrid(bin.lo), hybrid(bin.hi)) + '/kg hybrid' : '') +
      ' · ' + integer(bin.n) + ' simulations (' + share + '% of all runs).';
  }
  function draw() {
    const width = plot.clientWidth;
    if (!width) return;
    const height = dialog.open ? Math.max(245, innerHeight - 265) : width < 480 ? 270 : 360;
    const fraction = state.fraction;
    // Keep intervals identical between inline and expanded views.
    current = histogram(values, fraction, fraction === 0.5 ? 32 : 64);
    const {max, bins, n} = current;
    const ticks = Math.max(3, Math.floor(width / 110));
    const visible = guides.filter(g => g.x >= 0 && g.x <= max);
    for (const b of buttons) b.setAttribute('aria-pressed', +b.dataset.share === fraction);
    expand.textContent = dialog.open ? 'Close' : 'Full screen';
    plot.setAttribute('aria-label', year + ' cost distribution. ' +
      (dialog.open ? 'Inspect a bar. Escape closes full screen.' : 'Open full screen.') + ' Arrow keys inspect bars.');
    const chart = Plot.plot({
      width, height, marginLeft: 48, marginRight: 20, marginBottom: 45, marginTop: labels.dry ? 52 : 28,
      x: {domain: [0, max], label: labels.cost, ticks, nice: false},
      y: {label: 'Simulations', grid: true, ticks: 5},
      style: {fontSize: width < 480 ? 11 : 13, background: 'transparent'},
      marks: [
        Plot.axisX({anchor: 'bottom', ticks}),
        ...(labels.dry ? [Plot.axisX({anchor: 'top', ticks,
          label: '$/kg ' + labels.hybrid, color: '#a0522d',
          tickFormat: x => money(hybrid(x))})] : []),
        Plot.rectY(bins, {x1: 'lo', x2: 'hi', y: 'n', fill: '#6ba3c9', insetRight: width < 480 ? 0.5 : 1}),
        ...visible.map(g => Plot.ruleX([g.x], {stroke: g.color, strokeWidth: g.dash ? 1.8 : 2.5, strokeDasharray: g.dash}))
      ]
    });
    plot.replaceChildren(chart);
    key.replaceChildren();
    for (const g of visible) {
      const label = document.createElement('button');
      label.type = 'button';
      label.style.setProperty('--line-color', g.color);
      label.style.setProperty('--line-style', g.dash === '2,3' ? 'dotted' : g.dash ? 'dashed' : 'solid');
      label.textContent = g.text;
      const hint = g.hint + ' ' + money(g.x) + '/kg ' + unit +
        (labels.dry ? ' · ' + money(hybrid(g.x)) + '/kg hybrid.' : '.');
      label.setAttribute('aria-label', g.text + '. ' + hint);
      label.onpointerenter = label.onfocus = label.onclick = () => {
        reset();
        readout.textContent = hint;
      };
      label.onblur = reset;
      label.onpointerleave = e => { if (e.pointerType !== 'touch') reset(); };
      key.append(label);
    }
    const inspectAt = e => {
      const box = chart.getBoundingClientRect();
      const x = chart.scale('x').invert((e.clientX - box.left) * width / box.width);
      inspect(Math.floor(x / max * bins.length));
    };
    plot.onpointermove = inspectAt;
    plot.onclick = e => dialog.open ? inspectAt(e) : toggle();
    plot.onpointerleave = e => { if (e.pointerType !== 'touch') reset(); };
    note.textContent = year + ' · Showing the lowest ' + integer(n) + ' of ' + integer(values.length) +
      ' costs. Percentiles and probabilities use all simulations.' +
      (labels.dry && results.effective_params.include_downstream ? ' The hybrid axis excludes forming. The summary includes it.' : '');
    reset();
  }
  function toggle() {
    if (dialog.open) return dialog.close();
    dialog.append(panel);
    dialog.showModal();
    draw();
    expand.focus();
  }
  dialog.onclose = () => {
    host.prepend(panel);
    draw();
    expand.focus({preventScroll: true});
  };
  expand.onclick = toggle;
  plot.onkeydown = e => {
    if (['Enter', ' '].includes(e.key)) { e.preventDefault(); dialog.open ? inspect(active) : toggle(); }
    if (['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      inspect(active < 0 ? 0 : active + (e.key === 'ArrowRight' ? 1 : -1));
    }
  };
  for (const b of buttons) b.onclick = () => { state.fraction = +b.dataset.share; draw(); };
  const observer = new ResizeObserver(draw);
  observer.observe(plot);
  invalidation.then(() => {
    observer.disconnect();
    dialog.onclose = null;
    if (dialog.open) dialog.close();
  });
  return host;
}
