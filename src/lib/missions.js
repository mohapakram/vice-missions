// To add a category: add it here, to CATEGORIES in server/validate.js, give it an icon in
// components/Icon.jsx, and give it map positions in lib/world.js.
export const CATEGORIES = {
  story: { label: 'Story', hint: 'The routines that matter most', recap: 'Story recap' },
  robberies: { label: 'Robberies', hint: 'Side money', recap: 'Robberies' },
  activities: { label: 'Activities', hint: 'Sports and movement', recap: 'Activities' },
  exploration: { label: 'Exploration', hint: 'Learning', recap: 'Exploration' },
};

export const TODAY = 'today';
export const INDEX_TABS = [TODAY, ...Object.keys(CATEGORIES)];
export const tabLabel = (tab) => (tab === TODAY ? 'Today' : CATEGORIES[tab].label);

// The missions themselves are in server/starterPacks.js.
const STARTER_PACKS = [
  { name: 'yoga', label: 'yoga', category: 'story' },
  { name: 'gym', label: 'gym', category: 'activities' },
  { name: 'german', label: 'German', category: 'exploration' },
];

/**
 * The packs to offer on an empty tab. A pack is on offer until its category has a mission.
 * Each category offers its own; Story, where the app opens, and an all-new Today offer every one.
 */
export function starterPacksFor(tab, missions) {
  const offersAll = tab === 'story' || (tab === TODAY && missions.length === 0);
  return STARTER_PACKS.filter(({ category }) => (
    (offersAll || tab === category) && !missions.some((m) => m.category === category)
  ));
}

export const money = (amount) => `$${amount.toLocaleString('en-US')}`;
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const badgeOf = (mission) => mission.badge || [...mission.title][0].toUpperCase();

const isOpen = (m) => !m.finished && !m.doneNow;
// Finished missions leave the Index, but stay for the rest of the day so a pass can be undone.
const isResting = (m) => m.passedToday || (m.doneNow && !m.finished);

/** The titled groups of missions listed under one Index tab. */
export function indexGroups(tab, missions) {
  const inTab = tab === TODAY ? missions : missions.filter((m) => m.category === tab);
  const open = inTab.filter(isOpen);
  const groups = tab === 'story'
    ? [
      { title: null, missions: open.filter((m) => !m.optional) },
      { title: 'Optional', missions: open.filter((m) => m.optional) },
    ]
    : [{ title: null, missions: open }];
  groups.push(tab === TODAY
    ? { title: 'Passed today', missions: inTab.filter((m) => m.passedToday) }
    : { title: 'Done for now', missions: inTab.filter(isResting) });
  return groups.filter((group) => group.missions.length > 0);
}

export function streakLabel(mission) {
  if (mission.streak < 1) return null;
  return `${mission.streak} ${mission.repeat === 'weekly' ? 'week' : 'day'} streak`;
}

export function scheduleLabel(mission) {
  if (mission.repeat === 'once') return 'One-off';
  if (mission.repeat === 'daily') return 'Every day';
  return mission.perWeek === 1 ? 'Once a week' : `${mission.perWeek} times a week`;
}

export const nextObjective = (mission) => mission.objectives.find((o) => !o.done)?.text ?? null;
