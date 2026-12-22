import { useEffect, useRef, useState } from 'react';
import { CATEGORIES } from '../lib/missions.js';
import { useKeys } from '../lib/useKeys.js';
import { CardArt } from './Art.jsx';
import { Prompts } from './Prompts.jsx';
import { RecapScreen } from './RecapScreen.jsx';
import { StatsScreen } from './StatsScreen.jsx';

// The game keeps Stats first and Story Recap last.
const CARDS = [
  ['stats', 'Stats'],
  ...['robberies', 'activities', 'exploration', 'story'].map((key) => [key, CATEGORIES[key].recap]),
];

export function ProgressScreen({ state, actions, keysEnabled }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(null);
  const cards = useRef([]);
  const back = () => setOpen(null);

  const focus = (i) => {
    setIndex(i);
    cards.current[i]?.focus();
  };
  useEffect(() => {
    if (!open) cards.current[index]?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [index, open]);

  useKeys({
    ArrowLeft: () => focus(Math.max(0, index - 1)),
    ArrowRight: () => focus(Math.min(CARDS.length - 1, index + 1)),
  }, keysEnabled && !open);
  useKeys({ Escape: back }, keysEnabled && Boolean(open));

  if (open === 'stats') return <StatsScreen state={state} onBack={back} />;
  if (open) return <RecapScreen category={open} state={state} keysEnabled={keysEnabled} onBack={back} onEdit={actions.edit} />;

  return (
    <main className="purple page progress">
      <h1 className="sr-only">Progress</h1>
      <ul className="cards">
        {CARDS.map(([key, label], i) => (
          <li key={key}>
            <button
              ref={(el) => { cards.current[i] = el; }}
              aria-current={i === index || undefined}
              onFocus={() => setIndex(i)}
              onClick={() => setOpen(key)}
            >
              <CardArt name={key} />
              <span>{label}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="counter"><b>{index + 1}</b> / {CARDS.length}</p>
      <Prompts items={[
        { label: 'Select', glyph: '↵', onClick: () => setOpen(CARDS[index][0]) },
        state.readOnly
          ? { label: 'Sign in to edit', glyph: '→', onClick: actions.signIn }
          : { label: 'Sign out', glyph: '⏻', onClick: actions.signOut },
      ]}
      />
    </main>
  );
}
