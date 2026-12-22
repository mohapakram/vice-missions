import { useEffect, useState } from 'react';
import { clock } from '../lib/dates.js';

export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Shoulder-button style shortcut that flanks a row of tabs. */
export function Bumper({ children, label, onClick }) {
  return <button className="bumper" aria-label={label} onClick={onClick}>{children}</button>;
}

export function TopNav({ screens, current, onSelect, onStep }) {
  const now = useNow();
  return (
    <header className="topnav">
      <time>{clock(now)}</time>
      <nav>
        <Bumper label="Previous screen" onClick={() => onStep(-1)}>Q</Bumper>
        {screens.map((screen) => (
          <button key={screen} aria-current={screen === current ? 'page' : undefined} onClick={() => onSelect(screen)}>
            {screen}
          </button>
        ))}
        <Bumper label="Next screen" onClick={() => onStep(1)}>E</Bumper>
      </nav>
    </header>
  );
}
