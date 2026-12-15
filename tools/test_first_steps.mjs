import test from 'node:test';
import assert from 'node:assert/strict';
import {readings} from '../site/first-steps.js';
import {dimensionRoots} from '../site/practice.js';

test('First lesson starts with the same reading under either trial rule', () => {
  assert.deepEqual(readings(1), [16, 8, 4]);
  assert.deepEqual(readings(2), [16, 4, 1]);
  for (const power of [1, 2, 4]) {
    const [a, b, c] = readings(power);
    assert.equal(b / a, c / b);
    assert.equal(b / a, 1 / (2 ** power));
  }
  for (const power of [0, 3, NaN, '2']) assert.throws(() => readings(power), RangeError);
});

test('The same AdS₄ mass gives distinct doubling factors for the two allowed boundary conditions', () => {
  const roots = dimensionRoots(-2);
  const readingsByBranch = roots.map(([delta, imaginary]) => {
    assert.equal(Math.abs(imaginary), 0);
    assert.equal(delta * (delta - 3), -2);
    return readings(2 * delta);
  });
  assert.deepEqual(readingsByBranch, [[16, 4, 1], [16, 1, 1/16]]);
});
