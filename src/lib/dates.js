const pad = (n) => String(n).padStart(2, '0');

/** Today in the player's own time zone, as YYYY-MM-DD. */
export const localDate = (now = new Date()) =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

export const clock = (date) =>
  `${date.getHours() % 12 || 12}:${pad(date.getMinutes())} ${date.getHours() < 12 ? 'am' : 'pm'}`;

/** 'Tue 22 Dec' for a YYYY-MM-DD string, or today when omitted. */
export function dayLabel(isoDate) {
  const date = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date();
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function timeOfDay(hour) {
  if (hour >= 7 && hour < 17) return 'day';
  if (hour >= 5 && hour < 20) return 'dusk';
  return 'night';
}
