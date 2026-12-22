import { useState } from 'react';
import { clock, dayLabel } from '../lib/dates.js';
import { CATEGORIES, money } from '../lib/missions.js';
import { Palms } from './Art.jsx';
import { Badge } from './MapCanvas.jsx';
import { Tabs } from './Tabs.jsx';

const TABS = [['all', 'All'], ...Object.entries(CATEGORIES).map(([key, { label }]) => [key, label])];

/** A log of every pass, newest first. */
export function BriefScreen({ state }) {
  const [tab, setTab] = useState('all');
  const missions = new Map(state.missions.map((m) => [m.id, m]));
  const entries = state.completions
    .map((c) => ({ ...c, mission: missions.get(c.missionId) }))
    .filter((c) => tab === 'all' || c.mission.category === tab);
  const days = [...Map.groupBy(entries, (c) => c.date)];

  return (
    <main className="purple page">
      <Palms />
      <h1 className="crumbs">Brief</h1>
      <Tabs tabs={TABS} current={tab} onSelect={setTab} />
      <div className="log">
        {days.map(([date, passes]) => (
          <section key={date}>
            <h2>{date === state.today ? 'Today' : dayLabel(date)}</h2>
            <ul>
              {passes.map(({ id, mission, reward, completedAt }) => (
                <li key={id}>
                  <Badge mission={mission} />
                  <span>{mission.title}</span>
                  <time>{clock(new Date(completedAt))}</time>
                  <b>{money(reward)}</b>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {days.length === 0 && <p>Missions you pass are logged here.</p>}
      </div>
    </main>
  );
}
