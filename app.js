const EXAMPLE = '4, 5, 6, 7, 8, 8, 9, 10, 12, 15';

function median(values) {
  const middle = Math.floor(values.length / 2);
  return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
}

function parseValues(text) {
  const tokens = text.trim() ? text.trim().split(/[\s,]+/) : [];
  return tokens.every(token => /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(token) && Number.isFinite(Number(token))) ? tokens.map(Number) : null;
}

function percentile(sorted, percentage) {
  if (!sorted.length || percentage < 0 || percentage > 100 || !Number.isFinite(percentage)) return null;
  const position = (sorted.length - 1) * percentage / 100;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

function calculatePairs(first, second, mode = 'population') {
  if (first.length < 2 || first.length !== second.length || [...first, ...second].some(value => !Number.isFinite(value))) return null;
  const count = first.length;
  const firstMean = first.reduce((sum, value) => sum + value, 0) / count;
  const secondMean = second.reduce((sum, value) => sum + value, 0) / count;
  let product = 0;
  let firstSquares = 0;
  let secondSquares = 0;
  first.forEach((value, index) => {
    const firstDiff = value - firstMean;
    const secondDiff = second[index] - secondMean;
    product += firstDiff * secondDiff;
    firstSquares += firstDiff ** 2;
    secondSquares += secondDiff ** 2;
  });
  return { covariance: product / (mode === 'sample' ? count - 1 : count), correlation: firstSquares && secondSquares ? product / Math.sqrt(firstSquares * secondSquares) : null };
}

function calculateStats(values, mode = 'population') {
  if (values.length < 2 || values.some(value => !Number.isFinite(value))) return null;
  const sorted = [...values].sort((first, second) => first - second);
  const count = sorted.length;
  const mean = sorted.reduce((sum, value) => sum + value, 0) / count;
  const variance = sorted.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (mode === 'sample' ? count - 1 : count);
  const middle = Math.floor(count / 2);
  const q1 = median(sorted.slice(0, middle));
  const q3 = median(sorted.slice(count % 2 ? middle + 1 : middle));
  const frequencies = new Map();
  sorted.forEach(value => frequencies.set(value, (frequencies.get(value) || 0) + 1));
  const highestFrequency = Math.max(...frequencies.values());
  const modes = highestFrequency === 1 ? [] : [...frequencies].filter(([, frequency]) => frequency === highestFrequency).map(([value]) => value);
  const secondMoment = sorted.reduce((sum, value) => sum + (value - mean) ** 2, 0) / count;
  const thirdMoment = sorted.reduce((sum, value) => sum + (value - mean) ** 3, 0) / count;
  const fourthMoment = sorted.reduce((sum, value) => sum + (value - mean) ** 4, 0) / count;
  const populationSkew = secondMoment ? thirdMoment / secondMoment ** 1.5 : null;
  const skewness = populationSkew === null || (mode === 'sample' && count < 3) ? null : mode === 'sample' ? Math.sqrt(count * (count - 1)) / (count - 2) * populationSkew : populationSkew;
  const kurtosis = secondMoment ? fourthMoment / secondMoment ** 2 - 3 : null;
  const lowerFence = q1 - 1.5 * (q3 - q1);
  const upperFence = q3 + 1.5 * (q3 - q1);
  const outliers = sorted.filter(value => value < lowerFence || value > upperFence);
  return { sorted, count, mean, modes, variance, deviation: Math.sqrt(variance), skewness, kurtosis, outliers, lowerFence, upperFence, min: sorted[0], max: sorted[count - 1], median: median(sorted), q1, q3, range: sorted[count - 1] - sorted[0], iqr: q3 - q1 };
}

if (typeof module !== 'undefined') module.exports = { calculateStats, calculatePairs, percentile, parseValues };

if (typeof document !== 'undefined') {
  const input = document.getElementById('data-input');
  const status = document.getElementById('input-status');
  const plot = document.getElementById('plot');
  const plotEmpty = document.getElementById('plot-empty');
  let mode = 'population';
  let selected = 'range';
  let stats;

  const format = value => Number.isFinite(value) ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value) : '—';
  const renderMath = (element, expression) => {
    if (typeof katex !== 'undefined') katex.render(expression, element, { throwOnError: false, output: 'htmlAndMathml' });
    else element.textContent = expression;
  };
  document.querySelectorAll('[data-tex]').forEach(element => renderMath(element, element.dataset.tex));
  const details = {
    range: { number: '01', title: 'Range', description: 'The distance between the smallest and largest values in your dataset.', insight: 'A quick snapshot of the full spread, but sensitive to extreme values.', formula: String.raw`\text{Range} = x_{\max} - x_{\min}`, calculation: data => String.raw`${format(data.max)} - ${format(data.min)} \approx ${format(data.range)}` },
    variance: { number: '02', title: 'Variance', description: 'Variance describes squared distances from the mean.', insight: 'Larger variance means the values are more spread out. It is expressed in squared units.', formula: () => mode === 'population' ? String.raw`\sigma^2 = \frac{\sum_{i=1}^{N}(x_i-\mu)^2}{N}` : String.raw`s^2 = \frac{\sum_{i=1}^{n}(x_i-\bar{x})^2}{n-1}`, calculation: data => String.raw`${mode === 'population' ? '\\mu' : '\\bar{x}'} \approx ${format(data.mean)},\quad ${mode === 'population' ? '\\sigma^2' : 's^2'} \approx ${format(data.variance)}` },
    deviation: { number: '03', title: 'Standard deviation', description: 'The square root of the variance, describing spread around the mean in the original units.', insight: 'A smaller standard deviation means values tend to be closer to the mean.', formula: () => mode === 'population' ? String.raw`\sigma = \sqrt{\frac{\sum_{i=1}^{N}(x_i-\mu)^2}{N}}` : String.raw`s = \sqrt{\frac{\sum_{i=1}^{n}(x_i-\bar{x})^2}{n-1}}`, calculation: data => mode === 'population' ? String.raw`\sqrt{\sigma^2} \approx ${format(data.deviation)}` : String.raw`\sqrt{s^2} \approx ${format(data.deviation)}` },
    iqr: { number: '04', title: 'Interquartile range', description: 'The distance between the first quartile (Q1) and the third quartile (Q3).', insight: 'It captures the middle 50% of the data and is less affected by extreme values.', formula: String.raw`\operatorname{IQR} = Q_3 - Q_1`, calculation: data => String.raw`${format(data.q3)} - ${format(data.q1)} \approx ${format(data.iqr)}` }
  };

  function drawPlot(data) {
    plot.replaceChildren();
    plotEmpty.hidden = Boolean(data);
    if (!data) return;
    const namespace = 'http://www.w3.org/2000/svg';
    const add = (name, attributes, text) => {
      const element = document.createElementNS(namespace, name);
      Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
      if (text !== undefined) element.textContent = text;
      plot.appendChild(element);
    };
    const span = data.max - data.min;
    const x = value => span === 0 ? 380 : 65 + ((value - data.min) / span) * 630;
    add('line', { x1: 65, x2: 695, y1: 153, y2: 153, stroke: '#cbd5ca', 'stroke-width': 1 });
    add('line', { x1: x(data.min), x2: x(data.max), y1: 112, y2: 112, stroke: '#a8bbaa', 'stroke-width': 2 });
    add('rect', { x: x(data.q1), y: 92, width: Math.max(2, x(data.q3) - x(data.q1)), height: 40, fill: '#d8e9d2' });
    add('line', { x1: x(data.median), x2: x(data.median), y1: 92, y2: 132, stroke: '#66906c', 'stroke-width': 2 });
    [data.min, data.max].forEach(value => add('line', { x1: x(value), x2: x(value), y1: 102, y2: 122, stroke: '#91aa96', 'stroke-width': 1.5 }));
    const counts = new Map();
    data.sorted.forEach(value => {
      const count = counts.get(value) || 0;
      counts.set(value, count + 1);
      add('circle', { cx: x(value), cy: Math.max(17, 74 - count * 13), r: 5, fill: '#df927d', stroke: '#fff', 'stroke-width': 1.5 });
    });
    for (let index = 0; index <= 4; index += 1) {
      const position = 65 + index * 157.5;
      const value = span === 0 ? data.min : data.min + span * index / 4;
      add('line', { x1: position, x2: position, y1: 153, y2: 158, stroke: '#cbd5ca' });
      add('text', { x: position, y: 177, 'text-anchor': 'middle', fill: '#9aa69c', 'font-size': 11, 'font-family': 'DM Sans, sans-serif' }, format(value));
    }
    add('text', { x: x(data.q1), y: 202, 'text-anchor': 'middle', fill: '#7f9b82', 'font-size': 10, 'font-family': 'DM Sans, sans-serif' }, `Q1 ${format(data.q1)}`);
    add('text', { x: x(data.q3), y: 217, 'text-anchor': 'middle', fill: '#7f9b82', 'font-size': 10, 'font-family': 'DM Sans, sans-serif' }, `Q3 ${format(data.q3)}`);
  }

  function renderDetails() {
    const detail = details[selected];
    document.getElementById('detail-number').textContent = detail.number;
    document.getElementById('detail-title').textContent = detail.title;
    document.getElementById('detail-description').textContent = detail.description;
    document.getElementById('detail-insight').textContent = detail.insight;
    renderMath(document.getElementById('detail-formula'), typeof detail.formula === 'function' ? detail.formula() : detail.formula);
    const calculation = document.getElementById('detail-calculation');
    if (stats) renderMath(calculation, detail.calculation(stats));
    else calculation.textContent = 'Enter at least two valid numbers to calculate.';
  }

  function renderHistogram() {
    const histogram = document.getElementById('histogram');
    histogram.replaceChildren();
    const note = document.getElementById('histogram-note');
    if (!stats) { note.textContent = 'Enter at least two valid X values to display a histogram.'; return; }
    const binCount = stats.min === stats.max ? 1 : Number(document.getElementById('bin-count').value);
    const width = (stats.max - stats.min) / binCount;
    const counts = Array(binCount).fill(0);
    stats.sorted.forEach(value => { counts[width ? Math.min(binCount - 1, Math.floor((value - stats.min) / width)) : 0] += 1; });
    const maximum = Math.max(...counts);
    counts.forEach((count, index) => {
      const bin = document.createElement('div');
      bin.className = 'histogram-bin';
      const start = stats.min + index * width;
      const end = index === binCount - 1 ? stats.max : start + width;
      bin.setAttribute('aria-label', `${format(start)} to ${format(end)}: ${count} values`);
      const frequency = document.createElement('span');
      frequency.className = 'bin-frequency';
      frequency.textContent = count;
      const bar = document.createElement('div');
      bar.className = 'histogram-bar';
      bar.style.height = `${count / maximum * 100}%`;
      const label = document.createElement('span');
      label.className = 'bin-label';
      label.textContent = format(start);
      bin.append(frequency, bar, label);
      histogram.appendChild(bin);
    });
    histogram.setAttribute('aria-label', `Histogram: ${counts.map((count, index) => `bin ${index + 1}: ${count}`).join(', ')}`);
    note.textContent = binCount === 1 ? `All observations equal ${format(stats.min)}.` : `Bin labels show lower bounds; the final bin includes the maximum (${format(stats.max)}).`;
  }

  function renderPairs() {
    const first = parseValues(input.value);
    const second = parseValues(document.getElementById('paired-input').value);
    const pairs = first && second ? calculatePairs(first, second, mode) : null;
    const status = document.getElementById('paired-status');
    status.textContent = !first || !second ? 'Enter valid numbers in both datasets.' : first.length < 2 || second.length < 2 ? 'Enter at least two paired values.' : first.length !== second.length ? `X has ${first.length} values; Y has ${second.length}. Counts must match.` : pairs.correlation === null ? `${first.length} pairs. Correlation is undefined when either variable is constant.` : `${first.length} paired observations.`;
    renderMath(document.getElementById('covariance-formula'), mode === 'population' ? String.raw`\operatorname{Cov}(X,Y) = \frac{\sum_{i=1}^{N}(x_i-\mu_X)(y_i-\mu_Y)}{N}` : String.raw`s_{xy} = \frac{\sum_{i=1}^{n}(x_i-\bar{x})(y_i-\bar{y})}{n-1}`);
    document.getElementById('covariance-value').textContent = pairs ? format(pairs.covariance) : '—';
    document.getElementById('correlation-value').textContent = pairs && pairs.correlation !== null ? format(pairs.correlation) : 'Undefined';
    const scatter = document.getElementById('scatterplot');
    scatter.replaceChildren();
    if (!pairs) return;
    const namespace = 'http://www.w3.org/2000/svg';
    const add = (name, attributes) => { const element = document.createElementNS(namespace, name); Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value)); scatter.appendChild(element); };
    const firstMin = Math.min(...first), firstMax = Math.max(...first), secondMin = Math.min(...second), secondMax = Math.max(...second);
    add('line', { x1: 30, y1: 190, x2: 380, y2: 190, stroke: '#c4d2c2' });
    add('line', { x1: 30, y1: 20, x2: 30, y2: 190, stroke: '#c4d2c2' });
    first.forEach((value, index) => add('circle', { cx: firstMax === firstMin ? 205 : 40 + (value - firstMin) / (firstMax - firstMin) * 330, cy: secondMax === secondMin ? 105 : 180 - (second[index] - secondMin) / (secondMax - secondMin) * 150, r: 5, fill: '#db8e78', opacity: .8 }));
  }

  function renderOutliers() {
    const set = (id, value) => { document.getElementById(id).textContent = value; };
    set('lower-fence-value', stats ? format(stats.lowerFence) : '—');
    set('upper-fence-value', stats ? format(stats.upperFence) : '—');
    set('outlier-value', stats ? stats.outliers.length ? stats.outliers.map(format).join(', ') : 'None' : '—');

    const plot = document.getElementById('outlier-plot');
    plot.replaceChildren();
    if (!stats) return;
    const namespace = 'http://www.w3.org/2000/svg';
    const add = (name, attributes, text) => { const element = document.createElementNS(namespace, name); Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value)); if (text !== undefined) element.textContent = text; plot.appendChild(element); };
    const span = stats.max - stats.min || 1;
    const x = value => 55 + (value - stats.min) / span * 650;
    add('line', { x1: 55, x2: 705, y1: 145, y2: 145, stroke: '#cbd5ca', 'stroke-width': 2 });
    add('rect', { x: x(stats.q1), y: 112, width: Math.max(2, x(stats.q3) - x(stats.q1)), height: 66, fill: '#d8e9d2', stroke: '#91aa96' });
    add('line', { x1: x(stats.median), x2: x(stats.median), y1: 112, y2: 178, stroke: '#527a58', 'stroke-width': 3 });
    add('line', { x1: x(stats.min), x2: x(stats.q1), y1: 145, y2: 145, stroke: '#91aa96', 'stroke-width': 2 });
    add('line', { x1: x(stats.q3), x2: x(stats.max), y1: 145, y2: 145, stroke: '#91aa96', 'stroke-width': 2 });
    add('line', { x1: x(stats.lowerFence), x2: x(stats.lowerFence), y1: 95, y2: 195, stroke: '#d69a86', 'stroke-width': 1, 'stroke-dasharray': '5 5' });
    add('line', { x1: x(stats.upperFence), x2: x(stats.upperFence), y1: 95, y2: 195, stroke: '#d69a86', 'stroke-width': 1, 'stroke-dasharray': '5 5' });
    stats.sorted.forEach(value => add('circle', { cx: x(value), cy: 145, r: 5, fill: stats.outliers.includes(value) ? '#cc6f5b' : '#df927d', stroke: '#fff', 'stroke-width': 1 }));
    add('text', { x: x(stats.lowerFence), y: 210, 'text-anchor': 'middle', fill: '#b47766', 'font-size': 10, 'font-family': 'DM Sans, sans-serif' }, `LF ${format(stats.lowerFence)}`);
    add('text', { x: x(stats.upperFence), y: 210, 'text-anchor': 'middle', fill: '#b47766', 'font-size': 10, 'font-family': 'DM Sans, sans-serif' }, `UF ${format(stats.upperFence)}`);
  }

  function renderLearningSections() {
    const set = (id, value) => { document.getElementById(id).textContent = value; };
    renderMath(document.getElementById('mean-formula'), mode === 'population' ? String.raw`\mu = \frac{\sum_{i=1}^{N} x_i}{N}` : String.raw`\bar{x} = \frac{\sum_{i=1}^{n} x_i}{n}`);
    set('mean-value', stats ? format(stats.mean) : '—');
    set('median-value', stats ? format(stats.median) : '—');
    set('mode-value', stats ? stats.modes.length ? stats.modes.map(format).join(', ') : 'No mode' : '—');
    ['min', 'q1', 'median', 'q3', 'max'].forEach(key => set(`summary-${key}`, stats ? format(stats[key]) : '—'));
    const percentage = Number(document.getElementById('percentile-input').value);
    set('percentile-label', percentage);
    set('percentile-value', stats ? format(percentile(stats.sorted, percentage)) : '—');
    renderMath(document.getElementById('skew-formula'), mode === 'population' ? String.raw`\gamma_1 = \frac{m_3}{m_2^{3/2}}` : String.raw`G_1 = \frac{\sqrt{n(n-1)}}{n-2}\,g_1`);
    set('skew-value', stats && stats.skewness !== null ? format(stats.skewness) : 'Undefined');
    set('kurtosis-value', stats && stats.kurtosis !== null ? format(stats.kurtosis) : 'Undefined');
    set('skew-note', mode === 'population' ? 'Population skewness uses the second and third central moments. It is undefined when all values are equal.' : 'Adjusted sample skewness requires at least three observations and nonzero variation. The unadjusted skewness is defined in the symbol guide.');
    renderHistogram();
    renderPairs();
    renderOutliers();
  }

  function update() {
    const values = parseValues(input.value);
    stats = values ? calculateStats(values, mode) : null;
    status.textContent = !values ? 'Please enter valid numbers only.' : values.length < 2 ? 'Enter at least 2 numbers.' : `${values.length} values`;
    status.classList.toggle('error', !stats);
    ['range', 'variance', 'deviation', 'iqr'].forEach(key => { document.getElementById(`${key}-value`).textContent = stats ? format(stats[key]) : '—'; });
    drawPlot(stats);
    renderDetails();
    renderLearningSections();
  }

  input.addEventListener('input', update);
  document.getElementById('paired-input').addEventListener('input', renderPairs);
  document.getElementById('percentile-input').addEventListener('input', renderLearningSections);
  document.getElementById('bin-count').addEventListener('change', renderHistogram);
  document.getElementById('reset-button').addEventListener('click', () => { input.value = EXAMPLE; update(); });
  document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach(item => { item.classList.toggle('active', item === button); item.setAttribute('aria-pressed', item === button); });
    document.getElementById('mode-note').textContent = mode === 'population' ? "All values in the group you're studying." : 'A subset of the group you are studying.';
    update();
  }));
  document.querySelectorAll('[data-stat]').forEach(button => button.addEventListener('click', () => {
    selected = button.dataset.stat;
    document.querySelectorAll('[data-stat]').forEach(item => { item.classList.toggle('active', item === button); item.setAttribute('aria-pressed', item === button); });
    renderDetails();
  }));
  update();
}