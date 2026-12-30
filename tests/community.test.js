import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyScore, sharedInterests, completionPercent } from '../src/lib/community.js';

test('daily recommendations favour shared interests and stay stable within a day', () => {
  const score = dailyScore('student', ['Music'], ['Music'], '2026-12-27');
  assert.equal(score, dailyScore('student', ['Music'], ['Music'], '2026-12-27'));
  assert.ok(score > dailyScore('other', [], ['Music'], '2026-12-27'));
});

test('shared interests handle missing profile values', () => {
  assert.deepEqual(sharedInterests(['Music', 'Art'], ['Art']), ['Art']);
  assert.deepEqual(sharedInterests(null, []), []);
});

test('profile completion includes photos and prompts', () => {
  assert.equal(completionPercent(), 0);
  assert.equal(completionPercent({ display_name: 'Ada', profile_photos: [{}], profile_prompts: [{ answer: 'Music' }] }), 27);
});
