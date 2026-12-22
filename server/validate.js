export class BadRequest extends Error {}

const CATEGORIES = ['story', 'robberies', 'activities', 'exploration'];
const REPEATS = ['once', 'daily', 'weekly'];

function text(value, name, max, { required = false } = {}) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (required && !trimmed) throw new BadRequest(`${name} is required`);
  if (trimmed.length > max) throw new BadRequest(`${name} must be ${max} characters or fewer`);
  return trimmed;
}

function integer(value, name, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new BadRequest(`${name} must be a whole number from ${min} to ${max}`);
  }
  return value;
}

function oneOf(value, name, allowed) {
  if (!allowed.includes(value)) throw new BadRequest(`${name} must be one of: ${allowed.join(', ')}`);
  return value;
}

export function parseMission(body) {
  const input = body ?? {};
  const category = oneOf(input.category, 'Category', CATEGORIES);
  const repeat = oneOf(input.repeat, 'Repeat', REPEATS);
  const objectives = Array.isArray(input.objectives) ? input.objectives : [];
  if (objectives.length > 20) throw new BadRequest('A mission can have up to 20 objectives');

  return {
    title: text(input.title, 'Mission name', 60, { required: true }),
    brief: text(input.brief, 'Briefing', 400),
    category,
    // Only Story splits into main and optional, as in the game.
    optional: category === 'story' && input.optional === true,
    chapter: category === 'story' ? integer(input.chapter, 'Chapter', 1, 20) : 1,
    badge: text(input.badge, 'Badge', 2).toUpperCase(),
    repeat,
    perWeek: repeat === 'weekly' ? integer(input.perWeek, 'Times per week', 1, 7) : 3,
    target: repeat === 'once' || input.target == null
      ? null
      : integer(input.target, 'Finish after', 1, 1000),
    reward: integer(input.reward ?? 0, 'Reward', 0, 1_000_000),
    objectives: objectives.map((objective) => ({
      id: Number.isInteger(objective?.id) ? objective.id : null,
      text: text(objective?.text, 'Objective', 140, { required: true }),
    })),
  };
}

/** The browser sends its local date; allow a day either side of UTC for time zones. */
export function parseToday(value) {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') ? Date.parse(value) : NaN;
  if (Number.isNaN(time) || Math.abs(time + 43_200_000 - Date.now()) > 2 * 86_400_000) {
    throw new BadRequest('Your device date looks wrong. Check its clock and try again.');
  }
  return value;
}
