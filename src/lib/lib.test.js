import assert from 'node:assert/strict';
import { test } from 'node:test';
import { indexGroups, starterPacksFor, TODAY } from './missions.js';
import { longestRun, storyCompletion } from './stats.js';
import { pinPositions } from './world.js';

const mission = (id, extra = {}) => ({
  id, title: `M${id}`, category: 'story', optional: false, repeat: 'daily', target: null,
  count: 0, finished: false, doneNow: false, passedToday: false, ...extra,
});
const summary = (tab, missions) => indexGroups(tab, missions).map((g) => [g.title, g.missions.map((m) => m.id)]);

test('Story lists main, then optional, then what is done for now', () => {
  const missions = [
    mission(1), mission(2, { optional: true }), mission(3, { doneNow: true, passedToday: true }),
    mission(4, { finished: true, doneNow: true }), mission(5, { category: 'activities' }),
  ];
  assert.deepEqual(summary('story', missions), [[null, [1]], ['Optional', [2]], ['Done for now', [3]]]);
  assert.deepEqual(summary(TODAY, missions), [[null, [1, 2, 5]], ['Passed today', [3]]]);
});

test('a mission finished today stays listed so it can be undone', () => {
  const finished = mission(1, { finished: true, doneNow: true, passedToday: true });
  assert.deepEqual(summary('story', [finished]), [['Done for now', [1]]]);
});

test('longest run ignores order and duplicates', () => {
  assert.equal(longestRun([]), 0);
  assert.equal(longestRun(['2026-12-31', '2026-12-30', '2027-01-01', '2026-12-30', '2026-12-20']), 3);
});

test('story completion only counts main missions that can finish', () => {
  assert.equal(storyCompletion([mission(1)]), 0);
  assert.equal(storyCompletion([
    mission(1, { target: 10, count: 5 }), mission(2, { repeat: 'once', count: 1 }), mission(3, { optional: true, target: 1 }),
  ]), 75);
});

test('every mission gets its own spot on the map', () => {
  const positions = pinPositions(Array.from({ length: 25 }, (_, i) => mission(i + 1)));
  assert.equal(new Set([...positions.values()].map(String)).size, 25);
});

test('a starter pack is offered until its category has a mission', () => {
  const offered = (tab, missions) => starterPacksFor(tab, missions).map((pack) => pack.name);
  const gym = mission(1, { category: 'activities', finished: true });
  assert.deepEqual(offered(TODAY, []), ['yoga', 'gym', 'german']);
  assert.deepEqual(offered('story', []), ['yoga', 'gym', 'german']);
  assert.deepEqual(offered('robberies', []), []);
  assert.deepEqual(offered('story', [gym]), ['yoga', 'german']);
  assert.deepEqual(offered('activities', [gym]), []);
  assert.deepEqual(offered('exploration', [gym]), ['german']);
  assert.deepEqual(offered(TODAY, [gym]), []);
});
