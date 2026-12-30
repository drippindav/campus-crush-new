import test from 'node:test';
import assert from 'node:assert/strict';
import { BALANCE_RANGES, hasBalanceRange } from '../src/lib/balanceRanges.js';

test('requires a nonempty account balance range', () => {
  for (const value of [null, undefined, '', '   ']) assert.equal(hasBalanceRange(value), false);
  for (const value of BALANCE_RANGES) assert.equal(hasBalanceRange(value), true);
});
