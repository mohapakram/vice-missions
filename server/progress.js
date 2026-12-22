// Pure date and streak rules. Dates are 'YYYY-MM-DD' strings in the player's local time;
// arithmetic is done in UTC so daylight saving can never shift a day.

const DAY_MS = 86_400_000;

export const addDays = (date, n) =>
  new Date(Date.parse(date) + n * DAY_MS).toISOString().slice(0, 10);

/** Monday of the week that contains `date`. */
export const weekStart = (date) => {
  const daysSinceMonday = (new Date(date).getUTCDay() + 6) % 7;
  return addDays(date, -daysSinceMonday);
};

/** Objective ticks reset daily for repeating missions and never for one-off ones. */
export const periodKey = (mission, today) => (mission.repeat === 'once' ? 'once' : today);

/** Counts back from `from` in steps of `step` days while `isHit` holds. */
function runLength(from, step, isHit) {
  let length = 0;
  for (let day = from; isHit(day); day = addDays(day, -step)) length += 1;
  return length;
}

/**
 * finished: passed for good, leaves the mission list.
 * doneNow:  nothing more to do today, but it will come back.
 * streak:   consecutive days (daily) or weeks that met the quota (weekly). The current
 *           day or week does not break a streak until it is over.
 */
export function missionStatus(mission, dates, today) {
  const count = dates.length;

  if (mission.repeat === 'once') {
    return { count, finished: count > 0, doneNow: count > 0, streak: 0, weekCount: 0 };
  }

  const done = new Set(dates);
  const perWeek = new Map();
  for (const date of dates) {
    const week = weekStart(date);
    perWeek.set(week, (perWeek.get(week) ?? 0) + 1);
  }

  const thisWeek = weekStart(today);
  const weekCount = perWeek.get(thisWeek) ?? 0;
  const finished = mission.target !== null && count >= mission.target;

  if (mission.repeat === 'daily') {
    const start = done.has(today) ? today : addDays(today, -1);
    const streak = runLength(start, 1, (day) => done.has(day));
    return { count, finished, doneNow: done.has(today), streak, weekCount };
  }

  const quotaMet = (week) => (perWeek.get(week) ?? 0) >= mission.perWeek;
  const start = quotaMet(thisWeek) ? thisWeek : addDays(thisWeek, -7);
  return {
    count,
    finished,
    doneNow: done.has(today) || quotaMet(thisWeek),
    streak: runLength(start, 7, quotaMet),
    weekCount,
  };
}
