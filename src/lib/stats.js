import { CATEGORIES, money, plural } from './missions.js';

const DAY_MS = 86_400_000;

/** Longest run of consecutive days in a list of YYYY-MM-DD dates. */
export function longestRun(dates) {
  const days = [...new Set(dates)].sort().map((d) => Date.parse(d) / DAY_MS);
  let best = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = day === days[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/** Average progress of main missions that can finish; open-ended habits have no end to measure. */
export function storyCompletion(missions) {
  const finite = missions.filter((m) => m.category === 'story' && !m.optional && (m.repeat === 'once' || m.target));
  if (finite.length === 0) return 0;
  const progress = finite.reduce((sum, m) => sum + Math.min(1, m.count / (m.target ?? 1)), 0);
  return (progress / finite.length) * 100;
}

/** Stat screen sections: [heading, [[label, value, outOf?]]]. */
export function statSections({ missions, completions, cash }) {
  const dates = completions.map((c) => c.date);
  const byId = new Map(missions.map((m) => [m.id, m]));
  const earned = (category) => completions
    .filter((c) => byId.get(c.missionId)?.category === category)
    .reduce((sum, c) => sum + c.reward, 0);
  const passes = (category) => completions.filter((c) => byId.get(c.missionId)?.category === category).length;
  const habits = missions.filter((m) => m.repeat !== 'once' && !m.finished);

  return {
    Progress: [
      ['Story completion', `${storyCompletion(missions).toFixed(1)} %`],
      ['Missions finished', missions.filter((m) => m.finished).length, missions.length],
      ['Times passed', completions.length],
      ['Days played', new Set(dates).size],
      ['Longest run of days', longestRun(dates)],
    ],
    Streaks: habits.map((m) => [m.title, plural(m.streak, m.repeat === 'weekly' ? 'week' : 'day')]),
    Earnings: [
      ['Total cash', money(cash)],
      ...Object.entries(CATEGORIES).map(([key, { label }]) => [label, money(earned(key))]),
    ],
    'Missions passed': Object.entries(CATEGORIES).map(([key, { label }]) => [label, passes(key)]),
  };
}
