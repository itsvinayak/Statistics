const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateStats, calculatePairs, percentile, parseValues } = require('./app');

test('calculates central tendency, spread, and five-number summary', () => {
  const data = calculateStats([6, 2, 1, 4, 2]);
  assert.equal(data.mean, 3);
  assert.equal(data.median, 2);
  assert.deepEqual(data.modes, [2]);
  assert.deepEqual([data.min, data.q1, data.median, data.q3, data.max], [1, 1.5, 2, 5, 6]);
  assert.equal(data.range, 5);
  assert.equal(data.iqr, 3.5);
  assert.deepEqual(calculateStats([1, 1, 2, 2]).modes, [1, 2]);
  assert.deepEqual(calculateStats([1, 2, 3]).modes, []);
});

test('uses population and sample variance and skewness', () => {
  const values = [1, 2, 2, 3, 7];
  const population = calculateStats(values);
  const sample = calculateStats(values, 'sample');
  assert.equal(population.variance, 4.4);
  assert.equal(sample.variance, 5.5);
  assert.ok(Math.abs(sample.skewness - population.skewness * Math.sqrt(20) / 3) < 1e-12);
  assert.equal(calculateStats([1, 2], 'sample').skewness, null);
  assert.equal(calculateStats([2, 2, 2]).skewness, null);
});

test('interpolates percentiles separately from quartiles', () => {
  const sorted = [1, 2, 3, 4, 5];
  assert.equal(percentile(sorted, 0), 1);
  assert.equal(percentile(sorted, 25), 2);
  assert.equal(percentile(sorted, 90), 4.6);
  assert.equal(percentile(sorted, 100), 5);
  assert.equal(percentile(sorted, 101), null);
  assert.equal(calculateStats(sorted).q1, 1.5);
});

test('calculates paired covariance and correlation', () => {
  const population = calculatePairs([1, 2, 3], [2, 4, 6]);
  assert.equal(population.covariance, 4 / 3);
  assert.equal(population.correlation, 1);
  assert.equal(calculatePairs([1, 2, 3], [2, 4, 6], 'sample').covariance, 2);
  assert.equal(calculatePairs([1, 2, 3], [6, 4, 2]).correlation, -1);
  assert.equal(calculatePairs([1, 1], [1, 2]).correlation, null);
  assert.equal(calculatePairs([1, 2], [1]), null);
});

test('calculates excess kurtosis and Tukey outlier fences', () => {
  const normal = calculateStats([-2, -1, 0, 1, 2]);
  assert.equal(normal.kurtosis, -1.3);
  const outliers = calculateStats([1, 1, 1, 2, 2, 100]);
  assert.equal(outliers.iqr, 1);
  assert.equal(outliers.lowerFence, -0.5);
  assert.equal(outliers.upperFence, 3.5);
  assert.deepEqual(outliers.outliers, [100]);
});

test('validates input', () => {
  assert.deepEqual(parseValues('1, -2.5\n3e2'), [1, -2.5, 300]);
  assert.equal(parseValues('1, invalid'), null);
  assert.equal(calculateStats([1]), null);
});