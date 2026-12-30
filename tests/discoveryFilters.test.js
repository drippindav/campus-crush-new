import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_FILTERS, validateFilters, activeFilterCount, applyDiscoveryFilters, readGenderPreference, saveGenderPreference } from '../src/lib/discoveryFilters.js';

test('validates age bounds and ordering', () => {
  assert.equal(validateFilters(DEFAULT_FILTERS), '');
  assert.equal(validateFilters({ ...DEFAULT_FILTERS, minAge: '18', maxAge: '25' }), '');
  assert.ok(validateFilters({ ...DEFAULT_FILTERS, minAge: '26', maxAge: '25' }));
  assert.ok(validateFilters({ ...DEFAULT_FILTERS, minAge: '17' }));
  assert.ok(validateFilters({ ...DEFAULT_FILTERS, maxAge: '101' }));
});

test('applies selected filters to the query', () => {
  const calls = [];
  const query = Object.fromEntries(['gte','lte','eq','ilike','overlaps'].map(method =>
    [method, (...args) => { calls.push([method, ...args]); return query; }]));
  const filters = { minAge: '20', maxAge: '25', gender: 'Female', level: '300', department: 'Computer',
    interests: ['Music'], sharedOnly: true };
  assert.equal(activeFilterCount(filters), 6);
  assert.equal(applyDiscoveryFilters(query, filters, ['Art']), query);
  assert.deepEqual(calls, [
    ['gte','age',20], ['lte','age',25], ['eq','gender','Female'], ['eq','academic_level',300],
    ['ilike','department','%Computer%'], ['overlaps','interests',['Music']], ['overlaps','interests',['Art']],
  ]);
});

test('default filters leave the query unchanged', () => {
  const query = {};
  assert.equal(activeFilterCount(DEFAULT_FILTERS), 0);
  assert.equal(applyDiscoveryFilters(query, DEFAULT_FILTERS), query);
});

test('remembers gender preference separately for each account', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key), setItem: (key, value) => values.set(key, value),
  } });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  saveGenderPreference('one', 'Female');
  saveGenderPreference('two', 'Male');
  saveGenderPreference('one', 'invalid');
  assert.equal(readGenderPreference('one'), 'Female');
  assert.equal(readGenderPreference('two'), 'Male');
  assert.equal(readGenderPreference('three'), '');
  saveGenderPreference('one', '');
  assert.equal(readGenderPreference('one'), '');
});
