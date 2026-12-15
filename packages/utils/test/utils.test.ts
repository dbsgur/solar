import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { conversionRate, isEqual, sleep, strippedUnchanged, stripUndefined } from '../src';

describe('stripUndefined', () => {
  it('removes undefined but keeps null / falsy', () => {
    assert.deepEqual(stripUndefined({ a: 1, b: undefined, c: null, d: 0, e: '' }), {
      a: 1,
      c: null,
      d: 0,
      e: '',
    });
  });
  it('returns undefined when nothing is left', () => {
    assert.equal(stripUndefined({ a: undefined }), undefined);
    assert.equal(stripUndefined({}), undefined);
  });
});

describe('conversionRate', () => {
  it('formats percent with 2 decimals', () => {
    assert.equal(conversionRate(1, 3), '33.33');
    assert.equal(conversionRate(0, 5), '0.00');
  });
  it('returns "-" for 0 / non-finite and never "-0.00"', () => {
    assert.equal(conversionRate(1, 0), '-');
    assert.equal(conversionRate(Number.NaN, 1), '-');
    assert.equal(conversionRate(-0, 5), '0.00');
  });
});

describe('isEqual / strippedUnchanged', () => {
  it('compares dates, arrays and plain objects by value', () => {
    assert.ok(isEqual(new Date(0), new Date(0)));
    assert.ok(isEqual([1, { a: [2] }], [1, { a: [2] }]));
    assert.ok(!isEqual({ a: 1 }, { a: 1, b: undefined }));
    assert.ok(!isEqual([1], [1, 2]));
  });
  it('keeps only changed keys', () => {
    const before = { name: 'a', tags: ['x'], at: new Date(0), count: 1 };
    const after = { name: 'a', tags: ['x'], at: new Date(0), count: 2 };
    assert.deepEqual(strippedUnchanged(before, after), { count: 2 });
  });
});

describe('sleep', () => {
  it('resolves after the delay', async () => {
    const start = Date.now();
    await sleep(20);
    assert.ok(Date.now() - start >= 15);
  });
});

describe('isEqual edge cases', () => {
  it('compares sparse arrays, -0, invalid dates and null-prototype objects by value', () => {
    // eslint-disable-next-line no-sparse-arrays
    assert.equal(isEqual([, 1], [2, 1]), false);
    assert.equal(isEqual(0, -0), true);
    assert.equal(isEqual(NaN, NaN), true);
    assert.equal(isEqual(new Date(NaN), new Date(NaN)), true);
    const bare = Object.assign(Object.create(null), { a: 1 });
    assert.equal(isEqual(bare, { a: 1 }), true);
    assert.deepEqual(strippedUnchanged({ n: 0 }, { n: -0 }), {});
  });
});
