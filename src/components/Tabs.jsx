import { Bumper } from './TopNav.jsx';

/** Slanted sub-tabs flanked by bumpers. tabs: [[key, label]] */
export function Tabs({ tabs, current, onSelect }) {
  const step = (n) => {
    const i = tabs.findIndex(([key]) => key === current);
    onSelect(tabs[(i + n + tabs.length) % tabs.length][0]);
  };
  return (
    <div className="tabs">
      <Bumper label="Previous tab" onClick={() => step(-1)}>&lsaquo;</Bumper>
      <div>
        {tabs.map(([key, label]) => (
          <button key={key} aria-pressed={key === current} onClick={() => onSelect(key)}><span>{label}</span></button>
        ))}
      </div>
      <Bumper label="Next tab" onClick={() => step(1)}>&rsaquo;</Bumper>
    </div>
  );
}
