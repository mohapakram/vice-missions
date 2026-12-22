import { useState } from 'react';
import { statSections } from '../lib/stats.js';
import { Palms } from './Art.jsx';
import { Prompts } from './Prompts.jsx';

export function StatsScreen({ state, onBack }) {
  const sections = statSections(state);
  const [current, setCurrent] = useState('Progress');
  return (
    <main className="purple page stats">
      <Palms />
      <h1 className="crumbs"><span>Progress</span> Stats</h1>
      <div className="split">
        <ul className="menu">
          {Object.keys(sections).map((name) => (
            <li key={name}><button className="row" aria-current={name === current || undefined} onClick={() => setCurrent(name)}>{name}</button></li>
          ))}
        </ul>
        <section>
          <h2>{current}</h2>
          <dl className="figures">
            {sections[current].map(([label, value, outOf], i) => (
              <div key={i}>
                <dt>{label}</dt>
                <dd>{value}{outOf !== undefined && <span> / {outOf}</span>}</dd>
              </div>
            ))}
          </dl>
          {sections[current].length === 0 && <p>Repeating missions show up here.</p>}
        </section>
      </div>
      <Prompts items={[{ label: 'Back', glyph: 'Esc', onClick: onBack }]} />
    </main>
  );
}
