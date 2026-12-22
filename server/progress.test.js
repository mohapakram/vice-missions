import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, missionStatus, periodKey, weekStart } from './progress.js';

const TODAY = '2026-12-23'; // a Wednesday
const daily = { repeat: 'daily', target: null };
const weekly = { repeat: 'weekly', perWeek: 2, target: null };
const daysAgo = (...offsets) => offsets.map((n) => addDays(TODAY, -n));

test('weeks start on Monday, including when the day is Sunday', () => {
  assert.equal(weekStart('2026-12-23'), '2026-12-21');
  assert.equal(weekStart('2026-12-21'), '2026-12-21');
  assert.equal(weekStart('2026-12-27'), '2026-12-21');
});

test('one-off missions finish on the first pass', () => {
  assert.equal(missionStatus({ repeat: 'once', target: null }, [], TODAY).finished, false);
  assert.equal(missionStatus({ repeat: 'once', target: null }, [TODAY], TODAY).finished, true);
});

test('a daily streak survives until the day is over', () => {
  const pending = missionStatus(daily, daysAgo(1, 2, 3), TODAY);
  assert.deepEqual([pending.streak, pending.doneNow], [3, false]);
  const done = missionStatus(daily, daysAgo(0, 1, 2, 3), TODAY);
  assert.deepEqual([done.streak, done.doneNow], [4, true]);
});

test('missing a whole day breaks a daily streak', () => {
  assert.equal(missionStatus(daily, daysAgo(2, 3, 4), TODAY).streak, 0);
  assert.equal(missionStatus(daily, daysAgo(0, 2, 3), TODAY).streak, 1);
});

test('a weekly mission rests once its quota is met, even on a day with no pass', () => {
  const met = missionStatus(weekly, daysAgo(1, 2), TODAY);
  assert.deepEqual([met.weekCount, met.doneNow, met.streak], [2, true, 1]);
  const open = missionStatus(weekly, daysAgo(1), TODAY);
  assert.deepEqual([open.weekCount, open.doneNow, open.streak], [1, false, 0]);
});

test('weekly streaks count weeks that met the quota', () => {
  // Two passes last week, two the week before, one the week before that.
  const dates = ['2026-12-15', '2026-12-17', '2026-12-08', '2026-12-10', '2026-12-01'];
  assert.equal(missionStatus(weekly, dates, TODAY).streak, 2);
});

test('a target finishes a repeating mission', () => {
  assert.equal(missionStatus({ ...daily, target: 3 }, daysAgo(0, 5), TODAY).finished, false);
  assert.equal(missionStatus({ ...daily, target: 3 }, daysAgo(0, 5, 9), TODAY).finished, true);
});

test('objective ticks reset daily, except for one-off missions', () => {
  assert.equal(periodKey(daily, TODAY), TODAY);
  assert.equal(periodKey({ repeat: 'once' }, TODAY), 'once');
});
