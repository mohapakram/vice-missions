// Loaded only when the player asks for one from an empty mission list.
// To add a pack: add it to STARTER_PACKS below and to STARTER_PACKS in src/lib/missions.js.
const story = { category: 'story', optional: false, badge: '', target: null };
const activity = { category: 'activities', badge: '', target: null };
const exploration = { category: 'exploration', badge: '', target: null };

const yoga = [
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

const gym = [
  {
    ...activity, title: 'Heavy Lifting', repeat: 'weekly', perWeek: 3, target: 24, reward: 150,
    brief: 'Three visits a week. Pick things up, put them down, leave no witnesses.',
    objectives: [
      { text: 'Warm up for five minutes' },
      { text: 'Do the three main lifts' },
      { text: 'Write down the weights' },
    ],
  },
  {
    ...activity, title: 'Leg Day', repeat: 'weekly', perWeek: 1, reward: 200,
    brief: 'Everyone talks about it. Few are seen there twice.',
    objectives: [
      { text: 'Squats, four sets' },
      { text: 'Lunges, three sets' },
      { text: 'Take the stairs home' },
    ],
  },
  {
    ...activity, title: 'Beat Your Record', repeat: 'once', reward: 500,
    brief: 'One lift, one kilo more than last time.',
    objectives: [
      { text: 'Pick the lift' },
      { text: 'Add the smallest plate' },
      { text: 'Get someone to spot you' },
    ],
  },
];

const german = [
  {
    ...exploration, title: 'Zehn Wörter', repeat: 'daily', target: 30, reward: 80,
    brief: 'Ten words a day. In a month, three hundred contacts in a new city.',
    objectives: [
      { text: "Review yesterday's words" },
      { text: 'Learn ten new ones, each with its article' },
      { text: 'Say them out loud' },
    ],
  },
  {
    ...exploration, title: 'Der, Die, Das', repeat: 'weekly', perWeek: 3, reward: 90,
    brief: 'Three articles. No pattern anyone will admit to.',
    objectives: [{ text: 'One grammar lesson' }, { text: 'Write five sentences' }],
  },
  {
    ...exploration, title: 'Listen In', repeat: 'weekly', perWeek: 2, reward: 60,
    brief: 'Eavesdrop on a German podcast. Understanding half is a good haul.',
    objectives: [{ text: 'One episode, no subtitles' }],
  },
  {
    ...exploration, title: 'Einen Kaffee, Bitte', repeat: 'once', reward: 300,
    brief: 'Order a coffee in German. If they answer in English, hold your nerve.',
    objectives: [{ text: 'Rehearse the order' }, { text: 'Place it' }, { text: 'Stay in German' }],
  },
];

export const STARTER_PACKS = { yoga, gym, german };
