// Loaded only when the player asks for it from the empty mission list.
const story = { category: 'story', optional: false, badge: '', target: null };

export const YOGA_STARTER = [
  {
    ...story, title: 'Roll Out the Mat', chapter: 1, repeat: 'once', reward: 50,
    brief: 'Every crew needs a safehouse. Claim a corner of the room and make it yours.',
    objectives: [
      { text: 'Clear a space the length of your mat' },
      { text: 'Pick a time of day and set a reminder' },
      { text: 'Sit still for five slow breaths' },
    ],
  },
  {
    ...story, title: 'Sun Salutation', chapter: 1, repeat: 'daily', target: 14, reward: 100,
    brief: 'Same time, same mat. Fourteen mornings and the routine starts running itself.',
    objectives: [
      { text: 'Three rounds of Sun Salutation A' },
      { text: 'Hold downward dog for five breaths' },
      { text: "Finish in child's pose" },
    ],
  },
  {
    ...story, title: 'Hip Job', chapter: 1, repeat: 'weekly', perWeek: 3, target: 12, reward: 150,
    brief: 'Those hips have been locked since the last office chair. Crack them open, gently.',
    objectives: [
      { text: 'Low lunge, one minute each side' },
      { text: 'Pigeon or figure four, one minute each side' },
      { text: 'Seated forward fold, two minutes' },
    ],
  },
  {
    ...story, title: 'Warrior Run', chapter: 2, repeat: 'weekly', perWeek: 3, target: 12, reward: 200,
    brief: 'Time to hold your ground. Three poses, both sides, no backing down.',
    objectives: [
      { text: 'Warrior I, five breaths each side' },
      { text: 'Warrior II, five breaths each side' },
      { text: 'Triangle, five breaths each side' },
    ],
  },
  {
    ...story, title: 'Tree Line', chapter: 2, repeat: 'daily', target: 10, reward: 100,
    brief: 'One leg, one point on the wall, zero sudden moves.',
    objectives: [{ text: 'Tree pose, 30 seconds each side' }],
  },
  {
    ...story, optional: true, title: 'Lie Low', chapter: 1, repeat: 'weekly', perWeek: 2, reward: 50,
    brief: 'The heat is on. Disappear for ten minutes and let it cool off.',
    objectives: [{ text: 'Savasana, ten minutes, phone in another room' }],
  },
  {
    ...story, optional: true, title: 'New Turf', chapter: 1, repeat: 'once', reward: 250,
    brief: 'Word is there is a studio nearby. Walk in, take a class, see who runs the place.',
    objectives: [{ text: 'Find a class' }, { text: 'Attend it' }],
  },
];
