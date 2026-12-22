import { useState } from 'react';
import { CATEGORIES, money, scheduleLabel, streakLabel } from '../lib/missions.js';
import { useKeys } from '../lib/useKeys.js';
import { Palms, Scene } from './Art.jsx';
import { Icon } from './Icon.jsx';
import { Prompts } from './Prompts.jsx';
import { Tabs } from './Tabs.jsx';

/** Story gets a tab per chapter plus Optional; other categories split by whether they are finished. */
function recapTabs(category, missions) {
  if (category !== 'story') {
    return [
      { key: 'open', label: 'In progress', missions: missions.filter((m) => !m.finished) },
      { key: 'finished', label: 'Finished', missions: missions.filter((m) => m.finished) },
    ];
  }
  const main = missions.filter((m) => !m.optional);
  const chapters = [...Map.groupBy(main, (m) => m.chapter)].sort(([a], [b]) => a - b);
  return [
    ...chapters.map(([n, list]) => ({ key: `chapter-${n}`, label: `Chapter ${n}`, missions: list })),
    { key: 'optional', label: 'Optional', missions: missions.filter((m) => m.optional) },
  ];
}

export function RecapScreen({ category, state, keysEnabled, onBack, onEdit }) {
  const tabs = recapTabs(category, state.missions.filter((m) => m.category === category));
  const [tabKey, setTabKey] = useState(tabs[0].key);
  const [selectedId, setSelectedId] = useState(null);
  const tab = tabs.find((t) => t.key === tabKey) ?? tabs[0];
  const mission = tab.missions.find((m) => m.id === selectedId) ?? tab.missions[0];
  const earned = state.completions.filter((c) => c.missionId === mission?.id).reduce((sum, c) => sum + c.reward, 0);

  useKeys({ x: () => mission && onEdit(mission) }, keysEnabled && !state.readOnly);

  return (
    <main className="purple page recap">
      <Palms />
      <h1 className="crumbs"><span>Progress</span> {CATEGORIES[category].recap}</h1>
      <Tabs tabs={tabs.map((t) => [t.key, t.label])} current={tab.key} onSelect={(key) => { setTabKey(key); setSelectedId(null); }} />
      <div className="split">
        <div>
          <ul className="tiles">
            {tab.missions.map((m) => (
              <li key={m.id}>
                <button aria-label={m.title} aria-current={m === mission || undefined} className={m.count === 0 ? 'locked' : ''} onClick={() => setSelectedId(m.id)}>
                  {m.count === 0 ? <span className="diamond"><Icon name="lock" /></span> : <Scene category={category} seed={m.id} />}
                  {m.finished && <span className="tile-check"><Icon name="check" /></span>}
                </button>
              </li>
            ))}
          </ul>
          {mission && <p className="counter"><b>{tab.missions.indexOf(mission) + 1}</b> / {tab.missions.length}</p>}
        </div>
        {mission ? (
          <section>
            <h2>{mission.title}</h2>
            <p>{mission.count === 0 ? 'Not passed yet. Pass it once to unlock the picture.' : mission.brief}</p>
            <dl className="figures">
              <div><dt>Times passed</dt><dd>{mission.count}{mission.target && <span> / {mission.target}</span>}</dd></div>
              <div><dt>Schedule</dt><dd>{scheduleLabel(mission)}</dd></div>
              {mission.repeat !== 'once' && <div><dt>Streak</dt><dd>{streakLabel(mission)?.replace(' streak', '') ?? 'None'}</dd></div>}
              <div><dt>Earned</dt><dd>{money(earned)}</dd></div>
            </dl>
          </section>
        ) : <p>Nothing here yet.</p>}
      </div>
      <Prompts items={[
        !state.readOnly && mission && { label: 'Edit', glyph: 'X', onClick: () => onEdit(mission) },
        { label: 'Back', glyph: 'Esc', onClick: onBack },
      ]}
      />
    </main>
  );
}
